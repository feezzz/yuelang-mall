import { getDb, getSystemSetting, nowFormatted } from '../db/database.js';
import { recordAudit } from '../services/audit.js';

export interface SweepResult {
  closedCount: number;
  restoredStockTotal: number;
  restoredCoupons: number;
  closedOrderIds: string[];
  checkedAt: string;
}

export async function getOrderExpireMinutes(): Promise<number> {
  const db = getDb();
  const raw = await getSystemSetting(db, 'order_expire_minutes');
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 30;
}

export function computeExpiryTimestamp(minutesFromNow: number): string {
  const target = new Date(Date.now() + minutesFromNow * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())} ${pad(
    target.getHours(),
  )}:${pad(target.getMinutes())}:${pad(target.getSeconds())}`;
}

function nowSecondsFormatted(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

let lastPassiveSweepMs = 0;

/**
 * Throttled passive sweep for request paths so we don't hit `orders` on every single page load.
 */
export async function maybeSweepExpiredOrders(): Promise<void> {
  const now = Date.now();
  if (now - lastPassiveSweepMs < 60_000) return;
  lastPassiveSweepMs = now;
  await sweepExpiredUnpaidOrders();
}

export async function sweepExpiredUnpaidOrders(options?: {
  forceAllUnpaid?: boolean;
  triggeredBy?: { username: string; displayName: string };
}): Promise<SweepResult> {
  const db = getDb();
  const nowSec = nowSecondsFormatted();
  const ts = nowFormatted();

  const candidates = options?.forceAllUnpaid
    ? await db.all<Record<string, unknown>>("SELECT * FROM orders WHERE status = 'unpaid'")
    : await db.all<Record<string, unknown>>(
        "SELECT * FROM orders WHERE status = 'unpaid' AND expires_at != '' AND expires_at <= ?",
        [nowSec],
      );

  if (candidates.length === 0) {
    return {
      closedCount: 0,
      restoredStockTotal: 0,
      restoredCoupons: 0,
      closedOrderIds: [],
      checkedAt: nowSec,
    };
  }

  let restoredStockTotal = 0;
  let restoredCoupons = 0;
  const closedOrderIds: string[] = [];

  await db.transaction(async (tx) => {
    for (const order of candidates) {
      const orderId = String(order.id);
      const items = await tx.all<{ product_id: string; quantity: number }>(
        'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
        [orderId],
      );

      for (const it of items) {
        const qty = Number(it.quantity);
        await tx.run(
          'UPDATE products SET stock = stock + ?, sales = CASE WHEN sales > ? THEN sales - ? ELSE 0 END, updated_at = ? WHERE id = ?',
          [qty, qty, qty, ts, it.product_id],
        );
        restoredStockTotal += qty;
      }

      const couponChanges = await tx.run(
        'UPDATE member_coupons SET used = 0, used_order_id = NULL WHERE used_order_id = ?',
        [orderId],
      );
      restoredCoupons += Number(couponChanges.changes || 0);

      const closeMsg = options?.forceAllUnpaid
        ? '[商家手动触发超时关单] 未支付订单已关闭，商品库存与卡券已自动回滚'
        : '[系统定时关单] 超时未支付自动关闭，商品库存与卡券已自动回滚';
      await tx.run(
        "UPDATE orders SET status = 'cancelled', refund_reason = ?, updated_at = ? WHERE id = ? AND status = 'unpaid'",
        [closeMsg, ts, orderId],
      );
      closedOrderIds.push(orderId);
    }
  });

  const actor = options?.triggeredBy ?? { username: 'system', displayName: '自动关单调度器' };
  await recordAudit(
    actor,
    '超时自动关单',
    'order',
    closedOrderIds.join(','),
    `关闭 ${closedOrderIds.length} 笔未支付订单，回滚库存 ${restoredStockTotal} 件，退还卡券 ${restoredCoupons} 张`,
  );

  return {
    closedCount: closedOrderIds.length,
    restoredStockTotal,
    restoredCoupons,
    closedOrderIds,
    checkedAt: nowSec,
  };
}

let schedulerHandle: ReturnType<typeof setInterval> | null = null;

export function startOrderExpiryScheduler() {
  if (schedulerHandle) return;
  void sweepExpiredUnpaidOrders()
    .then((initial) => {
      if (initial.closedCount > 0) {
        console.log(
          `⏰ [Auto-Expiry] 启动扫描关闭 ${initial.closedCount} 笔超时未支付订单，回滚库存 ${initial.restoredStockTotal} 件`,
        );
      }
    })
    .catch((err) => console.error('[Auto-Expiry] 启动扫描失败:', err));

  schedulerHandle = setInterval(() => {
    void sweepExpiredUnpaidOrders()
      .then((res) => {
        if (res.closedCount > 0) {
          console.log(
            `⏰ [Auto-Expiry] 自动关闭 ${res.closedCount} 笔超时未支付订单 (${res.closedOrderIds.join(', ')})，回滚库存 ${res.restoredStockTotal} 件`,
          );
        }
      })
      .catch((err) => console.error('[Auto-Expiry] 定时扫描异常:', err));
  }, 60 * 1000);
}
