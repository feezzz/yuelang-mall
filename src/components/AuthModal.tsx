import { useState } from 'react';
import { Lock, Phone, Sparkles, UserRound, Waves, X } from 'lucide-react';
import { useMall } from '../store/MallContext';

export function AuthModal() {
  const { activeModal, setActiveModal, loginCustomer, registerCustomer, demoLoginCustomer } =
    useMall();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (activeModal.type !== 'auth') return null;

  const close = () => setActiveModal({ type: 'none' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginCustomer(phone, password);
      } else {
        await registerCustomer(phone, password, nickname);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await demoLoginCustomer();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[1px] animate-fade-in"
      onClick={close}
    >
      <div
        className="w-full rounded-t-2xl bg-white p-5 pb-6 animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#140B8C] text-[#A9F92E]">
              <Waves size={19} strokeWidth={2.4} />
            </span>
            <div>
              <h3 className="text-[16px] font-black text-slate-900">
                {mode === 'login' ? '登录跃浪体育' : '注册新会员账号'}
              </h3>
              <p className="text-[10.5px] text-slate-400">
                登录后可收藏商品、下单追踪物流与申请售后
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="关闭登录弹窗"
            onClick={close}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        {/* Mode switch */}
        <div className="mt-4 grid grid-cols-2 rounded-xl bg-[#F5F6F8] p-1 text-[12.5px] font-bold">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`rounded-lg py-2 transition-colors ${
              mode === 'login' ? 'bg-white text-[#140B8C] shadow-2xs' : 'text-slate-500'
            }`}
          >
            手机号登录
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`rounded-lg py-2 transition-colors ${
              mode === 'register' ? 'bg-white text-[#140B8C] shadow-2xs' : 'text-slate-500'
            }`}
          >
            新用户注册（赠券）
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-[13px]">
          {mode === 'register' && (
            <div className="flex items-center gap-2 rounded-xl bg-[#F5F6F8] px-3.5 py-2.5">
              <UserRound size={15} className="shrink-0 text-slate-400" />
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="昵称（选填，例如：小鱼泳者）"
                className="w-full bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl bg-[#F5F6F8] px-3.5 py-2.5">
            <Phone size={15} className="shrink-0 text-slate-400" />
            <input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="请输入 11 位手机号"
              className="w-full bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-[#F5F6F8] px-3.5 py-2.5">
            <Lock size={15} className="shrink-0 text-slate-400" />
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入登录密码（至少 6 位）"
              className="w-full bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#140B8C] py-3 text-[13.5px] font-bold text-[#A9F92E] shadow-xs transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {submitting ? '提交中...' : mode === 'login' ? '立即登录' : '注册并自动登录'}
          </button>
        </form>

        <div className="mt-3.5 border-t border-slate-100 pt-3.5">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleDemo()}
            className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#140B8C]/25 bg-[#F4F6FF] py-2.5 text-[12.5px] font-bold text-[#140B8C] transition-colors hover:bg-indigo-100/70"
          >
            <Sparkles size={14} /> 一键登录演示账号（13800136029）
          </button>
          <p className="mt-2 text-center text-[10.5px] text-slate-400">
            每个账号独立隔离收藏、订单、卡券、积分与售后数据
          </p>
        </div>
      </div>
    </div>
  );
}
