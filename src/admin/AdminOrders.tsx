import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  MapPin,
  Plus,
  RefreshCw,
  RotateCcw,
  Truck,
  X,
} from 'lucide-react';
import { AdminAfterSaleTicket, adminApi } from '../services/api';
import { Order } from '../types/mall';

interface AdminOrdersProps {
  onNotify: (msg: string) => void;
  onDataChanged?: () => void;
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

const LOGISTICS_PRESETS = [
  {
    statusCode: 'in_transit',
    title: '干线运输中 · 已发往目的地分拨中心',
    location: '成都双流转运中心',
    description: '包裹已完成干线装车，正发往收货地市级集散中心',
  },
  {
    statusCode: 'out_for_delivery',
    title: '正在派送中 · 请保持电话畅通',
    location: '目的地同城营业点',
    description: '派件员（张师傅 138****0099）正在为您派送快件',
  },
  {
    statusCode: 'signed',
    title: '快件已签收 · 交易自动完成',
    location: '收货地址门卫/本人',
    description: '包裹已由本人签收，订单状态已自动同步为已完成',
  },
];

const AS_STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  pending: { label: '待审核', cls: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  approved_wait_return: { label: '待买家寄回', cls: 'bg-indigo-50 text-[#140B8C] ring-1 ring-indigo-200' },
  buyer_returned: { label: '买家已寄回 · 待验货', cls: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200' },
  completed: { label: '已办结', cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  rejected: { label: '已驳回', cls: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
  cancelled: { label: '买家已撤销', cls: 'bg-slate-100 text-slate-500' },
};

export function AdminOrders({ onNotify, onDataChanged }: AdminOrdersProps) {
  const [section, setSection] = useState<'orders' | 'after_sales'>('orders');
  const [status, setStatus] = useState('all');
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [tickets, setTickets] = useState<AdminAfterSaleTicket[]>([]);
  const [loading, setLoading] = useState(true);

  // Ship modal
  const [shippingOrder, setShippingOrder] = useState<AdminOrder | null>(null);
  const [carrier, setCarrier] = useState('顺丰速运');
  const [trackingNo, setTrackingNo] = useState('');

  // Logistics timeline & push modal
  const [logisticsOrder, setLogisticsOrder] = useState<AdminOrder | null>(null);
  const [logStatusCode, setLogStatusCode] = useState('in_transit');
  const [logTitle, setLogTitle] = useState(LOGISTICS_PRESETS[0].title);
  const [logLocation, setLogLocation] = useState(LOGISTICS_PRESETS[0].location);
  const [logDesc, setLogDesc] = useState(LOGISTICS_PRESETS[0].description);

  // After-sales reply input map
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});

  const [expireMinutes, setExpireMinutes] = useState(30);
  const [exporting, setExporting] = useState(false);

  const loadOrders = async (nextStatus = status) => {
    setLoading(true);
    try {
      const [oRes, tRes] = await Promise.all([
        adminApi.getOrders(nextStatus),
        adminApi.getAfterSales('all'),
      ]);
      setOrders(oRes.orders);
      setTickets(tRes.tickets);
      if (oRes.orderExpireMinutes) setExpireMinutes(oRes.orderExpireMinutes);
      if (logisticsOrder) {
        const refreshed = oRes.orders.find((x) => x.id === logisticsOrder.id);
        if (refreshed) setLogisticsOrder(refreshed);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '加载订单失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders(status);
  }, [status]);

  const pendingTicketCount = tickets.filter(
    (t) => t.status === 'pending' || t.status === 'buyer_returned',
  ).length;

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
      await loadOrders();
      onDataChanged?.();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '巡检失败');
    }
  };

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
      onNotify(`订单 ${shippingOrder.id} 已发货并自动写入揽件物流节点`);
      setShippingOrder(null);
      await loadOrders();
      onDataChanged?.();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '发货失败');
    }
  };

  const handlePushLogistics = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logisticsOrder) return;
    try {
      const res = await adminApi.pushOrderLogistics(logisticsOrder.id, {
        statusCode: logStatusCode,
        title: logTitle,
        location: logLocation,
        description: logDesc,
      });
      setLogisticsOrder(res.order as AdminOrder);
      onNotify(`已推进订单 ${logisticsOrder.id} 物流节点：${logTitle}`);
      await loadOrders();
      onDataChanged?.();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '更新物流失败');
    }
  };

  const handleReviewTicket = async (
    ticket: AdminAfterSaleTicket,
    action: 'approve_direct_refund' | 'approve_return' | 'confirm_return_received' | 'reject',
  ) => {
    try {
      await adminApi.reviewAfterSale(ticket.id, action, replyMap[ticket.id]);
      const msgMap = {
        approve_direct_refund: `已同意工单 ${ticket.id} 直接退款并回滚库存`,
        approve_return: `已同意退换，已通知买家填写寄回快递单号`,
        confirm_return_received: `已确认收到退货并完成售后办结`,
        reject: `已驳回售后工单 ${ticket.id}`,
      };
      onNotify(msgMap[action]);
      await loadOrders();
      onDataChanged?.();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '审核失败');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-slate-900">订单、货物流转与售后工单</h1>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            全流程管理打单发货、实时推送物流流转节点，以及多阶段退换货售后工单审批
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
            onClick={() => void loadOrders()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={14} /> 刷新
          </button>
        </div>
      </div>

      {/* Main Section Switcher */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setSection('orders')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12.5px] font-semibold ${
            section === 'orders' ? 'bg-[#140B8C] text-white' : 'text-slate-600'
          }`}
        >
          <Truck size={14} /> 订单与物流流转 ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('after_sales')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12.5px] font-semibold ${
            section === 'after_sales' ? 'bg-[#140B8C] text-white' : 'text-slate-600'
          }`}
        >
          <RotateCcw size={14} /> 售后工单审核 ({tickets.length})
          {pendingTicketCount > 0 && (
            <span className="rounded-full bg-[#E12B38] px-1.5 py-0.5 text-[10px] font-bold text-white">
              {pendingTicketCount} 待办
            </span>
          )}
        </button>
      </div>

      {section === 'orders' ? (
        <>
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
              orders.map((o) => {
                const latestNode = o.logistics?.[0];
                return (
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
                        {latestNode && (
                          <div className="inline-flex flex-wrap items-center gap-2 rounded bg-indigo-50 px-2.5 py-1 text-[11.5px] font-medium text-[#140B8C]">
                            <Truck size={13} />
                            <span>
                              最新轨迹：{latestNode.title}
                              {latestNode.location ? `（${latestNode.location}）` : ''}
                            </span>
                            {o.trackingNo && (
                              <span className="font-mono text-[11px] opacity-80">
                                · {o.carrier} {o.trackingNo}
                              </span>
                            )}
                          </div>
                        )}
                        {o.refundReason && (
                          <div className="rounded bg-rose-50 px-2.5 py-1 text-[11.5px] text-rose-700">
                            {o.status === 'cancelled' ? '关单记录：' : '售后说明：'}
                            {o.refundReason}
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

                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {o.status === 'to_ship' && (
                            <button
                              type="button"
                              onClick={() => openShipModal(o)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#140B8C] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#1f13b8]"
                            >
                              <Truck size={13} /> 立即发货填单号
                            </button>
                          )}
                          {(o.status === 'to_receive' ||
                            o.status === 'completed' ||
                            o.status === 'to_ship') && (
                            <button
                              type="button"
                              onClick={() => setLogisticsOrder(o)}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-[12px] font-semibold text-[#140B8C] hover:bg-indigo-100"
                            >
                              <MapPin size={13} /> 物流流转 / 推进节点
                            </button>
                          )}
                          {o.status === 'refund' && (
                            <button
                              type="button"
                              onClick={() => setSection('after_sales')}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#E12B38] px-3.5 py-1.5 text-[12px] font-semibold text-white"
                            >
                              <RotateCcw size={13} /> 处理售后工单 →
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </>
      ) : (
        /* ==================== AFTER-SALES REVIEW WORKBENCH ==================== */
        <div className="space-y-3">
          {tickets.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-[13px] text-slate-400">
              当前暂无售后工单
            </div>
          ) : (
            tickets.map((t) => {
              const meta = AS_STATUS_LABELS[t.status] || {
                label: t.status,
                cls: 'bg-slate-100 text-slate-600',
              };
              const typeText =
                t.type === 'refund_only'
                  ? '仅退款'
                  : t.type === 'exchange'
                    ? '免费换尺码'
                    : '退货退款';

              return (
                <article
                  key={t.id}
                  className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 text-[12px]">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono font-bold text-slate-900">{t.id}</span>
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-[#140B8C]">
                        {typeText}
                      </span>
                      <span className="font-mono text-slate-500">关联订单：{t.orderId}</span>
                      <span className="text-slate-400">{t.createdAt}</span>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.cls}`}>
                      {meta.label}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div className="space-y-2 lg:col-span-2">
                      <div className="text-[13px] text-slate-800">
                        <span className="text-slate-400">申请原因：</span>
                        <strong>{t.reason}</strong>
                      </div>
                      {t.description && (
                        <div className="text-[12.5px] text-slate-600">
                          <span className="text-slate-400">买家描述：</span>
                          {t.description}
                        </div>
                      )}
                      {t.returnTrackingNo && (
                        <div className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-[12px] font-bold text-sky-800">
                          <Truck size={14} /> 买家已寄回：{t.returnCarrier} · {t.returnTrackingNo}
                        </div>
                      )}
                      {t.merchantReply && (
                        <div className="rounded-lg bg-slate-50 px-3 py-1.5 text-[12px] text-slate-600">
                          商家回复：{t.merchantReply}
                        </div>
                      )}
                      {t.order && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {t.order.items.map((it, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-1.5 pr-3 text-[11.5px]"
                            >
                              <img
                                src={it.image}
                                alt={it.title}
                                className="h-9 w-9 rounded object-cover"
                              />
                              <div>
                                <div className="max-w-[200px] truncate font-medium text-slate-800">
                                  {it.title}
                                </div>
                                <div className="text-[10.5px] text-slate-400">
                                  {it.color}/{it.size} × {it.quantity}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col justify-between gap-2.5 border-t border-slate-100 pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
                      <div>
                        <div className="text-[11px] text-slate-400">涉及退款金额</div>
                        <div className="text-[20px] font-black text-[#E12B38] tabular-nums">
                          ¥{t.refundAmount.toFixed(2)}
                        </div>
                      </div>

                      {(t.status === 'pending' || t.status === 'buyer_returned') && (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={replyMap[t.id] ?? ''}
                            onChange={(e) =>
                              setReplyMap((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            placeholder="审核回复 / 退货地址说明（选填）"
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-[12px] focus:border-[#140B8C] focus:outline-none"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {t.status === 'pending' && t.type !== 'refund_only' && (
                              <button
                                type="button"
                                onClick={() => void handleReviewTicket(t, 'approve_return')}
                                className="flex-1 whitespace-nowrap rounded-lg bg-[#140B8C] px-2.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#1e15a8]"
                              >
                                同意寄回
                              </button>
                            )}
                            {t.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => void handleReviewTicket(t, 'approve_direct_refund')}
                                className="flex-1 whitespace-nowrap rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-emerald-700"
                              >
                                <Check size={12} className="mr-0.5 inline" />
                                直接退款
                              </button>
                            )}
                            {t.status === 'buyer_returned' && (
                              <button
                                type="button"
                                onClick={() => void handleReviewTicket(t, 'confirm_return_received')}
                                className="flex-1 whitespace-nowrap rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-emerald-700"
                              >
                                确认收货退款
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleReviewTicket(t, 'reject')}
                              className="whitespace-nowrap rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-600 hover:bg-slate-50"
                            >
                              <X size={12} className="inline" /> 驳回
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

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
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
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
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono"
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
                  确认发货并生成轨迹
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Logistics Timeline & Milestone Push Modal */}
      {logisticsOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setLogisticsOrder(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-[580px] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-[16px] font-bold text-slate-900">
                  货物流转管理 · {logisticsOrder.id}
                </h2>
                <p className="text-[11.5px] text-slate-500">
                  {logisticsOrder.carrier || '待发货'} {logisticsOrder.trackingNo || ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLogisticsOrder(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick preset milestone buttons */}
            <div className="mt-4">
              <div className="mb-2 text-[12px] font-bold text-slate-700">快捷填充物流阶段：</div>
              <div className="flex flex-wrap gap-1.5">
                {LOGISTICS_PRESETS.map((preset) => (
                  <button
                    key={preset.statusCode}
                    type="button"
                    onClick={() => {
                      setLogStatusCode(preset.statusCode);
                      setLogTitle(preset.title);
                      setLogLocation(preset.location);
                      setLogDesc(preset.description);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[11.5px] font-semibold ${
                      logStatusCode === preset.statusCode
                        ? 'bg-[#140B8C] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {preset.statusCode === 'in_transit'
                      ? '干线运输中'
                      : preset.statusCode === 'out_for_delivery'
                        ? '快递派送中'
                        : '确认已签收'}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handlePushLogistics} className="mt-3 space-y-2.5 rounded-xl bg-slate-50 p-3.5 text-[12.5px]">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600">节点标题</label>
                  <input
                    required
                    type="text"
                    value={logTitle}
                    onChange={(e) => setLogTitle(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600">所在网点 / 城市</label>
                  <input
                    type="text"
                    value={logLocation}
                    onChange={(e) => setLogLocation(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-slate-600">流转详情描述</label>
                <input
                  type="text"
                  value={logDesc}
                  onChange={(e) => setLogDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#140B8C] px-4 py-1.5 text-[12px] font-semibold text-white"
              >
                <Plus size={13} /> 推送此物流节点（买家端实时可见）
              </button>
            </form>

            {/* Full Timeline */}
            <div className="mt-4">
              <div className="mb-2.5 text-[12.5px] font-bold text-slate-800">
                当前完整物流时间轴 ({logisticsOrder.logistics?.length ?? 0} 条)
              </div>
              <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
                {(logisticsOrder.logistics ?? []).map((node, idx) => (
                  <li key={node.id} className="relative">
                    <span
                      className={`absolute -left-[22px] top-1 h-3 w-3 rounded-full border-2 border-white ${
                        idx === 0 ? 'bg-[#E12B38]' : 'bg-slate-300'
                      }`}
                    />
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-bold text-slate-800">{node.title}</span>
                      <span className="font-mono text-[10.5px] text-slate-400">{node.createdAt}</span>
                    </div>
                    {node.location && (
                      <div className="text-[11px] font-medium text-[#140B8C]">{node.location}</div>
                    )}
                    <div className="text-[11.5px] text-slate-500">{node.description}</div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
