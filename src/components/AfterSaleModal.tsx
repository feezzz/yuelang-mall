import { useState } from 'react';
import { CheckCircle2, RotateCcw, ShieldCheck, Truck, X } from 'lucide-react';
import { useMall } from '../store/MallContext';
import { AfterSaleType } from '../types/mall';

const AFTER_SALE_REASONS = [
  '尺码偏大/偏小，需要退换',
  '买错颜色/泳镜度数',
  '商品与预期不符 / 不想要了',
  '商品存在做工瑕疵或破损',
  '仓库发错款式或少发配件',
];

const TYPE_OPTIONS: { id: AfterSaleType; label: string; desc: string }[] = [
  { id: 'refund_only', label: '仅退款', desc: '未发货或已协商无需退货' },
  { id: 'return_refund', label: '退货退款', desc: '已收到货，寄回商品后原路退款' },
  { id: 'exchange', label: '免费换尺码', desc: '寄回原码，仓库优先补发新码' },
];

const STATUS_META: Record<string, { label: string; cls: string }> = {
  pending: { label: '待商家审核', cls: 'bg-amber-50 text-amber-700' },
  approved_wait_return: { label: '商家已同意 · 请寄回商品', cls: 'bg-indigo-50 text-[#140B8C]' },
  buyer_returned: { label: '已寄回 · 待商家验货退款', cls: 'bg-sky-50 text-sky-700' },
  completed: { label: '售后已办结', cls: 'bg-emerald-50 text-emerald-700' },
  rejected: { label: '商家已驳回', cls: 'bg-rose-50 text-rose-700' },
  cancelled: { label: '已撤销申请', cls: 'bg-slate-100 text-slate-500' },
};

export function AfterSaleModal() {
  const {
    activeModal,
    setActiveModal,
    orders,
    createAfterSale,
    submitReturnShip,
    cancelAfterSale,
  } = useMall();

  const [type, setType] = useState<AfterSaleType>('return_refund');
  const [reason, setReason] = useState(AFTER_SALE_REASONS[0]);
  const [description, setDescription] = useState('');
  const [returnCarrier, setReturnCarrier] = useState('顺丰速运');
  const [returnTrackingNo, setReturnTrackingNo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (activeModal.type !== 'after_sale') return null;

  const order = orders.find((o) => o.id === activeModal.orderId);
  const close = () => setActiveModal({ type: 'none' });
  if (!order) return null;

  const ticket = order.afterSale;
  const hasActiveOrFinishedTicket =
    ticket && ticket.status !== 'cancelled' && ticket.status !== 'rejected';

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const ok = await createAfterSale({
        orderId: order.id,
        type,
        reason,
        description,
      });
      if (ok) {
        setDescription('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnShip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;
    setSubmitting(true);
    try {
      const ok = await submitReturnShip(ticket.id, returnCarrier, returnTrackingNo);
      if (ok) setReturnTrackingNo('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-black/55 animate-fade-in"
      onClick={close}
    >
      <div
        className="flex max-h-[86%] w-full flex-col rounded-t-2xl bg-[#F5F6F8] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between rounded-t-2xl border-b border-slate-100 bg-white px-4 py-3.5">
          <div className="flex items-center gap-2">
            <RotateCcw size={16} className="text-[#E12B38]" />
            <h3 className="text-[15px] font-bold text-slate-900">
              {hasActiveOrFinishedTicket ? '售后工单进度详情' : '申请售后服务'}
            </h3>
          </div>
          <button
            type="button"
            aria-label="关闭售后弹窗"
            onClick={close}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-3.5">
          {/* Order brief */}
          <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 text-[11.5px] shadow-2xs">
            <span className="font-mono text-slate-500">订单号：{order.id}</span>
            <span className="font-extrabold text-[#E12B38]">可退 ¥{order.total.toFixed(2)}</span>
          </div>

          {hasActiveOrFinishedTicket && ticket ? (
            <>
              {/* Active Ticket Status & Progress */}
              <div className="rounded-xl bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-slate-400">工单号：{ticket.id}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      STATUS_META[ticket.status]?.cls || 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {STATUS_META[ticket.status]?.label || ticket.status}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-[12px] text-slate-700">
                  <div>
                    <span className="text-slate-400">售后类型：</span>
                    <strong>
                      {ticket.type === 'refund_only'
                        ? '仅退款'
                        : ticket.type === 'exchange'
                          ? '免费换尺码'
                          : '退货退款'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400">申请原因：</span>
                    {ticket.reason}
                  </div>
                  {ticket.description && (
                    <div>
                      <span className="text-slate-400">补充说明：</span>
                      {ticket.description}
                    </div>
                  )}
                </div>

                {ticket.merchantReply && (
                  <div className="mt-3 rounded-lg bg-[#F4F6FF] p-3 text-[11.5px] leading-relaxed text-[#140B8C]">
                    <div className="font-bold">商家审核回复：</div>
                    <p className="mt-0.5">{ticket.merchantReply}</p>
                  </div>
                )}

                {ticket.returnTrackingNo && (
                  <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-2 text-[11.5px] font-semibold text-sky-800">
                    <Truck size={14} /> 已寄回：{ticket.returnCarrier} · {ticket.returnTrackingNo}
                  </div>
                )}

                {/* Action: Buyer submits return courier info */}
                {ticket.status === 'approved_wait_return' && (
                  <form
                    onSubmit={handleReturnShip}
                    className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5 text-[12px]"
                  >
                    <div className="font-bold text-slate-900">填写退货寄回物流单号</div>
                    <select
                      value={returnCarrier}
                      onChange={(e) => setReturnCarrier(e.target.value)}
                      className="w-full rounded-lg bg-[#F5F6F8] px-3 py-2 focus:outline-none"
                    >
                      <option value="顺丰速运">顺丰速运</option>
                      <option value="中通快递">中通快递</option>
                      <option value="京东物流">京东物流</option>
                      <option value="圆通速递">圆通速递</option>
                    </select>
                    <input
                      required
                      type="text"
                      value={returnTrackingNo}
                      onChange={(e) => setReturnTrackingNo(e.target.value)}
                      placeholder="请输入寄回快递单号（如 SF1689...）"
                      className="w-full rounded-lg bg-[#F5F6F8] px-3 py-2 font-mono focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-full bg-[#140B8C] py-2.5 text-[12.5px] font-bold text-[#A9F92E]"
                    >
                      {submitting ? '提交中...' : '确认提交寄回物流单号'}
                    </button>
                  </form>
                )}

                {ticket.status === 'pending' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={async () => {
                      setSubmitting(true);
                      try {
                        const ok = await cancelAfterSale(ticket.id);
                        if (ok) close();
                      } finally {
                        setSubmitting(false);
                      }
                    }}
                    className="mt-4 w-full rounded-full border border-slate-200 py-2 text-[12px] font-semibold text-slate-600 disabled:opacity-50"
                  >
                    {submitting ? '撤销中...' : '撤销售后申请'}
                  </button>
                )}

                {ticket.status === 'completed' && (
                  <div className="mt-3 flex items-center gap-1.5 text-[12px] font-bold text-emerald-600">
                    <CheckCircle2 size={15} /> 本次售后已处理完成
                  </div>
                )}
              </div>
            </>
          ) : (
            <form onSubmit={handleApply} className="space-y-3 rounded-xl bg-white p-4 shadow-2xs">
              <div>
                <div className="mb-2 text-[12px] font-bold text-slate-800">1. 选择售后类型</div>
                <div className="space-y-1.5">
                  {TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setType(opt.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left ${
                        type === opt.id
                          ? 'border-[#E12B38] bg-[#FFF1F2]'
                          : 'border-slate-100 bg-[#F8F9FB]'
                      }`}
                    >
                      <div>
                        <div className="text-[12.5px] font-bold text-slate-900">{opt.label}</div>
                        <div className="text-[10.5px] text-slate-500">{opt.desc}</div>
                      </div>
                      <span
                        className={`h-4 w-4 rounded-full border-2 ${
                          type === opt.id
                            ? 'border-[#E12B38] bg-[#E12B38]'
                            : 'border-slate-300 bg-white'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-bold text-slate-800">
                  2. 选择申请原因
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-xl bg-[#F5F6F8] px-3 py-2.5 text-[12.5px] text-slate-800 focus:outline-none"
                >
                  {AFTER_SALE_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-bold text-slate-800">
                  3. 问题描述 / 期望更换尺码（选填）
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="例如：孩子试穿 140cm 偏紧，希望免费更换 150cm 尺码"
                  className="w-full rounded-xl bg-[#F5F6F8] px-3 py-2 text-[12px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 text-[10.5px] text-slate-400">
                <ShieldCheck size={13} className="text-emerald-600" />
                <span>提交后商家运营后台实时受理，退换无忧</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-[#E12B38] py-3 text-[13.5px] font-bold text-white shadow-xs disabled:opacity-60"
              >
                {submitting ? '提交中...' : '提交售后申请'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
