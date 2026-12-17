import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { createDbClient, type DbClient, type QueryExecutor } from './adapter.js';
import { ensureColumnAsync, ensureIndexes, getSchemaStatements } from './schema.js';
import {
  SEED_BANNERS,
  SEED_BRANDS,
  SEED_COUPONS,
  SEED_DISTRIBUTORS,
  SEED_EXTRA_MEMBERS,
  SEED_GROUP_BUY_LEADS,
  SEED_ORDERS,
  SEED_PRODUCTS,
} from './seedData.js';

const DEFAULT_DB_DIR = path.resolve(process.cwd(), 'server', 'data');
export const DB_PATH = process.env.DB_PATH || path.join(DEFAULT_DB_DIR, 'yuelang.db');
export const IS_DB_MEDIA_MODE = Boolean(
  process.env.VERCEL || process.env.STORAGE_MODE === 'db',
);
export const UPLOADS_DIR =
  process.env.UPLOADS_DIR ||
  (process.env.VERCEL ? '/tmp/uploads' : path.join(path.dirname(DB_PATH), 'uploads'));

let dbInstance: DbClient | null = null;
let initPromise: Promise<DbClient> | null = null;

export function nowFormatted(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function todayKey(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getDb(): DbClient {
  if (!dbInstance) {
    throw new Error('数据库尚未初始化，请先调用 initDb()');
  }
  return dbInstance;
}

const SCHEMA_VERSION = 'v5';

export async function initDb(): Promise<DbClient> {
  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      if (!IS_DB_MEDIA_MODE) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      const db = await createDbClient(DB_PATH);

      // Fast path for warm/existing cloud DBs: 1 single round-trip instead of 32 DDL/seed queries!
      let isUpToDate = false;
      try {
        const ver = await getSystemSetting(db, 'schema_version');
        if (ver === SCHEMA_VERSION) {
          isUpToDate = true;
        }
      } catch {
        isUpToDate = false;
      }

      if (!isUpToDate) {
        await db.ping();
        for (const ddl of getSchemaStatements(db.dialect)) {
          await db.exec(ddl);
        }
        await runSafeMigrations(db);
        await ensureIndexes(db);
        await seedIfEmpty(db);
        await upsertSystemSetting(db, 'schema_version', SCHEMA_VERSION);
      }

      dbInstance = db;
      return db;
    } catch (err) {
      initPromise = null;
      throw err;
    }
  })();

  return initPromise;
}

async function runSafeMigrations(db: DbClient) {
  await ensureColumnAsync(db, 'brands', 'logo_url', "TEXT NOT NULL DEFAULT ''");
  await ensureColumnAsync(
    db,
    'orders',
    'expires_at',
    db.dialect === 'mysql' ? "VARCHAR(191) NOT NULL DEFAULT ''" : "TEXT NOT NULL DEFAULT ''",
  );
  await ensureColumnAsync(db, 'members', 'password_hash', "TEXT NOT NULL DEFAULT ''");

  // Migrate legacy SQLite system_settings(key, value) column names if created by an older local DB
  if (db.dialect === 'sqlite') {
    const cols = await db.all<{ name: string }>('PRAGMA table_info(system_settings)');
    if (cols.some((c) => c.name === 'key') && !cols.some((c) => c.name === 'setting_key')) {
      await db.exec(`
        CREATE TABLE system_settings_new (
          setting_key TEXT PRIMARY KEY,
          setting_value TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        INSERT INTO system_settings_new (setting_key, setting_value, updated_at)
        SELECT key, value, updated_at FROM system_settings;
        DROP TABLE system_settings;
        ALTER TABLE system_settings_new RENAME TO system_settings;
      `);
    }
  }

  // Ensure default demo member has login credentials (13800136029 / 123456) for 1-click demo login
  const demoMember = await db.get<Record<string, unknown>>(
    "SELECT id, phone, password_hash FROM members WHERE id = 'member-default'",
  );
  if (demoMember && (!demoMember.password_hash || !demoMember.phone)) {
    const demoHash = bcrypt.hashSync('123456', 8);
    await db.run(
      "UPDATE members SET phone = CASE WHEN phone = '' THEN '13800136029' ELSE phone END, password_hash = CASE WHEN password_hash = '' THEN ? ELSE password_hash END WHERE id = 'member-default'",
      [demoHash],
    );
  }

  // Backfill realistic logistics timeline, after-sale tickets & points mall items if empty
  await seedLogisticsAndAfterSales(db);
  await seedPointsItems(db);

  // Ensure default system settings exist across all dialects
  const existingExpire = await getSystemSetting(db, 'order_expire_minutes');
  if (!existingExpire) {
    await upsertSystemSetting(db, 'order_expire_minutes', '30');
  }
  const existingName = await getSystemSetting(db, 'store_name');
  if (!existingName) {
    await upsertSystemSetting(db, 'store_name', '跃浪体育');
  }
}

async function seedPointsItems(db: DbClient) {
  const count = await db.get<{ c: number }>('SELECT COUNT(*) as c FROM points_items');
  if (Number(count?.c || 0) > 0) return;
  const ts = nowFormatted();
  const initialItems = [
    {
      id: 'pm-1',
      title: '防雾泳镜专用喷剂 15ml',
      itemType: 'gift',
      points: 180,
      stock: 46,
      image: '/images/prod-goggles.jpg',
      tag: '热兑',
      couponAmount: 0,
      couponMinSpend: 0,
      sortOrder: 1,
    },
    {
      id: 'pm-2',
      title: '跃浪硅胶防水耳塞鼻夹套装',
      itemType: 'gift',
      points: 120,
      stock: 82,
      image: '/images/prod-swim-cap.jpg',
      tag: '实用',
      couponAmount: 0,
      couponMinSpend: 0,
      sortOrder: 2,
    },
    {
      id: 'pm-3',
      title: '全场满299减40元大额券',
      itemType: 'coupon',
      points: 250,
      stock: 99,
      image: '/images/hero-racing.jpg',
      tag: '超值',
      couponAmount: 40,
      couponMinSpend: 299,
      sortOrder: 3,
    },
    {
      id: 'pm-4',
      title: '专业干湿分离网眼训练背袋',
      itemType: 'gift',
      points: 420,
      stock: 19,
      image: '/images/prod-fins.jpg',
      tag: '限量',
      couponAmount: 0,
      couponMinSpend: 0,
      sortOrder: 4,
    },
  ];
  for (const it of initialItems) {
    await db.run(
      `INSERT INTO points_items (
        id, title, item_type, points, stock, redeemed_count, image, tag,
        coupon_amount, coupon_min_spend, sort_order, is_active, created_at
      ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, 1, ?)`,
      [
        it.id,
        it.title,
        it.itemType,
        it.points,
        it.stock,
        it.image,
        it.tag,
        it.couponAmount,
        it.couponMinSpend,
        it.sortOrder,
        ts,
      ],
    );
  }
}

async function seedLogisticsAndAfterSales(db: DbClient) {
  const logCount = await db.get<{ c: number }>('SELECT COUNT(*) as c FROM order_logistics');
  if (Number(logCount?.c || 0) === 0) {
    const existingOrders = await db.all<Record<string, unknown>>('SELECT * FROM orders');
    for (const o of existingOrders) {
      const oid = String(o.id);
      const status = String(o.status);
      const created = String(o.created_at);
      await db.run(
        `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
         VALUES (?, 'ordered', '订单已提交', '跃浪体育商城', '系统已接单，锁定商品库存', ?)`,
        [oid, created],
      );
      if (status !== 'unpaid' && status !== 'cancelled') {
        await db.run(
          `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
           VALUES (?, 'paid', '支付成功 · 仓库配货中', '成都直营中心仓', '支付已确认，仓库正在按规格拣货打包', ?)`,
          [oid, created],
        );
      }
      if (o.tracking_no) {
        const carrier = String(o.carrier || '顺丰速运');
        const no = String(o.tracking_no);
        await db.run(
          `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
           VALUES (?, 'shipped', '商家已发货 · 快递已揽件', '成都市双流航空转运中心', ?, ?)`,
          [oid, `${carrier}已揽收包裹，运单号 ${no}`, created],
        );
        await db.run(
          `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
           VALUES (?, 'in_transit', '干线运输中', '成都转运中心 → 目的地分拨中心', '快件已装车发出，预计次日送达', ?)`,
          [oid, String(o.updated_at || created)],
        );
      }
      if (status === 'completed') {
        await db.run(
          `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
           VALUES (?, 'signed', '已签收', ?, '包裹已确认签收，感谢选购跃浪体育！', ?)`,
          [oid, String(o.address_region || '收货地'), String(o.updated_at || created)],
        );
      }
    }
  }

  const asCount = await db.get<{ c: number }>('SELECT COUNT(*) as c FROM after_sales');
  if (Number(asCount?.c || 0) === 0) {
    const refundOrders = await db.all<Record<string, unknown>>(
      "SELECT * FROM orders WHERE status = 'refund'",
    );
    for (const o of refundOrders) {
      const oid = String(o.id);
      const ts = String(o.updated_at || o.created_at);
      await db.run(
        `INSERT INTO after_sales (
          id, order_id, member_id, type, reason, description, refund_amount,
          status, return_carrier, return_tracking_no, merchant_reply, created_at, updated_at
        ) VALUES (?, ?, ?, 'return_refund', '买错尺码/度数', ?, ?, 'pending', '', '', '', ?, ?)`,
        [
          `AS-${oid.slice(-6)}`,
          oid,
          String(o.member_id),
          String(o.refund_reason || '申请退货退款'),
          Number(o.total),
          ts,
          ts,
        ],
      );
    }
  }
}

export async function getSystemSetting(db: QueryExecutor, key: string): Promise<string | null> {
  const row = await db.get<{ setting_value: string }>(
    'SELECT setting_value FROM system_settings WHERE setting_key = ?',
    [key],
  );
  return row ? String(row.setting_value) : null;
}

export async function upsertSystemSetting(db: QueryExecutor, key: string, value: string) {
  const ts = nowFormatted();
  const exists = await db.get<{ setting_key: string }>(
    'SELECT setting_key FROM system_settings WHERE setting_key = ?',
    [key],
  );
  if (exists) {
    await db.run(
      'UPDATE system_settings SET setting_value = ?, updated_at = ? WHERE setting_key = ?',
      [value, ts, key],
    );
  } else {
    await db.run(
      'INSERT INTO system_settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?)',
      [key, value, ts],
    );
  }
}

async function seedIfEmpty(db: DbClient) {
  const adminCount = await db.get<{ c: number }>('SELECT COUNT(*) as c FROM admins');
  if (Number(adminCount?.c || 0) === 0) {
    const hash = bcrypt.hashSync(process.env.ADMIN_DEFAULT_PASSWORD || 'yuelang2026', 10);
    await db.run(
      'INSERT INTO admins (id, username, password_hash, display_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      ['admin-1', 'admin', hash, '跃浪主理人', 'owner', nowFormatted()],
    );
  }

  const brandCount = await db.get<{ c: number }>('SELECT COUNT(*) as c FROM brands');
  if (Number(brandCount?.c || 0) === 0) {
    for (let idx = 0; idx < SEED_BRANDS.length; idx += 1) {
      const b = SEED_BRANDS[idx];
      await db.run(
        'INSERT INTO brands (id, name, cn_name, tagline, accent_color, logo_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)',
        [b.id, b.name, b.cnName, b.tagline, b.accentColor, '', idx + 1],
      );
    }
  }

  const bannerCount = await db.get<{ c: number }>('SELECT COUNT(*) as c FROM banners');
  if (Number(bannerCount?.c || 0) === 0) {
    for (let idx = 0; idx < SEED_BANNERS.length; idx += 1) {
      const b = SEED_BANNERS[idx];
      await db.run(
        'INSERT INTO banners (id, brand_badge, headline, subheadline, cta_label, image, filter_json, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)',
        [
          b.id,
          b.brandBadge,
          b.headline,
          b.subheadline,
          b.ctaLabel,
          b.image,
          JSON.stringify(b.filter),
          idx + 1,
        ],
      );
    }
  }

  const prodCount = await db.get<{ c: number }>('SELECT COUNT(*) as c FROM products');
  if (Number(prodCount?.c || 0) === 0) {
    const ts = nowFormatted();
    for (const p of SEED_PRODUCTS) {
      await db.run(
        `INSERT INTO products (
          id, title, short_title, brand_id, brand_name, category_group, sub_category, ip_id,
          price, original_price, member_price, sales, tag,
          is_new, is_clearance, is_recommended, is_active,
          images_json, colors_json, sizes_json, highlights_json, specs_json, stock, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id,
          p.title,
          p.shortTitle,
          p.brandId,
          p.brandName,
          p.categoryGroup,
          p.subCategory,
          p.ipId ?? null,
          p.price,
          p.originalPrice,
          p.memberPrice,
          p.sales,
          p.tag ?? null,
          p.isNew ? 1 : 0,
          p.isClearance ? 1 : 0,
          p.isRecommended ? 1 : 0,
          JSON.stringify(p.images),
          JSON.stringify(p.sku.colors),
          JSON.stringify(p.sku.sizes),
          JSON.stringify(p.highlights),
          JSON.stringify(p.fabricSpecs),
          p.stock,
          ts,
          ts,
        ],
      );
    }
  }

  const memberCount = await db.get<{ c: number }>('SELECT COUNT(*) as c FROM members');
  if (Number(memberCount?.c || 0) === 0) {
    const ts = nowFormatted();
    const demoPassHash = bcrypt.hashSync('123456', 8);
    await db.run(
      `INSERT INTO members (
        id, openid, nickname, phone, password_hash, is_activated, level_name, discount_rate,
        points, checked_in_date, check_in_streak, is_distributor, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'member-default',
        'wx_openid_demo_visitor',
        '林思远（演示号）',
        '13800136029',
        demoPassHash,
        0,
        '普通会员',
        1.0,
        0,
        '',
        0,
        0,
        ts,
      ],
    );
    for (const m of SEED_EXTRA_MEMBERS) {
      await db.run(
        `INSERT INTO members (
          id, openid, nickname, phone, password_hash, is_activated, level_name, discount_rate,
          points, checked_in_date, check_in_streak, is_distributor, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          m.id,
          m.openid,
          m.nickname,
          m.phone,
          demoPassHash,
          m.is_activated,
          m.level_name,
          m.discount_rate,
          m.points,
          m.checked_in_date,
          m.check_in_streak,
          m.is_distributor,
          ts,
        ],
      );
    }
  }

  const couponCount = await db.get<{ c: number }>('SELECT COUNT(*) as c FROM coupons');
  if (Number(couponCount?.c || 0) === 0) {
    const ts = nowFormatted();
    for (const c of SEED_COUPONS) {
      await db.run(
        `INSERT INTO coupons (id, title, subtitle, amount, min_spend, expires_at, total_quota, claimed_count, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 500, 3, 1, ?)`,
        [c.id, c.title, c.subtitle, c.amount, c.minSpend, c.expiresAt, ts],
      );
      await db.run(
        `INSERT INTO member_coupons (id, member_id, coupon_id, title, subtitle, amount, min_spend, expires_at, used, used_order_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)`,
        [
          `mc-default-${c.id}`,
          'member-default',
          c.id,
          c.title,
          c.subtitle,
          c.amount,
          c.minSpend,
          c.expiresAt,
          ts,
        ],
      );
    }
  }

  const orderCount = await db.get<{ c: number }>('SELECT COUNT(*) as c FROM orders');
  if (Number(orderCount?.c || 0) === 0) {
    for (const o of SEED_ORDERS) {
      await db.run(
        `INSERT INTO orders (
          id, member_id, status, subtotal, discount, coupon_discount, total,
          address_name, address_phone, address_region, address_detail,
          carrier, tracking_no, remark, refund_reason, expires_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)`,
        [
          o.id,
          o.member_id,
          o.status,
          o.subtotal,
          o.discount,
          o.coupon_discount,
          o.total,
          o.address_name,
          o.address_phone,
          o.address_region,
          o.address_detail,
          o.carrier,
          o.tracking_no,
          o.remark,
          o.refund_reason,
          o.created_at,
          o.created_at,
        ],
      );
      for (const item of o.items) {
        await db.run(
          `INSERT INTO order_items (order_id, product_id, title, image, color, size, unit_price, quantity)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            o.id,
            item.product_id,
            item.title,
            item.image,
            item.color,
            item.size,
            item.unit_price,
            item.quantity,
          ],
        );
      }
    }
  }

  const leadCount = await db.get<{ c: number }>('SELECT COUNT(*) as c FROM group_buy_leads');
  if (Number(leadCount?.c || 0) === 0) {
    for (const l of SEED_GROUP_BUY_LEADS) {
      await db.run(
        `INSERT INTO group_buy_leads (id, org_name, contact, quantity_range, status, admin_note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [l.id, l.org_name, l.contact, l.quantity_range, l.status, l.admin_note, l.created_at],
      );
    }
  }

  const distCount = await db.get<{ c: number }>(
    'SELECT COUNT(*) as c FROM distributor_applications',
  );
  if (Number(distCount?.c || 0) === 0) {
    for (const d of SEED_DISTRIBUTORS) {
      await db.run(
        `INSERT INTO distributor_applications (id, member_id, name, phone, team, status, commission_rate, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [d.id, d.member_id, d.name, d.phone, d.team, d.status, d.commission_rate, d.created_at],
      );
    }
  }
}

export async function resetDatabase() {
  const db = getDb();
  const tables = [
    'after_sales',
    'order_logistics',
    'member_favorites',
    'order_items',
    'orders',
    'member_coupons',
    'coupons',
    'points_logs',
    'points_items',
    'group_buy_leads',
    'distributor_applications',
    'products',
    'banners',
    'brands',
    'members',
  ];
  for (const t of tables) {
    await db.run(`DELETE FROM ${t}`);
  }
  await seedIfEmpty(db);
  await seedLogisticsAndAfterSales(db);
  await seedPointsItems(db);
}

export function mapPointsItemRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    title: String(row.title),
    itemType: String(row.item_type) === 'coupon' ? ('coupon' as const) : ('gift' as const),
    points: Number(row.points),
    stock: Number(row.stock),
    redeemedCount: Number(row.redeemed_count || 0),
    image: String(row.image),
    tag: String(row.tag || '热兑'),
    couponAmount: Number(row.coupon_amount || 0),
    couponMinSpend: Number(row.coupon_min_spend || 0),
    sortOrder: Number(row.sort_order || 0),
    isActive: Boolean(Number(row.is_active)),
    createdAt: String(row.created_at || ''),
  };
}

// Row mappers
export function mapProductRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    title: String(row.title),
    shortTitle: String(row.short_title),
    brandId: String(row.brand_id),
    brandName: String(row.brand_name),
    categoryGroup: String(row.category_group),
    subCategory: String(row.sub_category),
    ipId: row.ip_id ? String(row.ip_id) : undefined,
    price: Number(row.price),
    originalPrice: Number(row.original_price),
    memberPrice: Number(row.member_price),
    sales: Number(row.sales),
    tag: row.tag ? String(row.tag) : undefined,
    isNew: Boolean(Number(row.is_new)),
    isClearance: Boolean(Number(row.is_clearance)),
    isRecommended: Boolean(Number(row.is_recommended)),
    isActive: Boolean(Number(row.is_active)),
    images: JSON.parse(String(row.images_json || '[]')) as string[],
    sku: {
      colors: JSON.parse(String(row.colors_json || '[]')) as string[],
      sizes: JSON.parse(String(row.sizes_json || '[]')) as string[],
    },
    highlights: JSON.parse(String(row.highlights_json || '[]')) as string[],
    fabricSpecs: JSON.parse(String(row.specs_json || '[]')) as { label: string; value: string }[],
    stock: Number(row.stock),
    createdAt: String(row.created_at || ''),
    updatedAt: String(row.updated_at || ''),
  };
}

export function mapBannerRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    brandBadge: String(row.brand_badge),
    headline: String(row.headline),
    subheadline: String(row.subheadline),
    ctaLabel: String(row.cta_label),
    image: String(row.image),
    filter: JSON.parse(String(row.filter_json || '{}')),
    sortOrder: Number(row.sort_order),
    isActive: Boolean(Number(row.is_active)),
  };
}

export function mapMemberRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    nickname: String(row.nickname),
    phone: String(row.phone || ''),
    isActivated: Boolean(Number(row.is_activated)),
    levelName: String(row.level_name),
    discountRate: Number(row.discount_rate),
    points: Number(row.points),
    checkedInToday: String(row.checked_in_date || '') === todayKey(),
    checkInStreak: Number(row.check_in_streak),
    isDistributor: Boolean(Number(row.is_distributor)),
    createdAt: String(row.created_at || ''),
  };
}

export async function mapOrdersWithItems(
  db: QueryExecutor,
  orderRows: Record<string, unknown>[],
) {
  if (orderRows.length === 0) return [];

  // Single batched IN query instead of N+1 sequential queries per order!
  const orderIds = orderRows.map((o) => String(o.id));
  const placeholders = orderIds.map(() => '?').join(', ');
  const [allItemsRaw, allLogsRaw, allAfterSalesRaw] = await Promise.all([
    db.all<Record<string, unknown>>(
      `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
      orderIds,
    ),
    db.all<Record<string, unknown>>(
      `SELECT * FROM order_logistics WHERE order_id IN (${placeholders}) ORDER BY id DESC`,
      orderIds,
    ),
    db.all<Record<string, unknown>>(
      `SELECT * FROM after_sales WHERE order_id IN (${placeholders}) ORDER BY created_at DESC`,
      orderIds,
    ),
  ]);

  const itemsByOrder = new Map<
    string,
    {
      productId: string;
      title: string;
      image: string;
      color: string;
      size: string;
      unitPrice: number;
      quantity: number;
    }[]
  >();
  for (const it of allItemsRaw) {
    const oid = String(it.order_id);
    const list = itemsByOrder.get(oid) ?? [];
    list.push({
      productId: String(it.product_id),
      title: String(it.title),
      image: String(it.image),
      color: String(it.color),
      size: String(it.size),
      unitPrice: Number(it.unit_price),
      quantity: Number(it.quantity),
    });
    itemsByOrder.set(oid, list);
  }

  const logsByOrder = new Map<
    string,
    {
      id: number;
      statusCode: string;
      title: string;
      location: string;
      description: string;
      createdAt: string;
    }[]
  >();
  for (const lg of allLogsRaw) {
    const oid = String(lg.order_id);
    const list = logsByOrder.get(oid) ?? [];
    list.push({
      id: Number(lg.id),
      statusCode: String(lg.status_code),
      title: String(lg.title),
      location: String(lg.location || ''),
      description: String(lg.description),
      createdAt: String(lg.created_at),
    });
    logsByOrder.set(oid, list);
  }

  const afterSaleByOrder = new Map<
    string,
    {
      id: string;
      orderId: string;
      memberId: string;
      type: string;
      reason: string;
      description: string;
      refundAmount: number;
      status: string;
      returnCarrier: string;
      returnTrackingNo: string;
      merchantReply: string;
      createdAt: string;
      updatedAt: string;
    }
  >();
  for (const asRow of allAfterSalesRaw) {
    const oid = String(asRow.order_id);
    if (!afterSaleByOrder.has(oid)) {
      afterSaleByOrder.set(oid, {
        id: String(asRow.id),
        orderId: oid,
        memberId: String(asRow.member_id),
        type: String(asRow.type),
        reason: String(asRow.reason),
        description: String(asRow.description || ''),
        refundAmount: Number(asRow.refund_amount),
        status: String(asRow.status),
        returnCarrier: String(asRow.return_carrier || ''),
        returnTrackingNo: String(asRow.return_tracking_no || ''),
        merchantReply: String(asRow.merchant_reply || ''),
        createdAt: String(asRow.created_at),
        updatedAt: String(asRow.updated_at),
      });
    }
  }

  return orderRows.map((o) => {
    const oid = String(o.id);
    return {
      id: oid,
      memberId: String(o.member_id),
      createdAt: String(o.created_at),
      updatedAt: String(o.updated_at),
      status: String(o.status),
      items: itemsByOrder.get(oid) ?? [],
      logistics: logsByOrder.get(oid) ?? [],
      afterSale: afterSaleByOrder.get(oid) ?? null,
      subtotal: Number(o.subtotal),
      discount: Number(o.discount),
      couponDiscount: Number(o.coupon_discount),
      total: Number(o.total),
      address: {
        id: 'order-addr',
        name: String(o.address_name),
        phone: String(o.address_phone),
        region: String(o.address_region),
        detail: String(o.address_detail),
      },
      carrier: String(o.carrier || ''),
      trackingNo: o.tracking_no ? String(o.tracking_no) : undefined,
      remark: o.remark ? String(o.remark) : undefined,
      refundReason: o.refund_reason ? String(o.refund_reason) : undefined,
      expiresAt: o.expires_at ? String(o.expires_at) : undefined,
    };
  });
}
