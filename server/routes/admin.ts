import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { type AuthenticatedRequest, requireAdmin, signAdminToken } from '../auth.js';
import {
  IS_DB_MEDIA_MODE,
  UPLOADS_DIR,
  getDb,
  getSystemSetting,
  mapBannerRow,
  mapMemberRow,
  mapOrdersWithItems,
  mapPointsItemRow,
  mapProductRow,
  nowFormatted,
  resetDatabase,
  upsertSystemSetting,
} from '../db/database.js';
import {
  getOrderExpireMinutes,
  maybeSweepExpiredOrders,
  sweepExpiredUnpaidOrders,
} from '../jobs/orderExpiry.js';
import { recordAudit } from '../services/audit.js';

const router = Router();

function actorOf(req: AuthenticatedRequest) {
  return {
    username: req.admin?.username || 'admin',
    displayName: req.admin?.displayName || '管理员',
  };
}

function csvCell(val: unknown): string {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const ORDER_STATUS_CN: Record<string, string> = {
  unpaid: '待付款',
  to_ship: '待发货',
  to_receive: '已发货',
  completed: '已完成',
  refund: '退款售后',
  cancelled: '已取消',
};

// POST /api/admin/login
router.post('/login', async (req, res) => {
  const db = getDb();
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username?.trim() || !password) {
    res.status(400).json({ error: '请输入管理员账号和密码' });
    return;
  }

  const admin = await db.get<Record<string, unknown>>('SELECT * FROM admins WHERE username = ?', [
    username.trim(),
  ]);

  if (!admin || !bcrypt.compareSync(password, String(admin.password_hash))) {
    res.status(401).json({ error: '账号或密码错误（默认 admin / yuelang2026）' });
    return;
  }

  const payload = {
    id: String(admin.id),
    username: String(admin.username),
    displayName: String(admin.display_name),
    role: String(admin.role),
  };
  const token = signAdminToken(payload);
  await recordAudit(payload, '管理员登录', 'system', payload.username, '成功登录商家运营管理后台');
  res.json({ token, admin: payload });
});

// Protect all routes below
router.use(requireAdmin);

// GET /api/admin/me
router.get('/me', (req: AuthenticatedRequest, res) => {
  const db = getDb();
  res.json({
    admin: req.admin,
    dbDialect: db.dialect,
    dbPath: db.targetLabel,
    uploadsDir: UPLOADS_DIR,
  });
});

// GET /api/admin/dashboard — Fully parallelized queries (1 wave instead of 17 sequential RTTs!)
router.get('/dashboard', async (_req, res) => {
  await maybeSweepExpiredOrders();
  const db = getDb();

  const [
    gmvRow,
    statusCounts,
    prodStats,
    memberStats,
    leadPending,
    distPending,
    categoryBreakdownRaw,
    lowStockRows,
    recentOrderRows,
    orderExpireMinutes,
  ] = await Promise.all([
    db.get<{ gmv: number; count: number }>(
      "SELECT COALESCE(SUM(total), 0) as gmv, COUNT(*) as count FROM orders WHERE status IN ('to_ship', 'to_receive', 'completed') AND total > 0",
    ),
    db.all<{ status: string; count: number }>(
      'SELECT status, COUNT(*) as count FROM orders GROUP BY status',
    ),
    db.get<{ total: number; active: number; lowstock: number }>(
      'SELECT COUNT(*) as total, SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active, SUM(CASE WHEN stock < 40 THEN 1 ELSE 0 END) as lowstock FROM products',
    ),
    db.get<{ total: number; activated: number }>(
      'SELECT COUNT(*) as total, SUM(CASE WHEN is_activated = 1 THEN 1 ELSE 0 END) as activated FROM members',
    ),
    db.get<{ c: number }>("SELECT COUNT(*) as c FROM group_buy_leads WHERE status = 'new'"),
    db.get<{ c: number }>(
      "SELECT COUNT(*) as c FROM distributor_applications WHERE status = 'pending'",
    ),
    db.all<Record<string, unknown>>(
      `SELECT category_group, COUNT(*) as product_count, SUM(sales) as total_sales, SUM(stock) as total_stock
       FROM products
       GROUP BY category_group
       ORDER BY total_sales DESC`,
    ),
    db.all<Record<string, unknown>>(
      'SELECT * FROM products WHERE stock < 50 ORDER BY stock ASC LIMIT 6',
    ),
    db.all<Record<string, unknown>>('SELECT * FROM orders ORDER BY created_at DESC LIMIT 6'),
    getOrderExpireMinutes(),
  ]);

  const statusMap: Record<string, number> = {};
  statusCounts.forEach((r) => {
    statusMap[String(r.status)] = Number(r.count);
  });

  const categoryBreakdown = categoryBreakdownRaw.map((c) => ({
    categoryGroup: String(c.category_group),
    productCount: Number(c.product_count || 0),
    totalSales: Number(c.total_sales || 0),
    totalStock: Number(c.total_stock || 0),
  }));

  const lowStockProducts = lowStockRows.map(mapProductRow);
  const recentOrders = await mapOrdersWithItems(db, recentOrderRows);

  res.json({
    kpis: {
      gmv: Number(Number(gmvRow?.gmv || 0).toFixed(2)),
      paidOrders: Number(gmvRow?.count || 0),
      toShipCount: statusMap.to_ship || 0,
      refundCount: statusMap.refund || 0,
      activeProducts: Number(prodStats?.active || 0),
      totalProducts: Number(prodStats?.total || 0),
      lowStockCount: Number(prodStats?.lowstock || 0),
      totalMembers: Number(memberStats?.total || 0),
      activatedMembers: Number(memberStats?.activated || 0),
      pendingLeads: Number(leadPending?.c || 0),
      pendingDistributors: Number(distPending?.c || 0),
    },
    statusCounts: statusMap,
    categoryBreakdown,
    lowStockProducts,
    recentOrders,
    dbDialect: db.dialect,
    dbPath: db.targetLabel,
    orderExpireMinutes,
  });
});

// ==================== LOCAL IMAGE UPLOAD & GALLERY ====================
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

router.get('/uploads', async (_req, res) => {
  if (IS_DB_MEDIA_MODE) {
    const db = getDb();
    const rows = await db.all<Record<string, unknown>>(
      'SELECT filename, size, created_at FROM uploaded_media ORDER BY created_at DESC',
    );
    const files = rows.map((r) => ({
      filename: String(r.filename),
      url: `/api/media/${String(r.filename)}`,
      size: Number(r.size || 0),
      uploadedAt: String(r.created_at || ''),
    }));
    res.json({ files, uploadsDir: 'PostgreSQL / DB 表 (uploaded_media)' });
    return;
  }

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const files = fs
    .readdirSync(UPLOADS_DIR)
    .filter((name) => /\.(jpg|jpeg|png|webp|gif)$/i.test(name))
    .map((name) => {
      const fullPath = path.join(UPLOADS_DIR, name);
      const stat = fs.statSync(fullPath);
      return {
        filename: name,
        url: `/uploads/${name}`,
        size: stat.size,
        uploadedAt: stat.mtime.toISOString().slice(0, 16).replace('T', ' '),
        mtimeMs: stat.mtimeMs,
      };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  res.json({ files, uploadsDir: UPLOADS_DIR });
});

router.post('/upload', async (req: AuthenticatedRequest, res) => {
  const { filename = 'image.png', dataUrl } = req.body as {
    filename?: string;
    dataUrl?: string;
  };
  if (!dataUrl || typeof dataUrl !== 'string') {
    res.status(400).json({ error: '缺少图片数据' });
    return;
  }

  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    res.status(400).json({ error: '仅支持 JPG / PNG / WebP / GIF 格式图片上传' });
    return;
  }

  const mime = match[1].toLowerCase();
  const ext = MIME_TO_EXT[mime];
  if (!ext) {
    res.status(400).json({ error: `不支持的图片类型：${mime}` });
    return;
  }

  const buffer = Buffer.from(match[2], 'base64');
  const maxBytes = IS_DB_MEDIA_MODE ? 3 * 1024 * 1024 : 5 * 1024 * 1024;
  if (buffer.length > maxBytes) {
    res.status(400).json({
      error: `单张图片大小不能超过 ${IS_DB_MEDIA_MODE ? '3MB（Vercel 无服务器限制）' : '5MB'}`,
    });
    return;
  }

  const safeId = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  let publicUrl = `/uploads/${safeId}`;

  if (IS_DB_MEDIA_MODE) {
    const db = getDb();
    await db.run(
      'INSERT INTO uploaded_media (filename, mime_type, data_base64, size, created_at) VALUES (?, ?, ?, ?, ?)',
      [safeId, mime, match[2], buffer.length, nowFormatted()],
    );
    publicUrl = `/api/media/${safeId}`;
  } else {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const targetPath = path.join(UPLOADS_DIR, safeId);
    fs.writeFileSync(targetPath, buffer);
  }

  await recordAudit(
    actorOf(req),
    '上传图片素材',
    'media',
    safeId,
    `原始文件名：${path.basename(filename)}（${(buffer.length / 1024).toFixed(1)} KB）`,
  );

  res.status(201).json({ url: publicUrl, filename: safeId, size: buffer.length });
});

router.delete('/uploads/:filename', async (req: AuthenticatedRequest, res) => {
  const safeName = path.basename(String(req.params.filename));
  if (IS_DB_MEDIA_MODE) {
    const db = getDb();
    await db.run('DELETE FROM uploaded_media WHERE filename = ?', [safeName]);
    await recordAudit(actorOf(req), '删除图片素材', 'media', safeName, `删除云端数据库图片 ${safeName}`);
  } else {
    const fullPath = path.join(UPLOADS_DIR, safeName);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      await recordAudit(actorOf(req), '删除图片素材', 'media', safeName, `删除本地上传图片 ${safeName}`);
    }
  }
  res.json({ ok: true });
});

// ==================== BRANDS CRUD (Single-query aggregation, zero N+1) ====================
router.get('/brands', async (_req, res) => {
  const db = getDb();
  const [rows, countRows] = await Promise.all([
    db.all<Record<string, unknown>>('SELECT * FROM brands ORDER BY sort_order ASC, id ASC'),
    db.all<{ brand_id: string; c: number }>(
      'SELECT brand_id, COUNT(*) as c FROM products GROUP BY brand_id',
    ),
  ]);
  const countMap = new Map<string, number>();
  countRows.forEach((r) => countMap.set(String(r.brand_id), Number(r.c || 0)));

  const brands = rows.map((b) => {
    const id = String(b.id);
    return {
      id,
      name: String(b.name),
      cnName: String(b.cn_name),
      tagline: String(b.tagline),
      accentColor: String(b.accent_color),
      logoUrl: b.logo_url ? String(b.logo_url) : '',
      sortOrder: Number(b.sort_order),
      isActive: Boolean(Number(b.is_active)),
      productCount: countMap.get(id) ?? 0,
    };
  });
  res.json({ brands });
});

router.post('/brands', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const { id, name, cnName, tagline, accentColor, logoUrl, sortOrder } = req.body as {
    id?: string;
    name?: string;
    cnName?: string;
    tagline?: string;
    accentColor?: string;
    logoUrl?: string;
    sortOrder?: number;
  };
  if (!name?.trim() || !cnName?.trim()) {
    res.status(400).json({ error: '品牌英文/简称和中文名称不能为空' });
    return;
  }

  const slug =
    id
      ?.trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '') ||
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') ||
    `brand-${Date.now()}`;

  const exists = await db.get<{ id: string }>('SELECT id FROM brands WHERE id = ?', [slug]);
  const finalId = exists ? `${slug}-${Date.now().toString().slice(-4)}` : slug;
  const maxOrder = await db.get<{ m: number }>('SELECT COALESCE(MAX(sort_order), 0) as m FROM brands');

  await db.run(
    `INSERT INTO brands (id, name, cn_name, tagline, accent_color, logo_url, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      finalId,
      name.trim(),
      cnName.trim(),
      tagline?.trim() || '官方正品授权合作品牌',
      accentColor || '#140B8C',
      logoUrl?.trim() || '',
      sortOrder !== undefined ? Number(sortOrder) : Number(maxOrder?.m || 0) + 1,
    ],
  );

  await recordAudit(
    actorOf(req),
    '新增品牌',
    'brand',
    finalId,
    `新增品牌馆「${cnName.trim()} (${name.trim()})」`,
  );

  res.status(201).json({ ok: true, id: finalId });
});

router.put('/brands/:id', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const existing = await db.get<Record<string, unknown>>('SELECT * FROM brands WHERE id = ?', [id]);
  if (!existing) {
    res.status(404).json({ error: '品牌不存在' });
    return;
  }

  const b = req.body as Record<string, unknown>;
  const nextCnName = b.cnName !== undefined ? String(b.cnName) : String(existing.cn_name);
  await db.run(
    `UPDATE brands
     SET name = ?, cn_name = ?, tagline = ?, accent_color = ?, logo_url = ?, sort_order = ?, is_active = ?
     WHERE id = ?`,
    [
      b.name !== undefined ? String(b.name) : String(existing.name),
      nextCnName,
      b.tagline !== undefined ? String(b.tagline) : String(existing.tagline),
      b.accentColor !== undefined ? String(b.accentColor) : String(existing.accent_color),
      b.logoUrl !== undefined ? String(b.logoUrl) : String(existing.logo_url || ''),
      b.sortOrder !== undefined ? Number(b.sortOrder) : Number(existing.sort_order),
      b.isActive !== undefined ? (b.isActive ? 1 : 0) : Number(existing.is_active),
      id,
    ],
  );

  if (b.cnName !== undefined) {
    await db.run('UPDATE products SET brand_name = ? WHERE brand_id = ?', [nextCnName, id]);
  }

  await recordAudit(actorOf(req), '更新品牌馆', 'brand', id, `更新品牌「${nextCnName}」配置`);
  res.json({ ok: true });
});

router.delete('/brands/:id', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const prodAgg = await db.get<{ c: number }>('SELECT COUNT(*) as c FROM products WHERE brand_id = ?', [
    id,
  ]);
  if (Number(prodAgg?.c || 0) > 0) {
    res.status(400).json({
      error: `该品牌下仍有 ${Number(prodAgg?.c)} 款商品，请先停用隐藏该品牌或调整对应商品的品牌归属`,
    });
    return;
  }
  await db.run('DELETE FROM brands WHERE id = ?', [id]);
  await recordAudit(actorOf(req), '删除品牌', 'brand', id, `删除品牌 ${id}`);
  res.json({ ok: true });
});

// ==================== PRODUCTS CRUD ====================
router.get('/products', async (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim().toLowerCase();
  const rows = await db.all<Record<string, unknown>>(
    'SELECT * FROM products ORDER BY updated_at DESC, sales DESC',
  );
  let list = rows.map(mapProductRow);
  if (q) {
    list = list.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        p.subCategory.toLowerCase().includes(q),
    );
  }
  res.json({ products: list });
});

router.post('/products', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const body = req.body as {
    title: string;
    shortTitle?: string;
    brandId: string;
    brandName: string;
    categoryGroup: string;
    subCategory: string;
    ipId?: string;
    price: number;
    originalPrice?: number;
    stock?: number;
    tag?: string;
    isNew?: boolean;
    isClearance?: boolean;
    isRecommended?: boolean;
    isActive?: boolean;
    images?: string[];
    colors?: string[];
    sizes?: string[];
    highlights?: string[];
  };

  if (!body.title?.trim() || !body.price || Number(body.price) <= 0) {
    res.status(400).json({ error: '商品标题和售价为必填项' });
    return;
  }

  const id = `p-custom-${Date.now()}`;
  const price = Number(body.price);
  const originalPrice = Number(body.originalPrice || Math.round(price * 1.28));
  const memberPrice = Number((price * 0.95).toFixed(2));
  const shortTitle = (body.shortTitle || body.title).trim().slice(0, 22);
  const stock = Math.max(0, Math.floor(Number(body.stock ?? 100)));
  const ts = nowFormatted();

  await db.run(
    `INSERT INTO products (
      id, title, short_title, brand_id, brand_name, category_group, sub_category, ip_id,
      price, original_price, member_price, sales, tag,
      is_new, is_clearance, is_recommended, is_active,
      images_json, colors_json, sizes_json, highlights_json, specs_json, stock, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      body.title.trim(),
      shortTitle,
      body.brandId || 'yuelang',
      body.brandName || '跃浪自有',
      body.categoryGroup || 'racing',
      body.subCategory || '快速泳衣',
      body.ipId || null,
      price,
      originalPrice,
      memberPrice,
      body.tag || null,
      body.isNew ? 1 : 0,
      body.isClearance ? 1 : 0,
      body.isRecommended !== false ? 1 : 0,
      body.isActive !== false ? 1 : 0,
      JSON.stringify(
        body.images && body.images.length > 0 ? body.images : ['/images/prod-tech-suit-women.jpg'],
      ),
      JSON.stringify(body.colors && body.colors.length > 0 ? body.colors : ['深海蓝', '曜石黑']),
      JSON.stringify(body.sizes && body.sizes.length > 0 ? body.sizes : ['S', 'M', 'L', 'XL']),
      JSON.stringify(
        body.highlights && body.highlights.length > 0
          ? body.highlights
          : ['官方授权正品', '高弹抗氯速干', '7天无理由退换'],
      ),
      JSON.stringify([
        { label: '发货仓库', value: '成都/重庆/西安直营仓直发' },
        { label: '售后保障', value: '尺码不合免费换新' },
      ]),
      stock,
      ts,
      ts,
    ],
  );

  await recordAudit(
    actorOf(req),
    '发布新商品',
    'product',
    id,
    `上架「${shortTitle}」，售价 ¥${price.toFixed(2)}，库存 ${stock} 件`,
  );

  const created = await db.get<Record<string, unknown>>('SELECT * FROM products WHERE id = ?', [id]);
  res.status(201).json({ product: mapProductRow(created!) });
});

router.put('/products/:id', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const existing = await db.get<Record<string, unknown>>('SELECT * FROM products WHERE id = ?', [id]);
  if (!existing) {
    res.status(404).json({ error: '商品不存在' });
    return;
  }

  const b = req.body as Record<string, unknown>;
  const price = b.price !== undefined ? Number(b.price) : Number(existing.price);
  const originalPrice =
    b.originalPrice !== undefined ? Number(b.originalPrice) : Number(existing.original_price);
  const memberPrice = Number((price * 0.95).toFixed(2));
  const nextStock =
    b.stock !== undefined ? Math.max(0, Math.floor(Number(b.stock))) : Number(existing.stock);
  const nextShortTitle =
    b.shortTitle !== undefined ? String(b.shortTitle) : String(existing.short_title);
  const ts = nowFormatted();

  await db.run(
    `UPDATE products SET
      title = ?, short_title = ?, brand_id = ?, brand_name = ?,
      category_group = ?, sub_category = ?, price = ?, original_price = ?, member_price = ?,
      tag = ?, is_new = ?, is_clearance = ?, is_recommended = ?, is_active = ?,
      images_json = ?, colors_json = ?, sizes_json = ?, stock = ?, updated_at = ?
    WHERE id = ?`,
    [
      b.title !== undefined ? String(b.title) : String(existing.title),
      nextShortTitle,
      b.brandId !== undefined ? String(b.brandId) : String(existing.brand_id),
      b.brandName !== undefined ? String(b.brandName) : String(existing.brand_name),
      b.categoryGroup !== undefined ? String(b.categoryGroup) : String(existing.category_group),
      b.subCategory !== undefined ? String(b.subCategory) : String(existing.sub_category),
      price,
      originalPrice,
      memberPrice,
      b.tag !== undefined ? (b.tag ? String(b.tag) : null) : existing.tag,
      b.isNew !== undefined ? (b.isNew ? 1 : 0) : Number(existing.is_new),
      b.isClearance !== undefined ? (b.isClearance ? 1 : 0) : Number(existing.is_clearance),
      b.isRecommended !== undefined ? (b.isRecommended ? 1 : 0) : Number(existing.is_recommended),
      b.isActive !== undefined ? (b.isActive ? 1 : 0) : Number(existing.is_active),
      Array.isArray(b.images) ? JSON.stringify(b.images) : String(existing.images_json),
      Array.isArray(b.colors) ? JSON.stringify(b.colors) : String(existing.colors_json),
      Array.isArray(b.sizes) ? JSON.stringify(b.sizes) : String(existing.sizes_json),
      nextStock,
      ts,
      id,
    ],
  );

  await recordAudit(
    actorOf(req),
    '更新商品',
    'product',
    id,
    `「${nextShortTitle}」售价 ¥${price.toFixed(2)}，库存 ${nextStock} 件`,
  );

  const updated = await db.get<Record<string, unknown>>('SELECT * FROM products WHERE id = ?', [id]);
  res.json({ product: mapProductRow(updated!) });
});

router.delete('/products/:id', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const existing = await db.get<{ short_title: string }>(
    'SELECT short_title FROM products WHERE id = ?',
    [id],
  );
  await db.run('DELETE FROM products WHERE id = ?', [id]);
  await recordAudit(
    actorOf(req),
    '删除商品',
    'product',
    id,
    `删除商品「${existing?.short_title || id}」`,
  );
  res.json({ ok: true });
});

// ==================== ORDERS, FULFILLMENT, CSV EXPORT & AUTO-EXPIRY ====================
router.get('/orders', async (req, res) => {
  await maybeSweepExpiredOrders();
  const db = getDb();
  const status = String(req.query.status || 'all');
  const [rows, orderExpireMinutes] = await Promise.all([
    status !== 'all'
      ? db.all<Record<string, unknown>>(
          'SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC',
          [status],
        )
      : db.all<Record<string, unknown>>('SELECT * FROM orders ORDER BY created_at DESC'),
    getOrderExpireMinutes(),
  ]);
  res.json({
    orders: await mapOrdersWithItems(db, rows),
    orderExpireMinutes,
  });
});

router.get('/orders/export', async (req: AuthenticatedRequest, res) => {
  await sweepExpiredUnpaidOrders();
  const db = getDb();
  const status = String(req.query.status || 'all');
  const rows =
    status !== 'all'
      ? await db.all<Record<string, unknown>>(
          'SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC',
          [status],
        )
      : await db.all<Record<string, unknown>>('SELECT * FROM orders ORDER BY created_at DESC');
  const orders = await mapOrdersWithItems(db, rows);

  const header = [
    '订单号',
    '下单时间',
    '订单状态',
    '收货人',
    '联系电话',
    '收货地址',
    '商品明细',
    '商品总额(元)',
    '会员折扣(元)',
    '优惠券抵扣(元)',
    '实付金额(元)',
    '快递公司',
    '物流单号',
    '买家备注',
    '售后/关单说明',
  ];

  const lines = [
    header.map(csvCell).join(','),
    ...orders.map((o) => {
      const itemsSummary = o.items
        .map((it) => `${it.title} [${it.color}/${it.size}] x${it.quantity}`)
        .join(' ; ');
      return [
        o.id,
        o.createdAt,
        ORDER_STATUS_CN[o.status] || o.status,
        o.address.name,
        o.address.phone,
        `${o.address.region} ${o.address.detail}`,
        itemsSummary,
        o.subtotal.toFixed(2),
        o.discount.toFixed(2),
        o.couponDiscount.toFixed(2),
        o.total.toFixed(2),
        o.carrier || '',
        o.trackingNo || '',
        o.remark || '',
        o.refundReason || '',
      ]
        .map(csvCell)
        .join(',');
    }),
  ];

  await recordAudit(
    actorOf(req),
    '导出订单CSV',
    'order',
    status,
    `导出 ${orders.length} 笔订单明细（状态筛选：${ORDER_STATUS_CN[status] || '全部'}）`,
  );

  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const filename = `yuelang-orders-${status}-${new Date().toISOString().slice(0, 10)}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csvContent);
});

router.post('/orders/sweep-expired', async (req: AuthenticatedRequest, res) => {
  const { forceAllUnpaid } = (req.body || {}) as { forceAllUnpaid?: boolean };
  const result = await sweepExpiredUnpaidOrders({
    forceAllUnpaid: Boolean(forceAllUnpaid),
    triggeredBy: actorOf(req),
  });
  res.json(result);
});

router.post('/orders/:id/ship', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const { carrier = '顺丰速运', trackingNo } = req.body as {
    carrier?: string;
    trackingNo?: string;
  };
  if (!trackingNo?.trim()) {
    res.status(400).json({ error: '请输入快递单号' });
    return;
  }
  const existing = await db.get<Record<string, unknown>>('SELECT * FROM orders WHERE id = ?', [id]);
  if (!existing) {
    res.status(404).json({ error: '订单不存在' });
    return;
  }
  const ts = nowFormatted();
  await db.transaction(async (tx) => {
    await tx.run(
      "UPDATE orders SET status = 'to_receive', carrier = ?, tracking_no = ?, updated_at = ? WHERE id = ?",
      [carrier, trackingNo.trim(), ts, id],
    );
    await tx.run(
      `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
       VALUES (?, 'packed', '仓库质检打包完成', '成都直营中心仓', '商品已完成防潮质检与封装，等待快递交接', ?)`,
      [id, ts],
    );
    await tx.run(
      `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
       VALUES (?, 'shipped', '商家已发货 · 快递已揽件', '成都市双流航空转运中心', ?, ?)`,
      [id, `${carrier}已揽收包裹，运单号 ${trackingNo.trim()}`, ts],
    );
  });

  await recordAudit(
    actorOf(req),
    '订单发货',
    'order',
    id,
    `快递：${carrier}，单号：${trackingNo.trim()}`,
  );

  const updated = await db.get<Record<string, unknown>>('SELECT * FROM orders WHERE id = ?', [id]);
  const [mapped] = await mapOrdersWithItems(db, [updated!]);
  res.json({ order: mapped });
});

// POST /api/admin/orders/:id/logistics — Push a new shipment transit milestone
router.post('/orders/:id/logistics', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const { statusCode, title, location, description } = req.body as {
    statusCode?: string;
    title?: string;
    location?: string;
    description?: string;
  };
  if (!statusCode || !title?.trim()) {
    res.status(400).json({ error: '请选择流转状态并填写节点标题' });
    return;
  }
  const existing = await db.get<Record<string, unknown>>('SELECT * FROM orders WHERE id = ?', [id]);
  if (!existing) {
    res.status(404).json({ error: '订单不存在' });
    return;
  }

  const ts = nowFormatted();
  await db.transaction(async (tx) => {
    await tx.run(
      `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, statusCode, title.trim(), location?.trim() || '', description?.trim() || title.trim(), ts],
    );
    if (statusCode === 'signed' && String(existing.status) === 'to_receive') {
      await tx.run("UPDATE orders SET status = 'completed', updated_at = ? WHERE id = ?", [ts, id]);
    }
  });

  await recordAudit(
    actorOf(req),
    '更新物流流转',
    'order',
    id,
    `[${title.trim()}] ${location?.trim() || ''} ${description?.trim() || ''}`,
  );

  const updated = await db.get<Record<string, unknown>>('SELECT * FROM orders WHERE id = ?', [id]);
  const [mapped] = await mapOrdersWithItems(db, [updated!]);
  res.json({ order: mapped });
});

// ==================== AFTER-SALES TICKET WORKFLOW ====================
router.get('/after-sales', async (req, res) => {
  const db = getDb();
  const status = String(req.query.status || 'all');
  const rows =
    status !== 'all'
      ? await db.all<Record<string, unknown>>(
          'SELECT * FROM after_sales WHERE status = ? ORDER BY updated_at DESC',
          [status],
        )
      : await db.all<Record<string, unknown>>(
          'SELECT * FROM after_sales ORDER BY updated_at DESC',
        );

  if (rows.length === 0) {
    res.json({ tickets: [] });
    return;
  }

  const orderIds = Array.from(new Set(rows.map((r) => String(r.order_id))));
  const ph = orderIds.map(() => '?').join(', ');
  const orderRows = await db.all<Record<string, unknown>>(
    `SELECT * FROM orders WHERE id IN (${ph})`,
    orderIds,
  );
  const hydratedOrders = await mapOrdersWithItems(db, orderRows);
  const orderMap = new Map(hydratedOrders.map((o) => [o.id, o]));

  const tickets = rows.map((r) => {
    const oid = String(r.order_id);
    const ord = orderMap.get(oid);
    return {
      id: String(r.id),
      orderId: oid,
      memberId: String(r.member_id),
      type: String(r.type),
      reason: String(r.reason),
      description: String(r.description || ''),
      refundAmount: Number(r.refund_amount),
      status: String(r.status),
      returnCarrier: String(r.return_carrier || ''),
      returnTrackingNo: String(r.return_tracking_no || ''),
      merchantReply: String(r.merchant_reply || ''),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
      order: ord ?? null,
    };
  });

  res.json({ tickets });
});

router.post('/after-sales/:id/review', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const { action, merchantReply } = req.body as {
    action: 'approve_direct_refund' | 'approve_return' | 'confirm_return_received' | 'reject';
    merchantReply?: string;
  };
  const ticket = await db.get<Record<string, unknown>>('SELECT * FROM after_sales WHERE id = ?', [
    id,
  ]);
  if (!ticket) {
    res.status(404).json({ error: '售后工单不存在' });
    return;
  }
  const currentStatus = String(ticket.status);
  if (action === 'approve_return') {
    if (currentStatus !== 'pending' || String(ticket.type) === 'refund_only') {
      res.status(400).json({ error: '当前工单状态不支持「同意寄回」操作' });
      return;
    }
  } else if (action === 'approve_direct_refund') {
    if (currentStatus !== 'pending') {
      res.status(400).json({ error: '该售后工单已处理，请勿重复退款' });
      return;
    }
  } else if (action === 'confirm_return_received') {
    if (currentStatus !== 'buyer_returned') {
      res.status(400).json({ error: '仅买家已寄回的工单可执行「确认收货退款」' });
      return;
    }
  } else if (action === 'reject') {
    if (!['pending', 'approved_wait_return', 'buyer_returned'].includes(currentStatus)) {
      res.status(400).json({ error: '该售后工单已终结，无法驳回' });
      return;
    }
  } else {
    res.status(400).json({ error: '无效的售后审批动作' });
    return;
  }

  const orderId = String(ticket.order_id);
  const order = await db.get<Record<string, unknown>>('SELECT * FROM orders WHERE id = ?', [
    orderId,
  ]);
  const ts = nowFormatted();
  const reply =
    merchantReply?.trim() ||
    (action === 'approve_return'
      ? '已同意退换货，请寄回至：四川省成都市成华区猛追湾街22号 跃浪体育售后仓（林收 028-84319088）'
      : action === 'reject'
        ? '经核实暂不符合退换条件，如有疑问请联系在线客服'
        : String(ticket.type) === 'exchange'
          ? '已收到退回商品并安排换货补发，本次售后已办结'
          : '售后已办结，款项已原路退回并自动回滚库存');

  const signedNode =
    action === 'reject'
      ? await db.get<{ id: number }>(
          "SELECT id FROM order_logistics WHERE order_id = ? AND status_code = 'signed' LIMIT 1",
          [orderId],
        )
      : null;

  await db.transaction(async (tx) => {
    if (action === 'approve_return') {
      await tx.run(
        "UPDATE after_sales SET status = 'approved_wait_return', merchant_reply = ?, updated_at = ? WHERE id = ?",
        [reply, ts, id],
      );
    } else if (action === 'approve_direct_refund' || action === 'confirm_return_received') {
      const isExchange = String(ticket.type) === 'exchange';
      if (!isExchange) {
        const items = await tx.all<{ product_id: string; quantity: number }>(
          'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
          [orderId],
        );
        for (const it of items) {
          await tx.run('UPDATE products SET stock = stock + ? WHERE id = ?', [
            Number(it.quantity),
            it.product_id,
          ]);
        }
      }
      await tx.run(
        "UPDATE after_sales SET status = 'completed', merchant_reply = ?, updated_at = ? WHERE id = ?",
        [reply, ts, id],
      );
      // Refunded orders move to 'cancelled' so Dashboard GMV never double-counts refunded revenue; exchanges settle as 'completed'
      const nextOrderStatus = isExchange ? 'completed' : 'cancelled';
      await tx.run(
        'UPDATE orders SET status = ?, refund_reason = ?, updated_at = ? WHERE id = ?',
        [
          nextOrderStatus,
          `${isExchange ? '[换货已办结]' : '[已原路退款并回滚库存]'} ${reply}`,
          ts,
          orderId,
        ],
      );
    } else {
      const restoreStatus = signedNode ? 'completed' : order?.tracking_no ? 'to_receive' : 'to_ship';
      await tx.run(
        "UPDATE after_sales SET status = 'rejected', merchant_reply = ?, updated_at = ? WHERE id = ?",
        [reply, ts, id],
      );
      await tx.run(
        'UPDATE orders SET status = ?, refund_reason = ?, updated_at = ? WHERE id = ?',
        [restoreStatus, `[售后已驳回] ${reply}`, ts, orderId],
      );
    }
  });

  await recordAudit(
    actorOf(req),
    `售后审核(${action})`,
    'order',
    orderId,
    `工单 ${id}：${reply}`,
  );
  res.json({ ok: true });
});

router.post('/orders/:id/refund-decision', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const { decision } = req.body as { decision: 'approve' | 'reject' };
  const existing = await db.get<Record<string, unknown>>('SELECT * FROM orders WHERE id = ?', [id]);
  if (!existing) {
    res.status(404).json({ error: '订单不存在' });
    return;
  }

  if (String(existing.status) !== 'refund') {
    res.status(400).json({ error: '该订单当前不处于售后退款状态，请勿重复审批' });
    return;
  }

  const ts = nowFormatted();
  const prevReason = String(existing.refund_reason || '');
  const signedNode =
    decision === 'reject'
      ? await db.get<{ id: number }>(
          "SELECT id FROM order_logistics WHERE order_id = ? AND status_code = 'signed' LIMIT 1",
          [id],
        )
      : null;

  await db.transaction(async (tx) => {
    if (decision === 'approve') {
      const items = await tx.all<{ product_id: string; quantity: number }>(
        'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
        [id],
      );
      for (const it of items) {
        await tx.run('UPDATE products SET stock = stock + ? WHERE id = ?', [
          Number(it.quantity),
          it.product_id,
        ]);
      }
      await tx.run(
        "UPDATE orders SET status = 'cancelled', refund_reason = ?, updated_at = ? WHERE id = ?",
        [`[已退款原路退回] ${prevReason}`, ts, id],
      );
    } else {
      const nextStatus = signedNode ? 'completed' : existing.tracking_no ? 'to_receive' : 'to_ship';
      await tx.run(
        'UPDATE orders SET status = ?, refund_reason = ?, updated_at = ? WHERE id = ?',
        [nextStatus, `[商家已驳回售后] ${prevReason}`, ts, id],
      );
    }
  });

  await recordAudit(
    actorOf(req),
    decision === 'approve' ? '同意退款并回滚库存' : '驳回售后申请',
    'order',
    id,
    `订单 ${id} 售后处理结果：${decision === 'approve' ? '已同意退款' : '已驳回'}`,
  );

  const updated = await db.get<Record<string, unknown>>('SELECT * FROM orders WHERE id = ?', [id]);
  const [mapped] = await mapOrdersWithItems(db, [updated!]);
  res.json({ order: mapped });
});

// ==================== HOMEPAGE BANNERS ====================
router.get('/banners', async (_req, res) => {
  const db = getDb();
  const rows = await db.all<Record<string, unknown>>(
    'SELECT * FROM banners ORDER BY sort_order ASC',
  );
  res.json({ banners: rows.map(mapBannerRow) });
});

router.post('/banners', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const { brandBadge, headline, subheadline, ctaLabel, image, filter } = req.body as {
    brandBadge: string;
    headline: string;
    subheadline: string;
    ctaLabel?: string;
    image: string;
    filter?: Record<string, unknown>;
  };
  if (!headline?.trim()) {
    res.status(400).json({ error: '主标题不能为空' });
    return;
  }
  const id = `banner-${Date.now()}`;
  const maxOrder = await db.get<{ m: number }>('SELECT COALESCE(MAX(sort_order), 0) as m FROM banners');
  await db.run(
    `INSERT INTO banners (id, brand_badge, headline, subheadline, cta_label, image, filter_json, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      id,
      brandBadge || '跃浪体育 · 限时活动',
      headline.trim(),
      subheadline || '全场专业装备精选推荐',
      ctaLabel || '立即选购',
      image || '/images/hero-parka.jpg',
      JSON.stringify(filter || { title: headline.trim(), onlyNew: true }),
      Number(maxOrder?.m || 0) + 1,
    ],
  );
  await recordAudit(actorOf(req), '新增轮播海报', 'banner', id, `主标题「${headline.trim()}」`);
  const created = await db.get<Record<string, unknown>>('SELECT * FROM banners WHERE id = ?', [id]);
  res.status(201).json({ banner: mapBannerRow(created!) });
});

router.put('/banners/:id', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const existing = await db.get<Record<string, unknown>>('SELECT * FROM banners WHERE id = ?', [id]);
  if (!existing) {
    res.status(404).json({ error: '轮播图不存在' });
    return;
  }
  const b = req.body as Record<string, unknown>;
  const nextHeadline = b.headline !== undefined ? String(b.headline) : String(existing.headline);
  await db.run(
    `UPDATE banners SET brand_badge = ?, headline = ?, subheadline = ?, cta_label = ?, image = ?, is_active = ? WHERE id = ?`,
    [
      b.brandBadge !== undefined ? String(b.brandBadge) : String(existing.brand_badge),
      nextHeadline,
      b.subheadline !== undefined ? String(b.subheadline) : String(existing.subheadline),
      b.ctaLabel !== undefined ? String(b.ctaLabel) : String(existing.cta_label),
      b.image !== undefined ? String(b.image) : String(existing.image),
      b.isActive !== undefined ? (b.isActive ? 1 : 0) : Number(existing.is_active),
      id,
    ],
  );
  await recordAudit(actorOf(req), '更新轮播海报', 'banner', id, `更新海报「${nextHeadline}」`);
  const updated = await db.get<Record<string, unknown>>('SELECT * FROM banners WHERE id = ?', [id]);
  res.json({ banner: mapBannerRow(updated!) });
});

router.delete('/banners/:id', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  await db.run('DELETE FROM banners WHERE id = ?', [id]);
  await recordAudit(actorOf(req), '删除轮播海报', 'banner', id, `删除海报 ${id}`);
  res.json({ ok: true });
});

// ==================== COUPONS ====================
router.get('/coupons', async (_req, res) => {
  const db = getDb();
  const rows = await db.all<Record<string, unknown>>(
    'SELECT * FROM coupons ORDER BY created_at DESC',
  );
  res.json({
    coupons: rows.map((c) => ({
      id: String(c.id),
      title: String(c.title),
      subtitle: String(c.subtitle),
      amount: Number(c.amount),
      minSpend: Number(c.min_spend),
      expiresAt: String(c.expires_at),
      totalQuota: Number(c.total_quota),
      claimedCount: Number(c.claimed_count),
      isActive: Boolean(Number(c.is_active)),
      createdAt: String(c.created_at),
    })),
  });
});

router.post('/coupons', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const { title, subtitle, amount, minSpend, expiresAt, issueToAll } = req.body as {
    title: string;
    subtitle?: string;
    amount: number;
    minSpend: number;
    expiresAt?: string;
    issueToAll?: boolean;
  };
  if (!title?.trim() || !amount || Number(amount) <= 0) {
    res.status(400).json({ error: '请填写券名称和优惠金额' });
    return;
  }
  const id = `cpn-${Date.now()}`;
  const ts = nowFormatted();
  const exp = expiresAt || '2027-06-30';

  await db.transaction(async (tx) => {
    await tx.run(
      `INSERT INTO coupons (id, title, subtitle, amount, min_spend, expires_at, total_quota, claimed_count, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 500, 0, 1, ?)`,
      [
        id,
        title.trim(),
        subtitle?.trim() || '商家定向发放专享券',
        Number(amount),
        Number(minSpend || 0),
        exp,
        ts,
      ],
    );

    if (issueToAll) {
      const members = await tx.all<{ id: string }>('SELECT id FROM members');
      for (const m of members) {
        await tx.run(
          `INSERT INTO member_coupons (id, member_id, coupon_id, title, subtitle, amount, min_spend, expires_at, used, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
          [
            `mc-${id}-${m.id}`,
            m.id,
            id,
            title.trim(),
            subtitle?.trim() || '商家定向发放专享券',
            Number(amount),
            Number(minSpend || 0),
            exp,
            ts,
          ],
        );
      }
      await tx.run('UPDATE coupons SET claimed_count = ? WHERE id = ?', [members.length, id]);
    }
  });

  await recordAudit(
    actorOf(req),
    '创建优惠券',
    'marketing',
    id,
    `创建「${title.trim()}」(满${minSpend}减¥${amount})${issueToAll ? '并群发全员' : ''}`,
  );
  res.status(201).json({ ok: true, id });
});

router.post('/coupons/:id/issue-all', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const c = await db.get<Record<string, unknown>>('SELECT * FROM coupons WHERE id = ?', [id]);
  if (!c) {
    res.status(404).json({ error: '优惠券不存在' });
    return;
  }
  const members = await db.all<{ id: string }>('SELECT id FROM members');
  const ts = nowFormatted();
  await db.transaction(async (tx) => {
    for (const m of members) {
      await tx.run(
        `INSERT INTO member_coupons (id, member_id, coupon_id, title, subtitle, amount, min_spend, expires_at, used, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        [
          `mc-${Date.now()}-${m.id}`,
          m.id,
          id,
          String(c.title),
          String(c.subtitle),
          Number(c.amount),
          Number(c.min_spend),
          String(c.expires_at),
          ts,
        ],
      );
    }
    await tx.run('UPDATE coupons SET claimed_count = claimed_count + ? WHERE id = ?', [
      members.length,
      id,
    ]);
  });
  await recordAudit(
    actorOf(req),
    '群发优惠券',
    'marketing',
    id,
    `向全部 ${members.length} 位会员发放「${String(c.title)}」`,
  );
  res.json({ ok: true, issuedCount: members.length });
});

// ==================== POINTS MALL ITEMS CRUD ====================
router.get('/points-items', async (_req, res) => {
  const db = getDb();
  const rows = await db.all<Record<string, unknown>>(
    'SELECT * FROM points_items ORDER BY sort_order ASC, created_at DESC',
  );
  res.json({ items: rows.map(mapPointsItemRow) });
});

router.post('/points-items', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const {
    title,
    itemType = 'gift',
    points,
    stock = 50,
    image = '/images/prod-goggles.jpg',
    tag = '热兑',
    couponAmount = 0,
    couponMinSpend = 0,
  } = req.body as {
    title?: string;
    itemType?: 'gift' | 'coupon';
    points?: number;
    stock?: number;
    image?: string;
    tag?: string;
    couponAmount?: number;
    couponMinSpend?: number;
  };
  if (!title?.trim() || !points || Number(points) <= 0) {
    res.status(400).json({ error: '请填写兑换商品名称与所需积分' });
    return;
  }
  const type = itemType === 'coupon' ? 'coupon' : 'gift';
  if (type === 'coupon' && (!couponAmount || Number(couponAmount) <= 0)) {
    res.status(400).json({ error: '卡券类兑换品必须填写大于 0 的面额' });
    return;
  }
  const id = `pm-${Date.now()}`;
  const ts = nowFormatted();
  const maxSort = await db.get<{ m: number }>('SELECT MAX(sort_order) as m FROM points_items');
  await db.run(
    `INSERT INTO points_items (
      id, title, item_type, points, stock, redeemed_count, image, tag,
      coupon_amount, coupon_min_spend, sort_order, is_active, created_at
    ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, 1, ?)`,
    [
      id,
      title.trim(),
      type,
      Math.max(1, Math.floor(Number(points))),
      Math.max(0, Math.floor(Number(stock ?? 50))),
      image.trim() || '/images/prod-goggles.jpg',
      tag.trim() || '热兑',
      type === 'coupon' ? Number(couponAmount) : 0,
      type === 'coupon' ? Math.max(0, Number(couponMinSpend || 0)) : 0,
      Number(maxSort?.m || 0) + 1,
      ts,
    ],
  );
  await recordAudit(
    actorOf(req),
    '新增积分商品',
    'marketing',
    id,
    `上架积分${type === 'coupon' ? '卡券' : '礼品'}「${title.trim()}」(${points}分/库存${stock})`,
  );
  res.status(201).json({ ok: true, id });
});

router.put('/points-items/:id', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const existing = await db.get<Record<string, unknown>>(
    'SELECT * FROM points_items WHERE id = ?',
    [id],
  );
  if (!existing) {
    res.status(404).json({ error: '积分商品不存在' });
    return;
  }
  const b = req.body as Record<string, unknown>;
  const nextType =
    b.itemType !== undefined
      ? String(b.itemType) === 'coupon'
        ? 'coupon'
        : 'gift'
      : String(existing.item_type);
  const nextTitle = b.title !== undefined ? String(b.title).trim() : String(existing.title);
  const nextPoints =
    b.points !== undefined ? Math.max(1, Math.floor(Number(b.points))) : Number(existing.points);
  const nextStock =
    b.stock !== undefined ? Math.max(0, Math.floor(Number(b.stock))) : Number(existing.stock);

  await db.run(
    `UPDATE points_items
     SET title = ?, item_type = ?, points = ?, stock = ?, image = ?, tag = ?,
         coupon_amount = ?, coupon_min_spend = ?, is_active = ?
     WHERE id = ?`,
    [
      nextTitle,
      nextType,
      nextPoints,
      nextStock,
      b.image !== undefined ? String(b.image) : String(existing.image),
      b.tag !== undefined ? String(b.tag) : String(existing.tag),
      nextType === 'coupon'
        ? Number(b.couponAmount !== undefined ? b.couponAmount : existing.coupon_amount)
        : 0,
      nextType === 'coupon'
        ? Number(b.couponMinSpend !== undefined ? b.couponMinSpend : existing.coupon_min_spend)
        : 0,
      b.isActive !== undefined ? (b.isActive ? 1 : 0) : Number(existing.is_active),
      id,
    ],
  );
  await recordAudit(
    actorOf(req),
    '更新积分商品',
    'marketing',
    id,
    `更新「${nextTitle}」(${nextPoints}分/库存${nextStock})`,
  );
  res.json({ ok: true });
});

router.delete('/points-items/:id', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  await db.run('DELETE FROM points_items WHERE id = ?', [id]);
  await recordAudit(actorOf(req), '删除积分商品', 'marketing', id, `删除积分商品 ${id}`);
  res.json({ ok: true });
});

// ==================== MEMBERS & POINTS (Single-query aggregation, zero N+1) ====================
router.get('/members', async (_req, res) => {
  const db = getDb();
  const [rows, orderAggRows] = await Promise.all([
    db.all<Record<string, unknown>>('SELECT * FROM members ORDER BY is_activated DESC, points DESC'),
    db.all<{ member_id: string; c: number; spent: number }>(
      'SELECT member_id, COUNT(*) as c, COALESCE(SUM(total), 0) as spent FROM orders GROUP BY member_id',
    ),
  ]);
  const aggMap = new Map<string, { c: number; spent: number }>();
  orderAggRows.forEach((a) =>
    aggMap.set(String(a.member_id), { c: Number(a.c || 0), spent: Number(a.spent || 0) }),
  );
  const members = rows.map((r) => {
    const mapped = mapMemberRow(r);
    const agg = aggMap.get(mapped.id);
    return {
      ...mapped,
      orderCount: agg?.c ?? 0,
      totalSpent: Number((agg?.spent ?? 0).toFixed(2)),
    };
  });
  res.json({ members });
});

router.post('/members/:id/points', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const { delta, reason } = req.body as { delta: number; reason?: string };
  const amount = Math.trunc(Number(delta) || 0);
  if (amount === 0) {
    res.status(400).json({ error: '调整积分不能为 0' });
    return;
  }
  const existing = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [id]);
  if (!existing) {
    res.status(404).json({ error: '会员不存在' });
    return;
  }
  const nextPoints = Math.max(0, Number(existing.points) + amount);
  const note = reason?.trim() || '商家后台手动调整积分';

  await db.transaction(async (tx) => {
    await tx.run('UPDATE members SET points = ? WHERE id = ?', [nextPoints, id]);
    await tx.run(
      'INSERT INTO points_logs (member_id, delta, reason, created_at) VALUES (?, ?, ?, ?)',
      [id, amount, note, nowFormatted()],
    );
  });

  await recordAudit(
    actorOf(req),
    '调整会员积分',
    'member',
    id,
    `为「${String(existing.nickname)}」${amount > 0 ? '+' : ''}${amount} 积分（${note}）`,
  );
  const updated = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [id]);
  res.json({ member: mapMemberRow(updated!) });
});

// ==================== B2B GROUP BUY LEADS & DISTRIBUTORS ====================
router.get('/leads', async (_req, res) => {
  const db = getDb();
  const rows = await db.all<Record<string, unknown>>(
    'SELECT * FROM group_buy_leads ORDER BY created_at DESC',
  );
  res.json({
    leads: rows.map((r) => ({
      id: String(r.id),
      orgName: String(r.org_name),
      contact: String(r.contact),
      quantityRange: String(r.quantity_range),
      status: String(r.status),
      adminNote: String(r.admin_note || ''),
      createdAt: String(r.created_at),
    })),
  });
});

router.patch('/leads/:id', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const { status, adminNote } = req.body as { status?: string; adminNote?: string };
  await db.run(
    'UPDATE group_buy_leads SET status = COALESCE(?, status), admin_note = COALESCE(?, admin_note) WHERE id = ?',
    [status ?? null, adminNote ?? null, id],
  );
  await recordAudit(
    actorOf(req),
    '跟进团购线索',
    'crm',
    id,
    `更新状态为 ${status || '不变'}${adminNote ? `，备注：${adminNote}` : ''}`,
  );
  res.json({ ok: true });
});

router.get('/distributors', async (_req, res) => {
  const db = getDb();
  const rows = await db.all<Record<string, unknown>>(
    'SELECT * FROM distributor_applications ORDER BY created_at DESC',
  );
  res.json({
    applications: rows.map((r) => ({
      id: String(r.id),
      memberId: String(r.member_id),
      name: String(r.name),
      phone: String(r.phone),
      team: String(r.team || ''),
      status: String(r.status),
      commissionRate: Number(r.commission_rate),
      createdAt: String(r.created_at),
    })),
  });
});

router.patch('/distributors/:id', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const { status } = req.body as { status: 'approved' | 'rejected' };
  const appRow = await db.get<Record<string, unknown>>(
    'SELECT * FROM distributor_applications WHERE id = ?',
    [id],
  );
  if (!appRow) {
    res.status(404).json({ error: '申请记录不存在' });
    return;
  }

  await db.transaction(async (tx) => {
    await tx.run('UPDATE distributor_applications SET status = ? WHERE id = ?', [status, id]);
    if (status === 'approved') {
      await tx.run('UPDATE members SET is_distributor = 1 WHERE id = ?', [String(appRow.member_id)]);
    }
  });
  await recordAudit(
    actorOf(req),
    status === 'approved' ? '通过分销申请' : '驳回分销申请',
    'crm',
    id,
    `申请人：${String(appRow.name)} (${String(appRow.phone)})`,
  );
  res.json({ ok: true });
});

// ==================== SYSTEM SETTINGS, PASSWORD & AUDIT LOGS ====================
router.get('/settings', async (_req, res) => {
  const db = getDb();
  const [orderExpireMinutes, storeNameRaw, unpaidRow] = await Promise.all([
    getOrderExpireMinutes(),
    getSystemSetting(db, 'store_name'),
    db.get<{ c: number }>("SELECT COUNT(*) as c FROM orders WHERE status = 'unpaid'"),
  ]);
  const storeName = storeNameRaw || '跃浪体育';
  res.json({
    orderExpireMinutes,
    storeName,
    unpaidOrderCount: Number(unpaidRow?.c || 0),
    dbDialect: db.dialect,
    dbPath: db.targetLabel,
    uploadsDir: UPLOADS_DIR,
  });
});

router.put('/settings', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const { orderExpireMinutes, storeName } = req.body as {
    orderExpireMinutes?: number;
    storeName?: string;
  };
  if (orderExpireMinutes !== undefined) {
    const mins = Math.max(1, Math.min(1440, Math.floor(Number(orderExpireMinutes) || 30)));
    await upsertSystemSetting(db, 'order_expire_minutes', String(mins));
    await recordAudit(
      actorOf(req),
      '修改系统配置',
      'system',
      'order_expire_minutes',
      `未支付自动关单超时时间调整为 ${mins} 分钟`,
    );
  }
  if (storeName?.trim()) {
    await upsertSystemSetting(db, 'store_name', storeName.trim());
  }
  res.json({ ok: true, orderExpireMinutes: await getOrderExpireMinutes() });
});

router.post('/password', async (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const { currentPassword, newPassword } = req.body as {
    currentPassword?: string;
    newPassword?: string;
  };
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    res.status(400).json({ error: '请输入当前密码，且新密码不少于 6 位' });
    return;
  }

  const username = req.admin?.username || 'admin';
  const admin = await db.get<Record<string, unknown>>('SELECT * FROM admins WHERE username = ?', [
    username,
  ]);
  if (!admin || !bcrypt.compareSync(currentPassword, String(admin.password_hash))) {
    res.status(400).json({ error: '当前密码验证失败，请重新输入' });
    return;
  }

  const nextHash = bcrypt.hashSync(newPassword, 10);
  await db.run('UPDATE admins SET password_hash = ? WHERE username = ?', [nextHash, username]);
  await recordAudit(actorOf(req), '修改管理员密码', 'system', username, '管理员成功修改登录密码');
  res.json({ ok: true, message: '密码修改成功，下次登录请使用新密码' });
});

router.get('/audit-logs', async (req, res) => {
  const db = getDb();
  const targetType = String(req.query.targetType || 'all');
  const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 100));
  const rows =
    targetType !== 'all'
      ? await db.all<Record<string, unknown>>(
          'SELECT * FROM audit_logs WHERE target_type = ? ORDER BY id DESC LIMIT ?',
          [targetType, limit],
        )
      : await db.all<Record<string, unknown>>(
          'SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?',
          [limit],
        );

  res.json({
    logs: rows.map((r) => ({
      id: Number(r.id),
      actorUsername: String(r.actor_username),
      actorName: String(r.actor_name),
      action: String(r.action),
      targetType: String(r.target_type),
      targetId: String(r.target_id || ''),
      detail: String(r.detail || ''),
      createdAt: String(r.created_at),
    })),
  });
});

// POST /api/admin/db/reset
router.post('/db/reset', async (req: AuthenticatedRequest, res) => {
  await resetDatabase();
  await recordAudit(actorOf(req), '重置演示数据库', 'system', 'database', '将业务数据重置为初始演示数据');
  res.json({ ok: true, message: '数据库已重置为初始演示数据' });
});

export default router;
