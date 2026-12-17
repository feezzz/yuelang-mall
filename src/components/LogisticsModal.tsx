import { CheckCircle2, Copy, MapPin, Package, Truck, X } from 'lucide-react';
import { useMall } from '../store/MallContext';

const PROGRESS_STEPS = [
  { key: 'shipped', label: '已揽件', codes: ['shipped', 'in_transit', 'out_for_delivery', 'signed'] },
  { key: 'in_transit', label: '运输中', codes: ['in_transit', 'out_for_delivery', 'signed'] },
  { key: 'out_for_delivery', label: '派送中', codes: ['out_for_delivery', 'signed'] },
  { key: 'signed', label: '已签收', codes: ['signed'] },
];

export function LogisticsModal() {
  const { activeModal, setActiveModal, orders, showToast } = useMall();

  if (activeModal.type !== 'logistics') return null;

  const order = orders.find((o) => o.id === activeModal.orderId);
  const close = () => setActiveModal({ type: 'none' });

  if (!order) return null;

  const logs = order.logistics ?? [];
  const latestCode = logs[0]?.statusCode || 'ordered';

  const copyTracking = () => {
    if (!order.trackingNo) return;
    void navigator.clipboard?.writeText(order.trackingNo);
    showToast(`已复制运单号：${order.trackingNo}`);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-black/55 animate-fade-in"
      onClick={close}
    >
      <div
        className="flex max-h-[84%] w-full flex-col rounded-t-2xl bg-[#F5F6F8] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between rounded-t-2xl bg-[#140B8C] px-4 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <Truck size={18} className="text-[#A9F92E]" />
            <div>
              <h3 className="text-[14.5px] font-bold">货物流转与实时物流轨迹</h3>
              <p className="font-mono text-[10.5px] text-indigo-200">订单号：{order.id}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="关闭物流弹窗"
            onClick={close}
            className="rounded-full p-1 text-white/80 hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>

        <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-3.5">
          {/* Carrier & Tracking Card */}
          <div className="rounded-xl bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF1FF] text-[#140B8C]">
                  <Package size={16} />
                </span>
                <div>
                  <div className="text-[13px] font-bold text-slate-900">
                    {order.carrier || '直营仓配货中'}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    {order.trackingNo ? `运单号：${order.trackingNo}` : '商家打包完成后自动生成运单号'}
                  </div>
                </div>
              </div>
              {order.trackingNo && (
                <button
                  type="button"
                  onClick={copyTracking}
                  className="inline-flex items-center gap-1 rounded-full bg-[#F4F6FF] px-2.5 py-1 text-[11px] font-bold text-[#140B8C]"
                >
                  <Copy size={11} /> 复制
                </button>
              )}
            </div>

            {/* 4-Stage Horizontal Cargo Progress */}
            <div className="mt-4 grid grid-cols-4 gap-1 border-t border-slate-100 pt-3.5 text-center">
              {PROGRESS_STEPS.map((st, idx) => {
                const reached =
                  st.codes.includes(latestCode) ||
                  (order.status === 'completed' && idx <= 3);
                return (
                  <div key={st.key} className="relative flex flex-col items-center">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                        reached
                          ? 'bg-[#140B8C] text-[#A9F92E]'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {reached ? <CheckCircle2 size={12} /> : idx + 1}
                    </span>
                    <span
                      className={`mt-1 text-[10.5px] font-semibold ${
                        reached ? 'text-[#140B8C]' : 'text-slate-400'
                      }`}
                    >
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Receiver Address */}
          <div className="flex items-start gap-2 rounded-xl bg-white px-3.5 py-2.5 text-[11.5px] text-slate-600 shadow-2xs">
            <MapPin size={14} className="mt-0.5 shrink-0 text-[#E12B38]" />
            <div>
              <span className="font-bold text-slate-800">{order.address.name}</span>{' '}
              <span>{order.address.phone}</span>
              <div className="mt-0.5 text-slate-500">
                {order.address.region} {order.address.detail}
              </div>
            </div>
          </div>

          {/* Vertical Reverse-Chronological Timeline */}
          <div className="rounded-xl bg-white p-4 shadow-2xs">
            <div className="mb-3 text-[12.5px] font-bold text-slate-800">详细流转节点</div>
            {logs.length === 0 ? (
              <p className="py-6 text-center text-[12px] text-slate-400">暂无物流流转记录</p>
            ) : (
              <ol className="relative space-y-4 border-l-2 border-slate-100 pl-4">
                {logs.map((node, idx) => {
                  const isLatest = idx === 0;
                  return (
                    <li key={node.id} className="relative">
                      <span
                        className={`absolute -left-[22px] top-1 h-3 w-3 rounded-full border-2 border-white ${
                          isLatest
                            ? 'bg-[#E12B38] ring-4 ring-rose-100'
                            : 'bg-slate-300'
                        }`}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[12.5px] font-bold ${
                            isLatest ? 'text-slate-900' : 'text-slate-600'
                          }`}
                        >
                          {node.title}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-slate-400">
                          {node.createdAt}
                        </span>
                      </div>
                      {node.location && (
                        <div className="mt-0.5 text-[10.5px] font-medium text-[#140B8C]">
                          {node.location}
                        </div>
                      )}
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-500">
                        {node.description}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
