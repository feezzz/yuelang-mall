import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import pg from 'pg';

export type DbDialect = 'sqlite' | 'postgres' | 'mysql';

export interface QueryExecutor {
  dialect: DbDialect;
  get<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>;
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>;
  exec(sql: string): Promise<void>;
}

export interface DbClient extends QueryExecutor {
  targetLabel: string;
  isEphemeral?: boolean;
  transaction<T>(fn: (tx: QueryExecutor) => Promise<T>): Promise<T>;
  ping(): Promise<{ ok: boolean; dialect: DbDialect; target: string }>;
  close(): Promise<void>;
}

export function getConfiguredConnectionUrl(): string {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    ''
  ).trim();
}

export function resolveDialect(): DbDialect {
  const explicit = (process.env.DB_CLIENT || '').trim().toLowerCase();
  if (explicit === 'postgres' || explicit === 'postgresql' || explicit === 'pg') {
    return 'postgres';
  }
  if (explicit === 'mysql' || explicit === 'mysql2' || explicit === 'mariadb') {
    return 'mysql';
  }
  if (explicit === 'sqlite' || explicit === 'sqlite3') {
    return 'sqlite';
  }
  const url = getConfiguredConnectionUrl().toLowerCase();
  if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
    return 'postgres';
  }
  if (url.startsWith('mysql://') || url.startsWith('mysql2://')) {
    return 'mysql';
  }
  return 'sqlite';
}

/**
 * Translates standard `?` placeholders to PostgreSQL `$1, $2, ...` while preserving `?` inside single-quoted literals.
 */
export function convertQuestionMarksToPg(sql: string): string {
  let index = 0;
  let inSingleQuote = false;
  let result = '';
  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    if (ch === "'") {
      result += ch;
      if (inSingleQuote && sql[i + 1] === "'") {
        result += "'";
        i += 1;
      } else {
        inSingleQuote = !inSingleQuote;
      }
      continue;
    }
    if (ch === '?' && !inSingleQuote) {
      index += 1;
      result += `$${index}`;
    } else {
      result += ch;
    }
  }
  return result;
}

function maskUrl(raw: string): string {
  try {
    const parsed = new URL(raw);
    const dbName = parsed.pathname.replace(/^\//, '') || '(default)';
    return `${parsed.protocol}//${parsed.hostname}${parsed.port ? `:${parsed.port}` : ''}/${dbName}`;
  } catch {
    return 'configured-database-url';
  }
}

function toSqliteParams(params: unknown[] = []): (string | number | bigint | Uint8Array | null)[] {
  return params.map((v) => {
    if (v === undefined || v === null) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    return v as string | number | bigint | Uint8Array;
  });
}

async function createSqliteAdapter(dbPath: string): Promise<DbClient> {
  // Dynamically import node:sqlite only when SQLite is actually selected (avoids cold-start errors on cloud Postgres runtimes)
  const { DatabaseSync } = await import('node:sqlite');
  const isVercelEphemeral = Boolean(process.env.VERCEL);
  const resolvedPath = isVercelEphemeral ? '/tmp/yuelang.db' : dbPath;

  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  const rawDb = new DatabaseSync(resolvedPath);
  rawDb.exec('PRAGMA foreign_keys = ON;');
  rawDb.exec('PRAGMA journal_mode = WAL;');

  const executor: QueryExecutor = {
    dialect: 'sqlite',
    async get<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const row = rawDb.prepare(sql).get(...toSqliteParams(params));
      return (row ? { ...(row as Record<string, unknown>) } : undefined) as T | undefined;
    },
    async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const rows = rawDb.prepare(sql).all(...toSqliteParams(params));
      return rows.map((r) => ({ ...(r as Record<string, unknown>) })) as T[];
    },
    async run(sql: string, params: unknown[] = []) {
      const res = rawDb.prepare(sql).run(...toSqliteParams(params));
      return { changes: Number(res.changes || 0) };
    },
    async exec(sql: string) {
      rawDb.exec(sql);
    },
  };

  return {
    ...executor,
    targetLabel: isVercelEphemeral ? `${resolvedPath} (Vercel 临时模式，请绑定 Neon/Supabase Postgres)` : resolvedPath,
    isEphemeral: isVercelEphemeral,
    async transaction<T>(fn: (tx: QueryExecutor) => Promise<T>): Promise<T> {
      rawDb.exec('BEGIN');
      try {
        const result = await fn(executor);
        rawDb.exec('COMMIT');
        return result;
      } catch (err) {
        try {
          rawDb.exec('ROLLBACK');
        } catch {
          // ignore secondary rollback failure
        }
        throw err;
      }
    },
    async ping() {
      rawDb.prepare('SELECT 1').get();
      return { ok: true, dialect: 'sqlite', target: resolvedPath };
    },
    async close() {
      rawDb.close();
    },
  };
}

function createPostgresAdapter(): DbClient {
  const connectionString = getConfiguredConnectionUrl();
  const sslEnabled =
    process.env.DB_SSL === 'true' ||
    process.env.DB_SSL === '1' ||
    Boolean(process.env.VERCEL) ||
    Boolean(connectionString && /sslmode=(require|verify)/i.test(connectionString));

  const maxConnections = process.env.VERCEL ? 5 : 10;

  const pool = new pg.Pool(
    connectionString
      ? {
          connectionString,
          max: maxConnections,
          ssl: sslEnabled ? { rejectUnauthorized: false } : undefined,
        }
      : {
          host: process.env.DB_HOST || '127.0.0.1',
          port: Number(process.env.DB_PORT || 5432),
          user: process.env.DB_USER || 'postgres',
          password: process.env.DB_PASSWORD || 'postgres',
          database: process.env.DB_NAME || 'yuelang_mall',
          max: maxConnections,
          ssl: sslEnabled ? { rejectUnauthorized: false } : undefined,
        },
  );

  const targetLabel = connectionString
    ? maskUrl(connectionString)
    : `postgres://${process.env.DB_HOST || '127.0.0.1'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'yuelang_mall'}`;

  const wrapQueryRunner = (runner: pg.Pool | pg.PoolClient): QueryExecutor => ({
    dialect: 'postgres',
    async get<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const res = await runner.query(convertQuestionMarksToPg(sql), params);
      return res.rows[0] as T | undefined;
    },
    async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const res = await runner.query(convertQuestionMarksToPg(sql), params);
      return res.rows as T[];
    },
    async run(sql: string, params: unknown[] = []) {
      const res = await runner.query(convertQuestionMarksToPg(sql), params);
      return { changes: Number(res.rowCount || 0) };
    },
    async exec(sql: string) {
      await runner.query(sql);
    },
  });

  const base = wrapQueryRunner(pool);

  return {
    ...base,
    targetLabel,
    isEphemeral: false,
    async transaction<T>(fn: (tx: QueryExecutor) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(wrapQueryRunner(client));
        await client.query('COMMIT');
        return result;
      } catch (err) {
        try {
          await client.query('ROLLBACK');
        } catch {
          // ignore
        }
        throw err;
      } finally {
        client.release();
      }
    },
    async ping() {
      await pool.query('SELECT 1');
      return { ok: true, dialect: 'postgres', target: targetLabel };
    },
    async close() {
      await pool.end();
    },
  };
}

function createMysqlAdapter(): DbClient {
  const connectionString = getConfiguredConnectionUrl();
  const sslEnabled = process.env.DB_SSL === 'true' || process.env.DB_SSL === '1';
  const maxConnections = process.env.VERCEL ? 5 : 10;

  const pool = connectionString
    ? mysql.createPool({
        uri: connectionString,
        waitForConnections: true,
        connectionLimit: maxConnections,
        charset: 'utf8mb4',
        ssl: sslEnabled ? { rejectUnauthorized: false } : undefined,
      })
    : mysql.createPool({
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'yuelang2026',
        database: process.env.DB_NAME || 'yuelang_mall',
        waitForConnections: true,
        connectionLimit: maxConnections,
        charset: 'utf8mb4',
        ssl: sslEnabled ? { rejectUnauthorized: false } : undefined,
      });

  const targetLabel = connectionString
    ? maskUrl(connectionString)
    : `mysql://${process.env.DB_HOST || '127.0.0.1'}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME || 'yuelang_mall'}`;

  const wrapMysql = (runner: mysql.Pool | mysql.PoolConnection): QueryExecutor => ({
    dialect: 'mysql',
    async get<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const [rows] = await runner.execute(sql, params as never[]);
      const arr = rows as T[];
      return arr[0];
    },
    async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const [rows] = await runner.execute(sql, params as never[]);
      return rows as T[];
    },
    async run(sql: string, params: unknown[] = []) {
      const [result] = await runner.execute(sql, params as never[]);
      const affected = (result as mysql.ResultSetHeader).affectedRows ?? 0;
      return { changes: Number(affected) };
    },
    async exec(sql: string) {
      await runner.query(sql);
    },
  });

  const base = wrapMysql(pool);

  return {
    ...base,
    targetLabel,
    isEphemeral: false,
    async transaction<T>(fn: (tx: QueryExecutor) => Promise<T>): Promise<T> {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const result = await fn(wrapMysql(conn));
        await conn.commit();
        return result;
      } catch (err) {
        try {
          await conn.rollback();
        } catch {
          // ignore
        }
        throw err;
      } finally {
        conn.release();
      }
    },
    async ping() {
      await pool.query('SELECT 1');
      return { ok: true, dialect: 'mysql', target: targetLabel };
    },
    async close() {
      await pool.end();
    },
  };
}

export async function createDbClient(sqlitePath: string): Promise<DbClient> {
  const dialect = resolveDialect();
  if (dialect === 'postgres') return createPostgresAdapter();
  if (dialect === 'mysql') return createMysqlAdapter();
  return createSqliteAdapter(sqlitePath);
}
