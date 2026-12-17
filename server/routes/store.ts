import bcrypt from 'bcryptjs';
import { Router } from 'express';
import {
  type CustomerRequest,
  optionalCustomer,
  requireCustomer,
  signCustomerToken,
} from '../auth.js';
import {
  getDb,
  mapBannerRow,
  mapMemberRow,
  mapOrdersWithItems,
  mapPointsItemRow,
  mapProductRow,
  nowFormatted,
  todayKey,
} from '../db/database.js';
import {
  computeExpiryTimestamp,
  getOrderExpireMinutes,
  maybeSweepExpiredOrders,
} from '../jobs/orderExpiry.js';

const router = Router();
const DEFAULT_MEMBER_ID = 'member-default';

// ==================== CUSTOMER AUTH (REGISTER / LOGIN / DEMO) ====================
router.post('/auth/register', async (req, res) => {
  const db = getDb();
  const { phone, password, nickname } = req.body as {
    phone?: string;
    password?: string;
    nickname?: string;
  };
  const cleanPhone = String(phone || '').replace(/\s+/g, '');
  if (!/^1\d{10}$/.test(cleanPhone)) {
    res.status(400).json({ error: '请输入正确的 11 位手机号码' });
    return;
  }
  if (!password || password.length < 6) {
    res.status(400).json({ error: '登录密码不能少于 6 位' });
    return;
  }

  const existing = await db.get<{ id: string }>('SELECT id FROM members WHERE phone = ?', [
    cleanPhone,
  ]);
  if (existing) {
    res.status(400).json({ error: '该手机号已注册，请直接登录' });
    return;
  }

  const id = `mem-${Date.now()}`;
  const ts = nowFormatted();
  const displayNick = nickname?.trim() || `泳友${cleanPhone.slice(-4)}`;
  const hash = bcrypt.hashSync(password, 8);

  await db.transaction(async (tx) => {
    await tx.run(
      `INSERT INTO members (
        id, openid, nickname, phone, password_hash, is_activated, level_name, discount_rate,
        points, checked_in_date, check_in_streak, is_distributor, created_at
      ) VALUES (?, ?, ?, ?, ?, 0, '普通会员', 1.0, 50, '', 0, 0, ?)`,
      [id, `web_${cleanPhone}`, displayNick, cleanPhone, hash, ts],
    );
    await tx.run(
      'INSERT INTO points_logs (member_id, delta, reason, created_at) VALUES (?, ?, ?, ?)',
      [id, 50, '新用户注册迎新积分', ts],
    );
    await tx.run(
      `INSERT INTO member_coupons (id, member_id, coupon_id, title, subtitle, amount, min_spend, expires_at, used, created_at)
       VALUES (?, ?, 'cpn-welcome-20', '新人全场通用满减券', '注册即赠 · 含新品可用', 20, 199, '2027-06-30', 0, ?)`,
      [`mc-reg-${id}`, id, ts],
    );
  });

  const created = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [id]);
  const member = mapMemberRow(created!);
  const token = signCustomerToken({
    memberId: member.id,
    phone: member.phone,
    nickname: member.nickname,
  });
  res.status(201).json({ token, member });
});

router.post('/auth/login', async (req, res) => {
  const db = getDb();
  const { phone, password } = req.body as { phone?: string; password?: string };
  const cleanPhone = String(phone || '').replace(/\s+/g, '');
  if (!cleanPhone || !password) {
    res.status(400).json({ error: '请输入手机号和密码' });
    return;
  }

  const row = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE phone = ?', [
    cleanPhone,
  ]);
  if (!row || !row.password_hash || !bcrypt.compareSync(password, String(row.password_hash))) {
    res.status(401).json({ error: '手机号或密码错误（演示账号：13800136029 / 123456）' });
    return;
  }

  const member = mapMemberRow(row);
  const token = signCustomerToken({
    memberId: member.id,
    phone: member.phone,
    nickname: member.nickname,
  });
  res.json({ token, member });
});

router.post('/auth/demo', async (_req, res) => {
  const db = getDb();
  const row = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [
    DEFAULT_MEMBER_ID,
  ]);
  if (!row) {
    res.status(404).json({ error: '演示会员未初始化' });
    return;
  }
  const member = mapMemberRow(row);
  const token = signCustomerToken({
    memberId: member.id,
    phone: member.phone,
    nickname: member.nickname,
  });
  res.json({ token, member });
});

// ==================== PUBLIC + OPTIONAL-AUTH BOOTSTRAP ====================
router.get('/bootstrap', optionalCustomer, async (req: CustomerRequest, res) => {
  await maybeSweepExpiredOrders();
  const db = getDb();
  const memberId = req.customer?.memberId ?? null;

  const [brandRows, bannerRows, productRows, pointsItemRows, memberRow] = await Promise.all([
    db.all<Record<string, unknown>>(
      'SELECT * FROM brands WHERE is_active = 1 ORDER BY sort_order ASC',
    ),
    db.all<Record<string, unknown>>(
      'SELECT * FROM banners WHERE is_active = 1 ORDER BY sort_order ASC',
    ),
    db.all<Record<string, unknown>>(
      'SELECT * FROM products WHERE is_active = 1 ORDER BY sales DESC, created_at DESC',
    ),
    db.all<Record<string, unknown>>(
      'SELECT * FROM points_items WHERE is_active = 1 ORDER BY sort_order ASC, created_at DESC',
    ),
    memberId
      ? db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [memberId])
      : Promise.resolve(undefined),
  ]);

  let member = null;
  let coupons: {
    id: string;
    title: string;
    subtitle: string;
    amount: number;
    minSpend: number;
    expiresAt: string;
    used: boolean;
  }[] = [];
  let orders: Awaited<ReturnType<typeof mapOrdersWithItems>> = [];
  let favorites: string[] = [];
  let pointsLogs: { id: number; delta: number; reason: string; createdAt: string }[] = [];

  if (memberRow) {
    member = mapMemberRow(memberRow);
    const [couponRows, orderRows, favRows, logRows] = await Promise.all([
      db.all<Record<string, unknown>>(
        'SELECT * FROM member_coupons WHERE member_id = ? ORDER BY used ASC, created_at DESC',
        [member.id],
      ),
      db.all<Record<string, unknown>>(
        'SELECT * FROM orders WHERE member_id = ? ORDER BY created_at DESC',
        [member.id],
      ),
      db.all<{ product_id: string }>(
        'SELECT product_id FROM member_favorites WHERE member_id = ? ORDER BY created_at DESC',
        [member.id],
      ),
      db.all<Record<string, unknown>>(
        'SELECT id, delta, reason, created_at FROM points_logs WHERE member_id = ? ORDER BY id DESC LIMIT 50',
        [member.id],
      ),
    ]);
    orders = await mapOrdersWithItems(db, orderRows);
    favorites = favRows.map((f) => String(f.product_id));
    pointsLogs = logRows.map((l) => ({
      id: Number(l.id),
      delta: Number(l.delta),
      reason: String(l.reason),
      createdAt: String(l.created_at),
    }));
    coupons = couponRows.map((c) => ({
      id: String(c.id),
      title: String(c.title),
      subtitle: String(c.subtitle),
      amount: Number(c.amount),
      minSpend: Number(c.min_spend),
      expiresAt: String(c.expires_at),
      used: Boolean(Number(c.used)),
    }));
  }

  res.json({
    brands: brandRows.map((b) => ({
      id: String(b.id),
      name: String(b.name),
      cnName: String(b.cn_name),
      tagline: String(b.tagline),
      accentColor: String(b.accent_color),
      logoUrl: b.logo_url ? String(b.logo_url) : undefined,
      featured: true,
    })),
    banners: bannerRows.map(mapBannerRow),
    products: productRows.map(mapProductRow),
    pointsItems: pointsItemRows.map(mapPointsItemRow),
    member,
    coupons,
    orders,
    favorites,
    pointsLogs,
    dbDialect: db.dialect,
  });
});

// Public B2B lead submission (guests allowed)
router.post('/groupbuy', async (req, res) => {
  const db = getDb();
  const { orgName, contact, quantityRange } = req.body as {
    orgName?: string;
    contact?: string;
    quantityRange?: string;
  };
  if (!orgName?.trim() || !contact?.trim()) {
    res.status(400).json({ error: '请填写俱乐部名称和联系方式' });
    return;
  }
  const id = `lead-${Date.now()}`;
  await db.run(
    `INSERT INTO group_buy_leads (id, org_name, contact, quantity_range, status, admin_note, created_at)
     VALUES (?, ?, ?, ?, 'new', '', ?)`,
    [id, orgName.trim(), contact.trim(), quantityRange || '20-50 套', nowFormatted()],
  );
  res.status(201).json({ ok: true, id });
});

// ==================== PROTECTED CUSTOMER ROUTES ====================
router.use(requireCustomer);

// POST /api/store/favorites/toggle — Real DB-persisted favorites
router.post('/favorites/toggle', async (req: CustomerRequest, res) => {
  const db = getDb();
  const memberId = req.customer!.memberId;
  const { productId } = req.body as { productId?: string };
  if (!productId) {
    res.status(400).json({ error: '缺少商品 ID' });
    return;
  }

  const existing = await db.get<{ product_id: string }>(
    'SELECT product_id FROM member_favorites WHERE member_id = ? AND product_id = ?',
    [memberId, productId],
  );
  let favorited = false;
  if (existing) {
    await db.run('DELETE FROM member_favorites WHERE member_id = ? AND product_id = ?', [
      memberId,
      productId,
    ]);
  } else {
    await db.run(
      'INSERT INTO member_favorites (member_id, product_id, created_at) VALUES (?, ?, ?)',
      [memberId, productId, nowFormatted()],
    );
    favorited = true;
  }

  const favRows = await db.all<{ product_id: string }>(
    'SELECT product_id FROM member_favorites WHERE member_id = ? ORDER BY created_at DESC',
    [memberId],
  );
  res.json({ favorited, favorites: favRows.map((f) => String(f.product_id)) });
});

// POST /api/store/member/activate
router.post('/member/activate', async (req: CustomerRequest, res) => {
  const db = getDb();
  const memberId = req.customer!.memberId;
  const { phone, nickname } = req.body as { phone?: string; nickname?: string };

  const existing = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [
    memberId,
  ]);
  if (!existing) {
    res.status(404).json({ error: '会员记录不存在' });
    return;
  }

  const alreadyActivated = Boolean(Number(existing.is_activated));
  const nextNickname = nickname?.trim() || String(existing.nickname);
  const nextPhone = phone?.trim() || String(existing.phone || '13800136029');
  const nextPoints = alreadyActivated ? Number(existing.points) : Number(existing.points) + 200;
  const ts = nowFormatted();

  await db.transaction(async (tx) => {
    await tx.run(
      `UPDATE members
       SET is_activated = 1, phone = ?, nickname = ?, level_name = '跃浪黑金会员', discount_rate = 0.95, points = ?
       WHERE id = ?`,
      [nextPhone, nextNickname, nextPoints, memberId],
    );

    if (!alreadyActivated) {
      await tx.run(
        'INSERT INTO points_logs (member_id, delta, reason, created_at) VALUES (?, ?, ?, ?)',
        [memberId, 200, '激活跃浪黑金会员赠送', ts],
      );

      const welcomeId = `mc-vip-${memberId}`;
      const hasWelcome = await tx.get<{ id: string }>(
        'SELECT id FROM member_coupons WHERE id = ?',
        [welcomeId],
      );
      if (!hasWelcome) {
        await tx.run(
          `INSERT INTO member_coupons (id, member_id, coupon_id, title, subtitle, amount, min_spend, expires_at, used, created_at)
           VALUES (?, ?, 'cpn-vip-50', '会员激活专属礼券', '激活即赠 · 全场无品牌限制', 50, 399, '2027-03-31', 0, ?)`,
          [welcomeId, memberId, ts],
        );
      }
    }
  });

  const updated = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [
    memberId,
  ]);
  res.json({ member: mapMemberRow(updated!), alreadyActivated });
});

// POST /api/store/member/checkin
router.post('/member/checkin', async (req: CustomerRequest, res) => {
  const db = getDb();
  const memberId = req.customer!.memberId;
  const existing = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [
    memberId,
  ]);
  if (!existing) {
    res.status(404).json({ error: '会员不存在' });
    return;
  }

  const today = todayKey();
  if (String(existing.checked_in_date || '') === today) {
    res.json({ checkedIn: false, message: '今天已经签到过了哦', member: mapMemberRow(existing) });
    return;
  }

  const nextStreak = Number(existing.check_in_streak) + 1;
  const reward = nextStreak >= 7 ? 50 : 20;
  const nextPoints = Number(existing.points) + reward;

  await db.transaction(async (tx) => {
    await tx.run(
      'UPDATE members SET checked_in_date = ?, check_in_streak = ?, points = ? WHERE id = ?',
      [today, nextStreak, nextPoints, memberId],
    );
    await tx.run(
      'INSERT INTO points_logs (member_id, delta, reason, created_at) VALUES (?, ?, ?, ?)',
      [memberId, reward, `每日签到第 ${nextStreak} 天奖励`, nowFormatted()],
    );
  });

  const updated = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [
    memberId,
  ]);
  res.json({ checkedIn: true, reward, member: mapMemberRow(updated!) });
});

// PATCH /api/store/member/profile
router.patch('/member/profile', async (req: CustomerRequest, res) => {
  const db = getDb();
  const memberId = req.customer!.memberId;
  const { nickname } = req.body as { nickname?: string };
  if (!nickname?.trim()) {
    res.status(400).json({ error: '昵称不能为空' });
    return;
  }
  await db.run('UPDATE members SET nickname = ? WHERE id = ?', [nickname.trim(), memberId]);
  const updated = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [
    memberId,
  ]);
  res.json({ member: mapMemberRow(updated!) });
});

// POST /api/store/points/redeem — Server-verified points mall redemption (gifts create real to_ship orders!)
router.post('/points/redeem', async (req: CustomerRequest, res) => {
  const db = getDb();
  const memberId = req.customer!.memberId;
  const { itemId, address } = req.body as {
    itemId?: string;
    address?: { name: string; phone: string; region: string; detail: string };
  };

  if (!itemId?.trim()) {
    res.status(400).json({ error: '请选择有效的积分兑换商品' });
    return;
  }

  const [memberRow, itemRow] = await Promise.all([
    db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [memberId]),
    db.get<Record<string, unknown>>(
      'SELECT * FROM points_items WHERE id = ? AND is_active = 1',
      [itemId.trim()],
    ),
  ]);

  if (!memberRow) {
    res.status(404).json({ error: '会员不存在' });
    return;
  }
  if (!itemRow) {
    res.status(404).json({ error: '该积分商品已下架或不存在' });
    return;
  }

  const item = mapPointsItemRow(itemRow);
  if (item.stock <= 0) {
    res.status(400).json({ error: `「${item.title}」库存已兑完，请选择其他好礼` });
    return;
  }
  if (Number(memberRow.points) < item.points) {
    res.status(400).json({ error: `积分不足，还差 ${item.points - Number(memberRow.points)} 积分` });
    return;
  }

  const ts = nowFormatted();
  let createdOrderId: string | undefined;
  let createdCouponId: string | undefined;

  await db.transaction(async (tx) => {
    // Re-check stock and points atomically inside transaction
    const freshItem = await tx.get<{ stock: number }>(
      'SELECT stock FROM points_items WHERE id = ? AND is_active = 1',
      [item.id],
    );
    const freshMember = await tx.get<{ points: number }>(
      'SELECT points FROM members WHERE id = ?',
      [memberId],
    );
    if (!freshItem || Number(freshItem.stock) <= 0) {
      throw new Error(`「${item.title}」库存已兑完`);
    }
    if (!freshMember || Number(freshMember.points) < item.points) {
      throw new Error('当前可用积分不足');
    }

    await tx.run('UPDATE members SET points = points - ? WHERE id = ?', [item.points, memberId]);
    await tx.run(
      'UPDATE points_items SET stock = stock - 1, redeemed_count = redeemed_count + 1 WHERE id = ?',
      [item.id],
    );

    if (item.itemType === 'coupon' && item.couponAmount > 0) {
      createdCouponId = `mc-rdm-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
      await tx.run(
        `INSERT INTO member_coupons (id, member_id, coupon_id, title, subtitle, amount, min_spend, expires_at, used, created_at)
         VALUES (?, ?, ?, ?, '积分商城兑换专享', ?, ?, '2027-06-30', 0, ?)`,
        [createdCouponId, memberId, item.id, item.title, item.couponAmount, item.couponMinSpend, ts],
      );
      await tx.run(
        'INSERT INTO points_logs (member_id, delta, reason, created_at) VALUES (?, ?, ?, ?)',
        [memberId, -item.points, `积分兑换卡券：${item.title}`, ts],
      );
    } else {
      // Physical gift -> create real ¥0.00 to_ship order visible in Storefront Orders & Admin Shipping!
      const now = new Date();
      createdOrderId = `YLPT${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
        now.getDate(),
      ).padStart(2, '0')}${String(Math.floor(1000 + Math.random() * 9000))}`;

      await tx.run(
        `INSERT INTO orders (
          id, member_id, status, subtotal, discount, coupon_discount, total,
          address_name, address_phone, address_region, address_detail,
          carrier, tracking_no, remark, refund_reason, expires_at, created_at, updated_at
        ) VALUES (?, ?, 'to_ship', 0, 0, 0, 0, ?, ?, ?, ?, '', '', ?, '', '', ?, ?)`,
        [
          createdOrderId,
          memberId,
          address?.name?.trim() || String(memberRow.nickname),
          address?.phone?.trim() || String(memberRow.phone || '13800136029'),
          address?.region?.trim() || '四川省 成都市 武侯区',
          address?.detail?.trim() || '奥体中心北门锦悦路88号',
          `[积分商城兑换 · 消耗 ${item.points} 积分]`,
          ts,
          ts,
        ],
      );
      await tx.run(
        `INSERT INTO order_items (order_id, product_id, title, image, color, size, unit_price, quantity)
         VALUES (?, ?, ?, ?, '积分兑换礼品', '默认规格', 0, 1)`,
        [createdOrderId, item.id, `[积分礼品] ${item.title}`, item.image],
      );
      await tx.run(
        `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
         VALUES (?, 'paid', '积分兑换成功 · 仓库待发礼品', '成都直营中心仓', ?, ?)`,
        [
          createdOrderId,
          `已消耗 ${item.points} 积分兑换「${item.title}」，商家后台将尽快打包发货`,
          ts,
        ],
      );
      await tx.run(
        'INSERT INTO points_logs (member_id, delta, reason, created_at) VALUES (?, ?, ?, ?)',
        [memberId, -item.points, `积分兑换礼品：${item.title}（订单 ${createdOrderId}）`, ts],
      );
    }
  });

  const updated = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [
    memberId,
  ]);
  res.json({
    ok: true,
    kind: item.itemType,
    orderId: createdOrderId,
    couponId: createdCouponId,
    member: mapMemberRow(updated!),
  });
});

// POST /api/store/orders — Authenticated transactional checkout + initial logistics nodes
router.post('/orders', async (req: CustomerRequest, res) => {
  const db = getDb();
  const memberId = req.customer!.memberId;
  const { items, couponId, address, remark, payImmediately } = req.body as {
    items: { productId: string; color: string; size: string; quantity: number }[];
    couponId?: string;
    address: { name: string; phone: string; region: string; detail: string };
    remark?: string;
    payImmediately: boolean;
  };

  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: '订单商品不能为空' });
    return;
  }

  const memberRow = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [
    memberId,
  ]);
  if (!memberRow) {
    res.status(404).json({ error: '会员不存在' });
    return;
  }

  const expireMins = await getOrderExpireMinutes();
  const ts = nowFormatted();
  const now = new Date();
  const orderId = `YL${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate(),
  ).padStart(2, '0')}${String(Math.floor(1000 + Math.random() * 9000))}`;

  let validationError: string | null = null;

  await db.transaction(async (tx) => {
    const resolvedItems: {
      productId: string;
      title: string;
      image: string;
      color: string;
      size: string;
      unitPrice: number;
      quantity: number;
    }[] = [];

    for (const raw of items) {
      const qty = Math.max(1, Math.floor(Number(raw.quantity) || 1));
      const pRow = await tx.get<Record<string, unknown>>(
        'SELECT * FROM products WHERE id = ? AND is_active = 1',
        [raw.productId],
      );
      if (!pRow) {
        validationError = '部分商品已下架或不存在，请刷新购物车';
        throw new Error(validationError);
      }
      if (Number(pRow.stock) < qty) {
        validationError = `「${String(pRow.short_title)}」库存不足（仅剩 ${Number(pRow.stock)} 件）`;
        throw new Error(validationError);
      }
      await tx.run(
        'UPDATE products SET stock = stock - ?, sales = sales + ?, updated_at = ? WHERE id = ?',
        [qty, qty, ts, raw.productId],
      );
      const imgs = JSON.parse(String(pRow.images_json || '[]')) as string[];
      resolvedItems.push({
        productId: String(pRow.id),
        title: String(pRow.title),
        image: imgs[0] || '/images/hero-parka.jpg',
        color: raw.color || '默认款',
        size: raw.size || '均码',
        unitPrice: Number(pRow.price),
        quantity: qty,
      });
    }

    const subtotal = Number(
      resolvedItems.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0).toFixed(2),
    );
    const isActivated = Boolean(Number(memberRow.is_activated));
    const discountRate = Number(memberRow.discount_rate);
    const memberDiscount = isActivated
      ? Number((subtotal * (1 - discountRate)).toFixed(2))
      : 0;

    let couponDiscount = 0;
    if (couponId) {
      const cRow = await tx.get<Record<string, unknown>>(
        'SELECT * FROM member_coupons WHERE id = ? AND member_id = ? AND used = 0',
        [couponId, memberId],
      );
      if (cRow && subtotal >= Number(cRow.min_spend)) {
        couponDiscount = Number(cRow.amount);
        await tx.run('UPDATE member_coupons SET used = 1, used_order_id = ? WHERE id = ?', [
          orderId,
          couponId,
        ]);
      }
    }

    const total = Math.max(0.01, Number((subtotal - memberDiscount - couponDiscount).toFixed(2)));
    const status = payImmediately ? 'to_ship' : 'unpaid';
    const expiresAt = payImmediately ? '' : computeExpiryTimestamp(expireMins);

    await tx.run(
      `INSERT INTO orders (
        id, member_id, status, subtotal, discount, coupon_discount, total,
        address_name, address_phone, address_region, address_detail,
        carrier, tracking_no, remark, refund_reason, expires_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '', ?, '', ?, ?, ?)`,
      [
        orderId,
        memberId,
        status,
        subtotal,
        memberDiscount,
        couponDiscount,
        total,
        address?.name || String(memberRow.nickname),
        address?.phone || String(memberRow.phone || '13800136029'),
        address?.region || '四川省 成都市 武侯区',
        address?.detail || '奥体中心北门锦悦路88号',
        remark?.trim() || '',
        expiresAt,
        ts,
        ts,
      ],
    );

    for (const it of resolvedItems) {
      await tx.run(
        `INSERT INTO order_items (order_id, product_id, title, image, color, size, unit_price, quantity)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, it.productId, it.title, it.image, it.color, it.size, it.unitPrice, it.quantity],
      );
    }

    await tx.run(
      `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
       VALUES (?, 'ordered', '订单已提交', '跃浪体育商城', '系统已接单并锁定商品库存', ?)`,
      [orderId, ts],
    );

    if (payImmediately) {
      await tx.run(
        `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
         VALUES (?, 'paid', '支付成功 · 仓库配货中', '成都直营中心仓', '支付已确认，仓库正在按尺码拣货打包', ?)`,
        [orderId, ts],
      );
      const earned = Math.floor(total / 2);
      if (earned > 0) {
        await tx.run('UPDATE members SET points = points + ? WHERE id = ?', [earned, memberId]);
        await tx.run(
          'INSERT INTO points_logs (member_id, delta, reason, created_at) VALUES (?, ?, ?, ?)',
          [memberId, earned, `消费订单 ${orderId} 赠送积分`, ts],
        );
      }
    }
  }).catch((err: Error) => {
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }
    throw err;
  });

  if (res.headersSent) return;

  const createdRow = await db.get<Record<string, unknown>>('SELECT * FROM orders WHERE id = ?', [
    orderId,
  ]);
  const [mapped] = await mapOrdersWithItems(db, [createdRow!]);
  res.status(201).json({ order: mapped });
});

// POST /api/store/orders/:id/status — Strict ownership + state-machine enforcement
router.post('/orders/:id/status', async (req: CustomerRequest, res) => {
  const db = getDb();
  const memberId = req.customer!.memberId;
  const orderId = String(req.params.id);
  const { status } = req.body as { status: string };
  const allowed = ['to_ship', 'completed', 'cancelled'];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: '无效的订单操作（发货由商家后台处理，售后请走售后工单接口）' });
    return;
  }

  const order = await db.get<Record<string, unknown>>(
    'SELECT * FROM orders WHERE id = ? AND member_id = ?',
    [orderId, memberId],
  );
  if (!order) {
    res.status(404).json({ error: '订单不存在或无权操作他人订单' });
    return;
  }

  const currentStatus = String(order.status);
  const ts = nowFormatted();

  // Enforce strict valid buyer state transitions
  if (status === 'to_ship') {
    if (currentStatus !== 'unpaid') {
      res.status(400).json({ error: '仅待付款订单可以发起支付' });
      return;
    }
    if (order.expires_at && String(order.expires_at) < ts) {
      res.status(400).json({ error: '该订单已超过支付时限，请重新下单' });
      return;
    }
  } else if (status === 'cancelled') {
    if (currentStatus !== 'unpaid') {
      res.status(400).json({ error: '仅待付款订单支持直接取消，已付款订单请申请售后退款' });
      return;
    }
  } else if (status === 'completed') {
    if (currentStatus !== 'to_receive') {
      res.status(400).json({ error: '仅商家已发货（待收货）订单可以确认收货' });
      return;
    }
  }

  await db.transaction(async (tx) => {
    const trackingNo = String(order.tracking_no || '');
    const carrier = String(order.carrier || '');

    if (status === 'to_ship') {
      const earned = Math.floor(Number(order.total) / 2);
      if (earned > 0) {
        await tx.run('UPDATE members SET points = points + ? WHERE id = ?', [earned, memberId]);
        await tx.run(
          'INSERT INTO points_logs (member_id, delta, reason, created_at) VALUES (?, ?, ?, ?)',
          [memberId, earned, `支付订单 ${orderId} 赠送积分`, ts],
        );
      }
      await tx.run(
        `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
         VALUES (?, 'paid', '支付成功 · 仓库配货中', '成都直营中心仓', '支付已确认，仓库正在按尺码拣货打包', ?)`,
        [orderId, ts],
      );
      await tx.run(
        "UPDATE orders SET status = 'to_ship', expires_at = '', updated_at = ? WHERE id = ?",
        [ts, orderId],
      );
    } else if (status === 'cancelled') {
      // Roll back stock and restore any coupon reserved by this unpaid order
      const items = await tx.all<{ product_id: string; quantity: number }>(
        'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
        [orderId],
      );
      for (const it of items) {
        await tx.run(
          'UPDATE products SET stock = stock + ?, sales = CASE WHEN sales >= ? THEN sales - ? ELSE 0 END WHERE id = ?',
          [Number(it.quantity), Number(it.quantity), Number(it.quantity), it.product_id],
        );
      }
      await tx.run(
        'UPDATE member_coupons SET used = 0, used_order_id = NULL WHERE used_order_id = ?',
        [orderId],
      );
      await tx.run(
        "UPDATE orders SET status = 'cancelled', refund_reason = '买家主动取消未支付订单（已自动释放库存与卡券）', updated_at = ? WHERE id = ?",
        [ts, orderId],
      );
    } else if (status === 'completed') {
      await tx.run(
        `INSERT INTO order_logistics (order_id, status_code, title, location, description, created_at)
         VALUES (?, 'signed', '买家已确认签收', ?, '交易完成，感谢选购跃浪体育正品装备！', ?)`,
        [orderId, String(order.address_region || '收货地'), ts],
      );
      await tx.run(
        'UPDATE orders SET status = ?, carrier = ?, tracking_no = ?, updated_at = ? WHERE id = ?',
        ['completed', carrier, trackingNo, ts, orderId],
      );
    }
  });

  const updated = await db.get<Record<string, unknown>>('SELECT * FROM orders WHERE id = ?', [
    orderId,
  ]);
  const [mapped] = await mapOrdersWithItems(db, [updated!]);
  res.json({ order: mapped });
});

// ==================== BUYER AFTER-SALES LIFECYCLE ====================
router.post('/after-sales', async (req: CustomerRequest, res) => {
  const db = getDb();
  const memberId = req.customer!.memberId;
  const { orderId, type, reason, description } = req.body as {
    orderId?: string;
    type?: 'refund_only' | 'return_refund' | 'exchange';
    reason?: string;
    description?: string;
  };
  if (!orderId || !type || !reason?.trim()) {
    res.status(400).json({ error: '请选择售后类型和申请原因' });
    return;
  }

  const order = await db.get<Record<string, unknown>>(
    'SELECT * FROM orders WHERE id = ? AND member_id = ?',
    [orderId, memberId],
  );
  if (!order) {
    res.status(404).json({ error: '订单不存在或无权操作' });
    return;
  }
  if (!['to_ship', 'to_receive', 'completed'].includes(String(order.status))) {
    res.status(400).json({ error: '当前订单状态不支持发起售后' });
    return;
  }

  const existingActive = await db.get<{ id: string }>(
    "SELECT id FROM after_sales WHERE order_id = ? AND status IN ('pending', 'approved_wait_return', 'buyer_returned')",
    [orderId],
  );
  if (existingActive) {
    res.status(400).json({ error: '该订单已有正在处理中的售后工单' });
    return;
  }

  const asId = `AS${Date.now().toString().slice(-8)}`;
  const ts = nowFormatted();
  const typeLabel =
    type === 'refund_only' ? '仅退款' : type === 'exchange' ? '免费换货' : '退货退款';

  await db.transaction(async (tx) => {
    await tx.run(
      `INSERT INTO after_sales (
        id, order_id, member_id, type, reason, description, refund_amount,
        status, return_carrier, return_tracking_no, merchant_reply, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', '', '', '', ?, ?)`,
      [
        asId,
        orderId,
        memberId,
        type,
        reason.trim(),
        description?.trim() || '',
        Number(order.total),
        ts,
        ts,
      ],
    );
    await tx.run(
      "UPDATE orders SET status = 'refund', refund_reason = ?, updated_at = ? WHERE id = ?",
      [`[${typeLabel}] ${reason.trim()}${description?.trim() ? `：${description.trim()}` : ''}`, ts, orderId],
    );
  });

  res.status(201).json({ ok: true, id: asId });
});

// Buyer submits return courier tracking number once merchant approves return/exchange
router.post('/after-sales/:id/return-ship', async (req: CustomerRequest, res) => {
  const db = getDb();
  const memberId = req.customer!.memberId;
  const id = String(req.params.id);
  const { carrier, trackingNo } = req.body as { carrier?: string; trackingNo?: string };
  if (!trackingNo?.trim()) {
    res.status(400).json({ error: '请填写寄回物流单号' });
    return;
  }

  const ticket = await db.get<Record<string, unknown>>(
    'SELECT * FROM after_sales WHERE id = ? AND member_id = ?',
    [id, memberId],
  );
  if (!ticket) {
    res.status(404).json({ error: '售后工单不存在' });
    return;
  }
  if (String(ticket.status) !== 'approved_wait_return') {
    res.status(400).json({ error: '当前工单状态无需填写寄回单号' });
    return;
  }

  await db.run(
    "UPDATE after_sales SET status = 'buyer_returned', return_carrier = ?, return_tracking_no = ?, updated_at = ? WHERE id = ?",
    [carrier || '顺丰速运', trackingNo.trim(), nowFormatted(), id],
  );
  res.json({ ok: true });
});

// Buyer cancels a pending after-sale ticket
router.post('/after-sales/:id/cancel', async (req: CustomerRequest, res) => {
  const db = getDb();
  const memberId = req.customer!.memberId;
  const id = String(req.params.id);
  const ticket = await db.get<Record<string, unknown>>(
    'SELECT * FROM after_sales WHERE id = ? AND member_id = ?',
    [id, memberId],
  );
  if (!ticket || String(ticket.status) !== 'pending') {
    res.status(400).json({ error: '仅待审核状态的售后申请可以撤销' });
    return;
  }

  const orderId = String(ticket.order_id);
  const order = await db.get<Record<string, unknown>>('SELECT * FROM orders WHERE id = ?', [
    orderId,
  ]);
  const signedNode = await db.get<{ id: number }>(
    "SELECT id FROM order_logistics WHERE order_id = ? AND status_code = 'signed' LIMIT 1",
    [orderId],
  );
  const restoreStatus = signedNode ? 'completed' : order?.tracking_no ? 'to_receive' : 'to_ship';
  const ts = nowFormatted();

  await db.transaction(async (tx) => {
    await tx.run("UPDATE after_sales SET status = 'cancelled', updated_at = ? WHERE id = ?", [
      ts,
      id,
    ]);
    await tx.run("UPDATE orders SET status = ?, refund_reason = '', updated_at = ? WHERE id = ?", [
      restoreStatus,
      ts,
      String(ticket.order_id),
    ]);
  });
  res.json({ ok: true });
});

// POST /api/store/distributor
router.post('/distributor', async (req: CustomerRequest, res) => {
  const db = getDb();
  const memberId = req.customer!.memberId;
  const { name, phone, team } = req.body as { name?: string; phone?: string; team?: string };
  if (!name?.trim() || !phone?.trim()) {
    res.status(400).json({ error: '请填写姓名和联系电话' });
    return;
  }
  const id = `dist-${Date.now()}`;
  const ts = nowFormatted();
  await db.run(
    `INSERT INTO distributor_applications (id, member_id, name, phone, team, status, commission_rate, created_at)
     VALUES (?, ?, ?, ?, ?, 'pending', 0.08, ?)`,
    [id, memberId, name.trim(), phone.trim(), team?.trim() || '', ts],
  );
  res.status(201).json({ ok: true, id, status: 'pending' });
});

export default router;
