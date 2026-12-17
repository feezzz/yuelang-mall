import type { DbClient, DbDialect } from './adapter.js';

/**
 * Generates portable CREATE TABLE statements tailored cleanly to SQLite, PostgreSQL, or MySQL 8 (utf8mb4).
 * Uses VARCHAR(191) on primary/unique/indexed string keys so MySQL InnoDB indexes always succeed cleanly.
 */
export function getSchemaStatements(dialect: DbDialect): string[] {
  const idType = dialect === 'mysql' ? 'VARCHAR(191)' : 'TEXT';
  const shortStr = dialect === 'mysql' ? 'VARCHAR(191)' : 'TEXT';
  const numFloat =
    dialect === 'postgres' ? 'DOUBLE PRECISION' : dialect === 'mysql' ? 'DOUBLE' : 'REAL';
  const autoPk =
    dialect === 'postgres'
      ? 'SERIAL PRIMARY KEY'
      : dialect === 'mysql'
        ? 'INT AUTO_INCREMENT PRIMARY KEY'
        : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  const longText = dialect === 'mysql' ? 'LONGTEXT' : 'TEXT';
  const tableSuffix = dialect === 'mysql' ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4' : '';

  return [
    `CREATE TABLE IF NOT EXISTS admins (
      id ${idType} PRIMARY KEY,
      username ${shortStr} UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name ${shortStr} NOT NULL,
      role ${shortStr} NOT NULL DEFAULT 'owner',
      created_at ${shortStr} NOT NULL
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS brands (
      id ${idType} PRIMARY KEY,
      name ${shortStr} NOT NULL,
      cn_name ${shortStr} NOT NULL,
      tagline TEXT NOT NULL,
      accent_color ${shortStr} NOT NULL DEFAULT '#140B8C',
      logo_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS banners (
      id ${idType} PRIMARY KEY,
      brand_badge ${shortStr} NOT NULL,
      headline ${shortStr} NOT NULL,
      subheadline TEXT NOT NULL,
      cta_label ${shortStr} NOT NULL DEFAULT '立即选购',
      image TEXT NOT NULL,
      filter_json TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS products (
      id ${idType} PRIMARY KEY,
      title TEXT NOT NULL,
      short_title ${shortStr} NOT NULL,
      brand_id ${shortStr} NOT NULL,
      brand_name ${shortStr} NOT NULL,
      category_group ${shortStr} NOT NULL,
      sub_category ${shortStr} NOT NULL,
      ip_id ${shortStr},
      price ${numFloat} NOT NULL,
      original_price ${numFloat} NOT NULL,
      member_price ${numFloat} NOT NULL,
      sales INTEGER NOT NULL DEFAULT 0,
      tag ${shortStr},
      is_new INTEGER NOT NULL DEFAULT 0,
      is_clearance INTEGER NOT NULL DEFAULT 0,
      is_recommended INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      images_json TEXT NOT NULL,
      colors_json TEXT NOT NULL,
      sizes_json TEXT NOT NULL,
      highlights_json TEXT NOT NULL,
      specs_json TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 100,
      created_at ${shortStr} NOT NULL,
      updated_at ${shortStr} NOT NULL
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS members (
      id ${idType} PRIMARY KEY,
      openid ${shortStr} UNIQUE NOT NULL,
      nickname ${shortStr} NOT NULL,
      phone ${shortStr} NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      is_activated INTEGER NOT NULL DEFAULT 0,
      level_name ${shortStr} NOT NULL DEFAULT '普通游客',
      discount_rate ${numFloat} NOT NULL DEFAULT 1.0,
      points INTEGER NOT NULL DEFAULT 0,
      checked_in_date ${shortStr} NOT NULL DEFAULT '',
      check_in_streak INTEGER NOT NULL DEFAULT 0,
      is_distributor INTEGER NOT NULL DEFAULT 0,
      created_at ${shortStr} NOT NULL
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS coupons (
      id ${idType} PRIMARY KEY,
      title ${shortStr} NOT NULL,
      subtitle TEXT NOT NULL,
      amount ${numFloat} NOT NULL,
      min_spend ${numFloat} NOT NULL DEFAULT 0,
      expires_at ${shortStr} NOT NULL,
      total_quota INTEGER NOT NULL DEFAULT 500,
      claimed_count INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at ${shortStr} NOT NULL
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS member_coupons (
      id ${idType} PRIMARY KEY,
      member_id ${idType} NOT NULL,
      coupon_id ${idType} NOT NULL,
      title ${shortStr} NOT NULL,
      subtitle TEXT NOT NULL,
      amount ${numFloat} NOT NULL,
      min_spend ${numFloat} NOT NULL DEFAULT 0,
      expires_at ${shortStr} NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      used_order_id ${idType},
      created_at ${shortStr} NOT NULL,
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS orders (
      id ${idType} PRIMARY KEY,
      member_id ${idType} NOT NULL,
      status ${shortStr} NOT NULL,
      subtotal ${numFloat} NOT NULL,
      discount ${numFloat} NOT NULL DEFAULT 0,
      coupon_discount ${numFloat} NOT NULL DEFAULT 0,
      total ${numFloat} NOT NULL,
      address_name ${shortStr} NOT NULL,
      address_phone ${shortStr} NOT NULL,
      address_region ${shortStr} NOT NULL,
      address_detail TEXT NOT NULL,
      carrier ${shortStr} NOT NULL DEFAULT '',
      tracking_no ${shortStr} NOT NULL DEFAULT '',
      remark TEXT NOT NULL,
      refund_reason TEXT NOT NULL,
      expires_at ${shortStr} NOT NULL DEFAULT '',
      created_at ${shortStr} NOT NULL,
      updated_at ${shortStr} NOT NULL,
      FOREIGN KEY (member_id) REFERENCES members(id)
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS order_items (
      id ${autoPk},
      order_id ${idType} NOT NULL,
      product_id ${idType} NOT NULL,
      title TEXT NOT NULL,
      image TEXT NOT NULL,
      color ${shortStr} NOT NULL,
      size ${shortStr} NOT NULL,
      unit_price ${numFloat} NOT NULL,
      quantity INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS group_buy_leads (
      id ${idType} PRIMARY KEY,
      org_name ${shortStr} NOT NULL,
      contact ${shortStr} NOT NULL,
      quantity_range ${shortStr} NOT NULL,
      status ${shortStr} NOT NULL DEFAULT 'new',
      admin_note TEXT NOT NULL,
      created_at ${shortStr} NOT NULL
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS distributor_applications (
      id ${idType} PRIMARY KEY,
      member_id ${idType} NOT NULL,
      name ${shortStr} NOT NULL,
      phone ${shortStr} NOT NULL,
      team ${shortStr} NOT NULL DEFAULT '',
      status ${shortStr} NOT NULL DEFAULT 'pending',
      commission_rate ${numFloat} NOT NULL DEFAULT 0.08,
      created_at ${shortStr} NOT NULL
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS points_logs (
      id ${autoPk},
      member_id ${idType} NOT NULL,
      delta INTEGER NOT NULL,
      reason TEXT NOT NULL,
      created_at ${shortStr} NOT NULL
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS audit_logs (
      id ${autoPk},
      actor_username ${shortStr} NOT NULL,
      actor_name ${shortStr} NOT NULL,
      action ${shortStr} NOT NULL,
      target_type ${shortStr} NOT NULL,
      target_id ${shortStr} NOT NULL DEFAULT '',
      detail TEXT NOT NULL,
      created_at ${shortStr} NOT NULL
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS system_settings (
      setting_key ${idType} PRIMARY KEY,
      setting_value TEXT NOT NULL,
      updated_at ${shortStr} NOT NULL
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS uploaded_media (
      filename ${idType} PRIMARY KEY,
      mime_type ${shortStr} NOT NULL,
      data_base64 ${longText} NOT NULL,
      size INTEGER NOT NULL DEFAULT 0,
      created_at ${shortStr} NOT NULL
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS member_favorites (
      member_id ${idType} NOT NULL,
      product_id ${idType} NOT NULL,
      created_at ${shortStr} NOT NULL,
      PRIMARY KEY (member_id, product_id),
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS order_logistics (
      id ${autoPk},
      order_id ${idType} NOT NULL,
      status_code ${shortStr} NOT NULL,
      title ${shortStr} NOT NULL,
      location ${shortStr} NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      created_at ${shortStr} NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS after_sales (
      id ${idType} PRIMARY KEY,
      order_id ${idType} NOT NULL,
      member_id ${idType} NOT NULL,
      type ${shortStr} NOT NULL,
      reason ${shortStr} NOT NULL,
      description TEXT NOT NULL,
      refund_amount ${numFloat} NOT NULL,
      status ${shortStr} NOT NULL DEFAULT 'pending',
      return_carrier ${shortStr} NOT NULL DEFAULT '',
      return_tracking_no ${shortStr} NOT NULL DEFAULT '',
      merchant_reply TEXT NOT NULL,
      created_at ${shortStr} NOT NULL,
      updated_at ${shortStr} NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
    )${tableSuffix}`,

    `CREATE TABLE IF NOT EXISTS points_items (
      id ${idType} PRIMARY KEY,
      title ${shortStr} NOT NULL,
      item_type ${shortStr} NOT NULL DEFAULT 'gift',
      points INTEGER NOT NULL,
      stock INTEGER NOT NULL DEFAULT 50,
      redeemed_count INTEGER NOT NULL DEFAULT 0,
      image TEXT NOT NULL,
      tag ${shortStr} NOT NULL DEFAULT '热兑',
      coupon_amount ${numFloat} NOT NULL DEFAULT 0,
      coupon_min_spend ${numFloat} NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at ${shortStr} NOT NULL
    )${tableSuffix}`,
  ];
}

export async function ensureIndexes(db: DbClient) {
  const indexSpecs = [
    { name: 'idx_products_active', sql: 'CREATE INDEX idx_products_active ON products(is_active, category_group)' },
    { name: 'idx_orders_member_status', sql: 'CREATE INDEX idx_orders_member_status ON orders(member_id, status)' },
    { name: 'idx_member_coupons_member', sql: 'CREATE INDEX idx_member_coupons_member ON member_coupons(member_id, used)' },
    { name: 'idx_order_logistics_order', sql: 'CREATE INDEX idx_order_logistics_order ON order_logistics(order_id)' },
    { name: 'idx_after_sales_order', sql: 'CREATE INDEX idx_after_sales_order ON after_sales(order_id, status)' },
  ];

  for (const idx of indexSpecs) {
    if (db.dialect === 'mysql') {
      const existing = await db.get<{ c: number }>(
        'SELECT COUNT(*) as c FROM information_schema.statistics WHERE table_schema = DATABASE() AND index_name = ?',
        [idx.name],
      );
      if (!existing || Number(existing.c) === 0) {
        await db.exec(idx.sql);
      }
    } else {
      await db.exec(idx.sql.replace('CREATE INDEX ', 'CREATE INDEX IF NOT EXISTS '));
    }
  }
}

export async function ensureColumnAsync(
  db: DbClient,
  table: string,
  column: string,
  definition: string,
) {
  if (db.dialect === 'sqlite') {
    const cols = await db.all<{ name: string }>(`PRAGMA table_info(${table})`);
    if (!cols.some((c) => c.name === column)) {
      await db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
    return;
  }

  if (db.dialect === 'postgres') {
    const row = await db.get<{ c: number }>(
      "SELECT COUNT(*) as c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ? AND column_name = ?",
      [table, column],
    );
    if (!row || Number(row.c) === 0) {
      await db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
    return;
  }

  // MySQL
  const row = await db.get<{ c: number }>(
    'SELECT COUNT(*) as c FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?',
    [table, column],
  );
  if (!row || Number(row.c) === 0) {
    await db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}
