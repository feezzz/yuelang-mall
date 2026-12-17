import { useState } from 'react';
import { CheckCircle2, Crown, Gift, Sparkles, X } from 'lucide-react';
import { useMall } from '../store/MallContext';

export function MemberActivateModal() {
  const { activeModal, setActiveModal, activateMember } = useMall();
  const [phone, setPhone] = useState('13800136029');
  const [nickname, setNickname] = useState('跃浪泳者');

  if (activeModal.type !== 'activate') return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const masked =
      phone.length >= 7 ? `${phone.slice(0, 3)}****${phone.slice(-4)}` : '138****6029';
    activateMember(masked, nickname);
    setActiveModal({ type: 'none' });
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-black/55 animate-fade-in"
      onClick={() => setActiveModal({ type: 'none' })}
    >
      <div
        className="w-full rounded-t-2xl bg-white p-5 animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950">
              <Crown size={16} strokeWidth={2.4} />
            </span>
            <div>
              <h3 className="text-[15px] font-black text-slate-900">激活跃浪黑金会员</h3>
              <p className="text-[10.5px] text-slate-400">0 元免费开通，立即解锁全店专享权益</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="关闭会员激活弹窗"
            onClick={() => setActiveModal({ type: 'none' })}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        {/* Benefits preview */}
        <div className="vip-card-bg mt-4 grid grid-cols-3 gap-2 rounded-xl p-3 text-center text-[#5A3A08]">
          <div>
            <Sparkles size={16} className="mx-auto" />
            <div className="mt-1 text-[12px] font-black">全场95折</div>
            <div className="text-[9.5px] opacity-80">折上叠用卡券</div>
          </div>
          <div>
            <Gift size={16} className="mx-auto" />
            <div className="mt-1 text-[12px] font-black">赠 ¥50 券</div>
            <div className="text-[9.5px] opacity-80">满399立减</div>
          </div>
          <div>
            <CheckCircle2 size={16} className="mx-auto" />
            <div className="mt-1 text-[12px] font-black">送200积分</div>
            <div className="text-[9.5px] opacity-80">可兑防雾喷剂</div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="member-nick" className="block text-[11.5px] font-semibold text-slate-600">
              会员昵称
            </label>
            <input
              id="member-nick"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[#F5F6F8] px-3.5 py-2.5 text-[13px] text-slate-900 focus:ring-2 focus:ring-[#140B8C]/20 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="member-phone" className="block text-[11.5px] font-semibold text-slate-600">
              绑定手机号（模拟微信一键授权）
            </label>
            <input
              id="member-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[#F5F6F8] px-3.5 py-2.5 text-[13px] text-slate-900 focus:ring-2 focus:ring-[#140B8C]/20 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="mt-2 w-full rounded-full bg-[#111216] py-3 text-[14px] font-bold text-amber-200 shadow-sm transition-transform active:scale-[0.98]"
          >
            立即免费激活会员
          </button>
        </form>
      </div>
    </div>
  );
}
