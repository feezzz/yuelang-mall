import { useState } from 'react';
import { CheckCircle2, QrCode, Users, X } from 'lucide-react';
import { useMall } from '../store/MallContext';

export function GroupBuyModal() {
  const { activeModal, setActiveModal, submitGroupBuyLead } = useMall();
  const [orgName, setOrgName] = useState('');
  const [contact, setContact] = useState('');
  const [quantity, setQuantity] = useState('20-50 套');
  const [submitted, setSubmitted] = useState(false);

  if (activeModal.type !== 'groupbuy') return null;

  const handleClose = () => {
    setSubmitted(false);
    setActiveModal({ type: 'none' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await submitGroupBuyLead(orgName, contact, quantity);
    if (ok) setSubmitted(true);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-black/55 animate-fade-in"
      onClick={handleClose}
    >
      <div
        className="w-full rounded-t-2xl bg-white p-5 animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#140B8C] text-[#A9F92E]">
              <Users size={16} />
            </span>
            <div>
              <h3 className="text-[15px] font-black text-slate-900">俱乐部 / 长训队 团购定制</h3>
              <p className="text-[10.5px] text-slate-400">全案设计 · 印字/队徽定制 · 72小时极速打样</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="关闭团购定制弹窗"
            onClick={handleClose}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center">
            <CheckCircle2 size={44} className="mx-auto text-emerald-500" />
            <h4 className="mt-3 text-[16px] font-bold text-slate-900">团购定制意向已提交</h4>
            <p className="mt-1 text-[12px] text-slate-500">
              企业微信大客户顾问将在 2 小时内联系您发送专属阶梯报价单。
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-5 rounded-full bg-[#140B8C] px-8 py-2.5 text-[13px] font-bold text-[#A9F92E]"
            >
              知道了
            </button>
          </div>
        ) : (
          <>
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-[#F4F6FF] p-3">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white text-[#140B8C] shadow-xs">
                <QrCode size={46} strokeWidth={1.6} />
              </div>
              <div className="text-[11.5px] leading-relaxed text-slate-600">
                <div className="font-bold text-[#140B8C]">企业微信团采专属通道</div>
                <p>支持 Speedo / ZOKE / 跃浪自有品牌队服全案定制，15 套起享 6.8 折起团购价。</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <input
                required
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="俱乐部 / 学校 / 泳队名称"
                className="w-full rounded-xl bg-[#F5F6F8] px-3.5 py-2.5 text-[12.5px] text-slate-900 focus:outline-none"
              />
              <input
                required
                type="tel"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="联系人手机号 / 微信号"
                className="w-full rounded-xl bg-[#F5F6F8] px-3.5 py-2.5 text-[12.5px] text-slate-900 focus:outline-none"
              />
              <div className="flex gap-2">
                {['15-20 套', '20-50 套', '50 套以上'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setQuantity(opt)}
                    className={`flex-1 rounded-lg py-2 text-[11.5px] font-semibold ${
                      quantity === opt
                        ? 'bg-[#140B8C] text-[#A9F92E]'
                        : 'bg-[#F5F6F8] text-slate-600'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[#E12B38] py-3 text-[13.5px] font-bold text-white shadow-xs active:scale-[0.98]"
              >
                提交定制需求，获取报价单
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
