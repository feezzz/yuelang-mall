import assert from 'node:assert/strict';
import { convertQuestionMarksToPg } from './adapter.js';
import { getSchemaStatements } from './schema.js';

// 1. Verify PostgreSQL placeholder translation preserves quoted `?`
const pgSql = convertQuestionMarksToPg(
  "UPDATE orders SET remark = '确认支付?', status = ? WHERE id = ? AND note != 'why?''?'",
);
assert.equal(
  pgSql,
  "UPDATE orders SET remark = '确认支付?', status = $1 WHERE id = $2 AND note != 'why?''?'",
  'PostgreSQL placeholder conversion failed on quoted question marks',
);

// 2. Verify all 3 dialect schemas generate all 15 tables with valid engine-specific syntax
for (const dialect of ['sqlite', 'postgres', 'mysql'] as const) {
  const stmts = getSchemaStatements(dialect);
  assert.equal(stmts.length, 15, `${dialect} should generate 15 tables`);

  if (dialect === 'mysql') {
    for (const s of stmts) {
      assert.ok(s.includes('ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'), 'MySQL tables must use InnoDB + utf8mb4');
      assert.ok(!s.includes('TEXT PRIMARY KEY'), 'MySQL cannot use TEXT as PRIMARY KEY without key length');
      assert.ok(!s.includes('TEXT UNIQUE'), 'MySQL cannot use TEXT as UNIQUE key without key length');
    }
  }
  if (dialect === 'postgres') {
    assert.ok(stmts.some((s) => s.includes('SERIAL PRIMARY KEY')), 'PostgreSQL must use SERIAL PRIMARY KEY');
    assert.ok(stmts.some((s) => s.includes('DOUBLE PRECISION')), 'PostgreSQL must use DOUBLE PRECISION');
  }
  if (dialect === 'sqlite') {
    assert.ok(
      stmts.some((s) => s.includes('INTEGER PRIMARY KEY AUTOINCREMENT')),
      'SQLite must use INTEGER PRIMARY KEY AUTOINCREMENT',
    );
  }
}

console.log('✅ 三引擎方言转换与 DDL 校验全部通过（SQLite / PostgreSQL / MySQL 8）');
