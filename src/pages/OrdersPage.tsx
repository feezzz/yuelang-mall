import { useState } from 'react';
import { Package, Truck } from 'lucide-react';
import { useMall } from '../store/MallContext';
import { OrderStatus } from '../types/mall';

interface OrdersPageProps {
  initialStatus: OrderStatus | 'all';
}

const ORDER_TABS: { id: OrderStatus | 'all'; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'unpaid', label: '待付款' },
  { id: 'to_ship', label: '待发货' },
  { id: 'to_receive', label: '待收货' },
  { id: 'completed', label: '已完成' },
  { id: 'refund', label: '售后' },
];

const STATUS_BADGE: Record<OrderStatus, { text: string; cls: string }> = {
  unpaid: { text: '待付款', cls: 'text-[#E12B38]' },
  to_ship: { text: '待商家发货', cls: 'text-amber-600' },
  to_receive: { text: '运输中 · 待收货', cls: 'text-[#140B8C]' },
  completed: { text: '交易完成', cls: 'text-emerald-600' },
  refund: { text: '售后处理中', cls: 'text-slate-500' },
  cancelled: { text: '已取消 / 超时关闭', cls: 'text-slate-400' },
};

export function OrdersPage({ initialStatus }: OrdersPageProps) {
  const { orders, updateOrderStatus, setActiveTab } = useMall();
  const [tab, setTab] = useState<OrderStatus | 'all'>(initialStatus);

  const visibleOrders = tab === 'all' ? orders : orders.filter((o) => o.status === tab);

  return (
    <div className="flex min-h-full flex-col bg-[#F5F6F8] pb-8">
      {/* Status Tabs */}
      <div className="sticky top-0 z-10 grid grid-cols-6 border-b border-slate-100 bg-white px-1 text-[11.5px]">
        {ORDER_TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative py-3 text-center transition-colors ${
                active ? 'font-bold text-[#E12B38]' : 'text-slate-600'
              }`}
            >
              {t.label}
              {active && (
                <span className="absolute right-3 bottom-0 left-3 h-[2px] rounded-full bg-[#E12B38]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Order Cards */}
      {visibleOrders.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
          <Package size={44} className="text-slate-300" strokeWidth={1.3} />
          <p className="mt-3 text-[13px] text-slate-400">当前状态下暂无订单记录</p>
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="mt-4 rounded-full border border-[#E12B38] px-6 py-1.5 text-[12px] font-semibold text-[#E12B38]"
          >
            去首页逛逛
          </button>
        </div>
      ) : (
        <div className="space-y-2.5 p-2.5">
          {visibleOrders.map((order) => {
            const badge = STATUS_BADGE[order.status];
            return (
              <article key={order.id} className="rounded-xl bg-white p-3.5 shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-[11.5px]">
                  <span className="font-mono text-slate-500">{order.id}</span>
                  <span className={`font-bold ${badge.cls}`}>{badge.text}</span>
                </div>

                <div className="mt-2.5 space-y-2.5">
                  {order.items.map((item, idx) => (
                    <div key={`${order.id}-${idx}`} className="flex gap-2.5">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-16 w-16 shrink-0 rounded-lg bg-[#F5F6F8] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="line-clamp-2 text-[12px] font-medium text-slate-800">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-slate-400">
                          {item.color} · {item.size}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[12px]">
                          <span className="font-bold text-slate-800">
                            ¥{item.unitPrice.toFixed(2)}
                          </span>
                          <span className="text-slate-400">× {item.quantity}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {order.trackingNo && (
                  <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-[#F4F6FF] px-2.5 py-1.5 text-[11px] text-[#140B8C]">
                    <Truck size={13} />
                    <span>
                      {order.carrier || '顺丰速运'}单号：{order.trackingNo}
                    </span>
                  </div>
                )}

                {order.status === 'unpaid' && order.expiresAt && (
                  <div className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10.5px] text-amber-800">
                    请于 {order.expiresAt} 前完成支付，超时将自动关闭并释放库存
                  </div>
                )}

                {order.status === 'cancelled' && order.refundReason && (
                  <div className="mt-2 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10.5px] text-slate-500">
                    {order.refundReason}
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <div className="text-[11px] text-slate-500">
                    实付{' '}
                    <span className="text-[14px] font-extrabold text-slate-900">
                      ¥{order.total.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {order.status === 'unpaid' && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'to_ship')}
                        className="rounded-full bg-[#E12B38] px-3.5 py-1 text-[11.5px] font-bold text-white"
                      >
                        立即支付
                      </button>
                    )}
                    {order.status === 'to_ship' && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'to_receive')}
                        className="rounded-full bg-[#140B8C] px-3.5 py-1 text-[11.5px] font-bold text-[#A9F92E]"
                      >
                        模拟商家发货
                      </button>
                    )}
                    {order.status === 'to_receive' && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'completed')}
                        className="rounded-full bg-[#E12B38] px-3.5 py-1 text-[11.5px] font-bold text-white"
                      >
                        确认收货
                      </button>
                    )}
                    {(order.status === 'to_ship' ||
                      order.status === 'to_receive' ||
                      order.status === 'completed') && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'refund')}
                        className="rounded-full border border-slate-200 px-3 py-1 text-[11px] text-slate-600"
                      >
                        申请售后
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
