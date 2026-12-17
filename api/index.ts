import { createApp } from '../server/app.ts';

// Vercel Serverless Function entry point (handles all /api/* requests)
const app = createApp({ serveStatic: false });

export default app;
