import { Router } from 'express';
import {
  getDb,
  mapBannerRow,
  mapMemberRow,
  mapOrdersWithItems,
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

function getMemberId(req: { headers: Record<string, unknown> }): string {
  const raw = req.headers['x-member-id'];
  return typeof raw === 'string' && raw.trim() ? raw.trim() : DEFAULT_MEMBER_ID;
}

// GET /api/store/bootstrap — Fully parallelized single-wave queries for ultra-fast cloud response
router.get('/bootstrap', async (req, res) => {
  await maybeSweepExpiredOrders();
  const db = getDb();
  const memberId = getMemberId(req);

  const [brandRows, bannerRows, productRows, requestedMemberRow, fallbackMemberRow] =
    await Promise.all([
      db.all<Record<string, unknown>>(
        'SELECT * FROM brands WHERE is_active = 1 ORDER BY sort_order ASC',
      ),
      db.all<Record<string, unknown>>(
        'SELECT * FROM banners WHERE is_active = 1 ORDER BY sort_order ASC',
      ),
      db.all<Record<string, unknown>>(
        'SELECT * FROM products WHERE is_active = 1 ORDER BY sales DESC, created_at DESC',
      ),
      db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [memberId]),
      memberId === DEFAULT_MEMBER_ID
        ? Promise.resolve(undefined)
        : db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [
            DEFAULT_MEMBER_ID,
          ]),
    ]);

  const memberRow = requestedMemberRow ?? fallbackMemberRow;
  const member = mapMemberRow(memberRow!);

  const [couponRows, orderRows] = await Promise.all([
    db.all<Record<string, unknown>>(
      'SELECT * FROM member_coupons WHERE member_id = ? ORDER BY used ASC, created_at DESC',
      [member.id],
    ),
    db.all<Record<string, unknown>>(
      'SELECT * FROM orders WHERE member_id = ? ORDER BY created_at DESC',
      [member.id],
    ),
  ]);

  const orders = await mapOrdersWithItems(db, orderRows);

  const brands = brandRows.map((b) => ({
    id: String(b.id),
    name: String(b.name),
    cnName: String(b.cn_name),
    tagline: String(b.tagline),
    accentColor: String(b.accent_color),
    logoUrl: b.logo_url ? String(b.logo_url) : undefined,
    featured: true,
  }));
  const banners = bannerRows.map(mapBannerRow);
  const products = productRows.map(mapProductRow);
  const coupons = couponRows.map((c) => ({
    id: String(c.id),
    title: String(c.title),
    subtitle: String(c.subtitle),
    amount: Number(c.amount),
    minSpend: Number(c.min_spend),
    expiresAt: String(c.expires_at),
    used: Boolean(Number(c.used)),
  }));

  res.json({
    brands,
    banners,
    products,
    member,
    coupons,
    orders,
    dbDialect: db.dialect,
  });
});

// POST /api/store/member/activate
router.post('/member/activate', async (req, res) => {
  const db = getDb();
  const memberId = getMemberId(req);
  const { phone = '138****6029', nickname } = req.body as { phone?: string; nickname?: string };

  const existing = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [
    memberId,
  ]);
  if (!existing) {
    res.status(404).json({ error: '会员记录不存在' });
    return;
  }

  const alreadyActivated = Boolean(Number(existing.is_activated));
  const nextNickname =
    nickname?.trim() || (existing.nickname === '微信用户' ? '跃浪会员' : String(existing.nickname));
  const nextPoints = alreadyActivated ? Number(existing.points) : Number(existing.points) + 200;
  const ts = nowFormatted();

  await db.transaction(async (tx) => {
    await tx.run(
      `UPDATE members
       SET is_activated = 1, phone = ?, nickname = ?, level_name = '跃浪黑金会员', discount_rate = 0.95, points = ?
       WHERE id = ?`,
      [phone, nextNickname, nextPoints, memberId],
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
router.post('/member/checkin', async (req, res) => {
  const db = getDb();
  const memberId = getMemberId(req);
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
router.patch('/member/profile', async (req, res) => {
  const db = getDb();
  const memberId = getMemberId(req);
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

// POST /api/store/points/redeem
router.post('/points/redeem', async (req, res) => {
  const db = getDb();
  const memberId = getMemberId(req);
  const { title, points, couponAmount, couponMinSpend } = req.body as {
    title: string;
    points: number;
    couponAmount?: number;
    couponMinSpend?: number;
  };
  const cost = Math.max(1, Math.floor(Number(points) || 0));

  const member = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [
    memberId,
  ]);
  if (!member) {
    res.status(404).json({ error: '会员不存在' });
    return;
  }
  if (Number(member.points) < cost) {
    res.status(400).json({ error: `积分不足，还差 ${cost - Number(member.points)} 积分` });
    return;
  }

  const ts = nowFormatted();
  await db.transaction(async (tx) => {
    await tx.run('UPDATE members SET points = points - ? WHERE id = ?', [cost, memberId]);
    await tx.run(
      'INSERT INTO points_logs (member_id, delta, reason, created_at) VALUES (?, ?, ?, ?)',
      [memberId, -cost, `积分商城兑换：${title}`, ts],
    );
    if (couponAmount && couponAmount > 0) {
      await tx.run(
        `INSERT INTO member_coupons (id, member_id, coupon_id, title, subtitle, amount, min_spend, expires_at, used, created_at)
         VALUES (?, ?, 'cpn-redeem', ?, '积分商城兑换专享', ?, ?, '2027-06-30', 0, ?)`,
        [`mc-rdm-${Date.now()}`, memberId, title, couponAmount, couponMinSpend ?? 0, ts],
      );
    }
  });

  const updated = await db.get<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [
    memberId,
  ]);
  res.json({ ok: true, member: mapMemberRow(updated!) });
});

// POST /api/store/orders — Real transactional checkout + stock deduction
router.post('/orders', async (req, res) => {
  const db = getDb();
  const memberId = getMemberId(req);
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
        address?.name || '林思远',
        address?.phone || '138****6029',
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

    if (payImmediately) {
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

// POST /api/store/orders/:id/status
router.post('/orders/:id/status', async (req, res) => {
  const db = getDb();
  const orderId = String(req.params.id);
  const { status, refundReason } = req.body as { status: string; refundReason?: string };
  const allowed = ['to_ship', 'to_receive', 'completed', 'refund'];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: '无效的订单状态操作' });
    return;
  }

  const order = await db.get<Record<string, unknown>>('SELECT * FROM orders WHERE id = ?', [
    orderId,
  ]);
  if (!order) {
    res.status(404).json({ error: '订单不存在' });
    return;
  }

  const ts = nowFormatted();
  await db.transaction(async (tx) => {
    let trackingNo = String(order.tracking_no || '');
    let carrier = String(order.carrier || '');
    if (status === 'to_receive' && !trackingNo) {
      carrier = '顺丰速运';
      trackingNo = `SF1689${Math.floor(100000 + Math.random() * 899999)}`;
    }
    if (status === 'to_ship' && order.status === 'unpaid') {
      const earned = Math.floor(Number(order.total) / 2);
      if (earned > 0) {
        await tx.run('UPDATE members SET points = points + ? WHERE id = ?', [
          earned,
          String(order.member_id),
        ]);
        await tx.run(
          'INSERT INTO points_logs (member_id, delta, reason, created_at) VALUES (?, ?, ?, ?)',
          [String(order.member_id), earned, `支付订单 ${orderId} 赠送积分`, ts],
        );
      }
    }
    await tx.run(
      'UPDATE orders SET status = ?, carrier = ?, tracking_no = ?, refund_reason = ?, updated_at = ? WHERE id = ?',
      [status, carrier, trackingNo, refundReason || String(order.refund_reason || ''), ts, orderId],
    );
  });

  const updated = await db.get<Record<string, unknown>>('SELECT * FROM orders WHERE id = ?', [
    orderId,
  ]);
  const [mapped] = await mapOrdersWithItems(db, [updated!]);
  res.json({ order: mapped });
});

// POST /api/store/groupbuy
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

// POST /api/store/distributor
router.post('/distributor', async (req, res) => {
  const db = getDb();
  const memberId = getMemberId(req);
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
