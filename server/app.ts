import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { IS_DB_MEDIA_MODE, UPLOADS_DIR, getDb, initDb } from './db/database.ts';
import adminRouter from './routes/admin.ts';
import storeRouter from './routes/store.ts';

export function createApp(options: { serveStatic?: boolean } = {}) {
  const { serveStatic = true } = options;
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  // Ensure DB is initialized on first request (essential for Vercel Serverless cold starts)
  app.use(async (_req, _res, next) => {
    try {
      await initDb();
      next();
    } catch (err) {
      next(err);
    }
  });

  // Serve disk-uploaded media when running locally / Docker
  if (!IS_DB_MEDIA_MODE) {
    app.use('/uploads', express.static(UPLOADS_DIR));
  }

  // Public media endpoint backed by DB `uploaded_media` table (used on Vercel / serverless)
  app.get('/api/media/:filename', async (req, res) => {
    const safeName = path.basename(String(req.params.filename));
    const db = getDb();
    const row = await db.get<{ mime_type: string; data_base64: string }>(
      'SELECT mime_type, data_base64 FROM uploaded_media WHERE filename = ?',
      [safeName],
    );
    if (!row) {
      res.status(404).json({ error: '图片不存在' });
      return;
    }
    const buf = Buffer.from(row.data_base64, 'base64');
    res.setHeader('Content-Type', row.mime_type);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(buf);
  });

  // Health check endpoint
  app.get('/api/health', async (_req, res) => {
    const db = getDb();
    const ping = await db.ping();
    res.json({
      ok: ping.ok,
      service: 'yuelang-mall-api',
      dbDialect: ping.dialect,
      dbTarget: db.targetLabel,
      mediaStorage: IS_DB_MEDIA_MODE ? 'database' : 'disk',
      uploadsDir: IS_DB_MEDIA_MODE ? 'uploaded_media (DB)' : UPLOADS_DIR,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/store', storeRouter);
  app.use('/api/admin', adminRouter);

  // Serve built frontend bundle in local production / Docker single-container mode
  if (serveStatic) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((req, res, next) => {
        if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
          res.sendFile('index.html', { root: distDir });
          return;
        }
        next();
      });
    }
  }

  // Global error handler
  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error('[API Error]', err);
      res.status(500).json({ error: err.message || '服务器内部错误' });
    },
  );

  return app;
}
