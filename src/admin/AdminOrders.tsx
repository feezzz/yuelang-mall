import { useEffect, useState } from 'react';
import { Check, Clock, Download, RefreshCw, Truck, X } from 'lucide-react';
import { adminApi } from '../services/api';
import { Order } from '../types/mall';

interface AdminOrdersProps {
  onNotify: (msg: string) => void;
}

type AdminOrder = Order & { memberId?: string; carrier?: string; refundReason?: string };

const STATUS_TABS = [
  { id: 'all', label: '全部订单' },
  { id: 'unpaid', label: '待付款' },
  { id: 'to_ship', label: '待发货' },
  { id: 'to_receive', label: '已发货' },
  { id: 'completed', label: '已完成' },
  { id: 'refund', label: '退款/售后' },
  { id: 'cancelled', label: '已取消' },
];

const CARRIERS = ['顺丰速运', '中通快递', '京东物流', '韵达速递'];

export function AdminOrders({ onNotify }: AdminOrdersProps) {
  const [status, setStatus] = useState('all');
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [shippingOrder, setShippingOrder] = useState<AdminOrder | null>(null);
  const [carrier, setCarrier] = useState('顺丰速运');
  const [trackingNo, setTrackingNo] = useState('');
  const [expireMinutes, setExpireMinutes] = useState(30);
  const [exporting, setExporting] = useState(false);

  const load = async (nextStatus = status) => {
    setLoading(true);
    try {
      const res = await adminApi.getOrders(nextStatus);
      setOrders(res.orders);
      if (res.orderExpireMinutes) setExpireMinutes(res.orderExpireMinutes);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '加载订单失败');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await adminApi.exportOrdersCsv(status);
      onNotify('订单 CSV 报表已开始下载（支持 Excel 直接打开无乱码）');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '导出失败');
    } finally {
      setExporting(false);
    }
  };

  const handleSweepExpired = async () => {
    try {
      const res = await adminApi.sweepExpiredOrders(false);
      if (res.closedCount === 0) {
        onNotify(`巡检完毕：暂无超过 ${expireMinutes} 分钟未支付的订单`);
      } else {
        onNotify(`已自动关闭 ${res.closedCount} 笔超时订单，回滚库存 ${res.restoredStockTotal} 件`);
      }
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '巡检失败');
    }
  };

  useEffect(() => {
    void load(status);
  }, [status]);

  const openShipModal = (o: AdminOrder) => {
    setShippingOrder(o);
    setCarrier('顺丰速运');
    setTrackingNo(`SF1689${Math.floor(100000 + Math.random() * 899999)}`);
  };

  const handleShip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shippingOrder) return;
    try {
      await adminApi.shipOrder(shippingOrder.id, carrier, trackingNo);
      onNotify(`订单 ${shippingOrder.id} 已发货（${carrier} ${trackingNo}），买家端已同步`);
      setShippingOrder(null);
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '发货失败');
    }
  };

  const handleRefundDecision = async (o: AdminOrder, decision: 'approve' | 'reject') => {
    try {
      await adminApi.decideRefund(o.id, decision);
      onNotify(
        decision === 'approve'
          ? `已同意订单 ${o.id} 退款，商品库存已自动回滚`
          : `已驳回订单 ${o.id} 售后申请`,
      );
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '处理失败');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-slate-900">订单与履约发货管理</h1>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            处理买家付款订单、回填快递单号发货及审核退款售后（同意退款自动回滚商品库存）
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSweepExpired()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] font-semibold text-amber-800 hover:bg-amber-100"
          >
            <Clock size={14} /> 巡检超时订单 ({expireMinutes}分钟)
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-[12.5px] font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60"
          >
            <Download size={14} /> {exporting ? '导出中...' : '导出订单 CSV'}
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={14} /> 刷新
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setStatus(t.id)}
            className={`rounded-lg px-3.5 py-2 text-[12.5px] font-semibold transition-colors ${
              status === t.id
                ? 'bg-[#140B8C] text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {loading ? (
          <div className="rounded-xl bg-white p-12 text-center text-[13px] text-slate-400">
            加载订单中...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-[13px] text-slate-400">
            该状态下暂无订单
          </div>
        ) : (
          orders.map((o) => (
            <article
              key={o.id}
              className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 text-[12px]">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono font-bold text-slate-900">{o.id}</span>
                  <span className="text-slate-400">{o.createdAt}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                    收货：{o.address.name} ({o.address.phone}) · {o.address.region}{' '}
                    {o.address.detail}
                  </span>
                </div>
                <span className="text-[12px] font-bold text-[#140B8C]">
                  {STATUS_TABS.find((t) => t.id === o.status)?.label || o.status}
                </span>
              </div>

              <div className="mt-3 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="flex-1 space-y-2">
                  {o.items.map((it, i) => (
                    <div key={`${o.id}-${i}`} className="flex items-center gap-3">
                      <img
                        src={it.image}
                        alt={it.title}
                        className="h-12 w-12 shrink-0 rounded-lg bg-slate-100 object-cover"
                      />
                      <div className="min-w-0 flex-1 text-[12.5px]">
                        <div className="truncate font-medium text-slate-800">{it.title}</div>
                        <div className="text-[11px] text-slate-400">
                          {it.color} · {it.size} × {it.quantity}（单价 ¥{it.unitPrice}）
                        </div>
                      </div>
                    </div>
                  ))}
                  {o.remark && (
                    <div className="rounded bg-amber-50 px-2.5 py-1 text-[11.5px] text-amber-800">
                      买家备注：{o.remark}
                    </div>
                  )}
                  {o.status === 'unpaid' && o.expiresAt && (
                    <div className="rounded bg-amber-50 px-2.5 py-1 text-[11.5px] text-amber-800">
                      未支付自动关单截止时间：{o.expiresAt}
                    </div>
                  )}
                  {o.refundReason && (
                    <div className="rounded bg-rose-50 px-2.5 py-1 text-[11.5px] text-rose-700">
                      {o.status === 'cancelled' ? '关单记录：' : '售后说明：'}
                      {o.refundReason}
                    </div>
                  )}
                  {o.trackingNo && (
                    <div className="inline-flex items-center gap-1.5 rounded bg-indigo-50 px-2.5 py-1 text-[11.5px] font-medium text-[#140B8C]">
                      <Truck size={13} /> {o.carrier || '顺丰速运'} · {o.trackingNo}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2 border-t border-slate-100 pt-3 lg:border-t-0 lg:pt-0">
                  <div className="text-right text-[12px] text-slate-500">
                    商品 ¥{o.subtotal.toFixed(2)}
                    {o.discount > 0 ? ` - 会员 ¥${o.discount.toFixed(2)}` : ''}
                    {o.couponDiscount > 0 ? ` - 券 ¥${o.couponDiscount.toFixed(2)}` : ''}
                  </div>
                  <div className="text-[18px] font-black text-[#E12B38] tabular-nums">
                    实付 ¥{o.total.toFixed(2)}
                  </div>

                  <div className="flex items-center gap-2">
                    {o.status === 'to_ship' && (
                      <button
                        type="button"
                        onClick={() => openShipModal(o)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#140B8C] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#1f13b8]"
                      >
                        <Truck size={13} /> 立即发货填单号
                      </button>
                    )}
                    {o.status === 'refund' && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleRefundDecision(o, 'approve')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-emerald-700"
                        >
                          <Check size={13} /> 同意退款并回滚库存
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRefundDecision(o, 'reject')}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:bg-slate-50"
                        >
                          <X size={13} /> 驳回
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Ship Modal */}
      {shippingOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setShippingOrder(null)}
        >
          <div
            className="w-full max-w-[440px] rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-[16px] font-bold text-slate-900">填写发货物流信息</h2>
            <p className="mt-1 text-[12px] text-slate-500">
              订单号：{shippingOrder.id} · 收件人：{shippingOrder.address.name}
            </p>
            <form onSubmit={handleShip} className="mt-4 space-y-3.5 text-[13px]">
              <div>
                <label className="block text-[12px] font-semibold text-slate-700">快递公司</label>
                <select
                  value={carrier}
                  onChange={(e) => setCarrier(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                >
                  {CARRIERS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-slate-700">物流运单号</label>
                <input
                  required
                  type="text"
                  value={trackingNo}
                  onChange={(e) => setTrackingNo(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono focus:border-[#140B8C] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShippingOrder(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-[12.5px] font-medium text-slate-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#140B8C] px-5 py-2 text-[12.5px] font-semibold text-white"
                >
                  确认发货
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
