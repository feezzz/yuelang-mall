import { initDb } from './database.js';

async function main() {
  console.log('🔍 正在检测数据库连接并自动执行建表/迁移检查...');
  const db = await initDb();
  const ping = await db.ping();

  const tables = [
    'admins',
    'brands',
    'banners',
    'products',
    'members',
    'member_favorites',
    'points_items',
    'coupons',
    'orders',
    'order_logistics',
    'after_sales',
    'group_buy_leads',
    'distributor_applications',
    'uploaded_media',
    'audit_logs',
    'system_settings',
  ];

  console.log(`✅ 数据库连接正常！当前引擎: ${ping.dialect.toUpperCase()} (${ping.target})`);
  for (const t of tables) {
    const row = await db.get<{ c: number }>(`SELECT COUNT(*) as c FROM ${t}`);
    console.log(`   - ${t.padEnd(26)} ${Number(row?.c || 0)} 条记录`);
  }

  await db.close();
}

main().catch((err) => {
  console.error('❌ 数据库连通性检测失败:', err);
  process.exit(1);
});
