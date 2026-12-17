import { UPLOADS_DIR, initDb } from './db/database.js';
import { startOrderExpiryScheduler } from './jobs/orderExpiry.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 3001);

async function bootstrap() {
  const db = await initDb();
  startOrderExpiryScheduler();

  const app = createApp({ serveStatic: true });

  app.listen(PORT, '0.0.0.0', () => {
    const engineLabel =
      db.dialect === 'postgres'
        ? 'PostgreSQL'
        : db.dialect === 'mysql'
          ? 'MySQL 8'
          : 'SQLite';
    console.log(`\n🚀 跃浪体育全栈后端服务已启动: http://localhost:${PORT}`);
    console.log(`🗄️  当前数据库引擎: ${engineLabel} (${db.targetLabel})`);
    console.log(`🖼️  上传图库目录: ${UPLOADS_DIR}`);
    console.log(`⏰ 未支付订单超时自动关单调度器已运行（每分钟巡检）`);
    console.log(`🔐 商家后台默认账号: admin / ${process.env.ADMIN_DEFAULT_PASSWORD || 'yuelang2026'}\n`);
  });
}

bootstrap().catch((err) => {
  console.error('❌ 服务启动失败（请检查数据库环境变量或连接状态）:', err);
  process.exit(1);
});
