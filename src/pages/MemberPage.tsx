import {
  ChevronRight,
  ClipboardCheck,
  Coins,
  Gem,
  Gift,
  Heart,
  IdCard,
  LogOut,
  Package,
  RotateCcw,
  ShoppingBag,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import { useMall } from '../store/MallContext';
import { OrderStatus } from '../types/mall';

export function MemberPage() {
  const {
    isLoggedIn,
    logoutCustomer,
    member,
    coupons,
    favorites,
    orders,
    openOrders,
    setActiveModal,
  } = useMall();

  const availableCoupons = coupons.filter((c) => !c.used).length;

  const countByStatus = (status: OrderStatus) => orders.filter((o) => o.status === status).length;

  const orderShortcuts: { status: OrderStatus; label: string; icon: typeof Wallet }[] = [
    { status: 'unpaid', label: '待付款', icon: Wallet },
    { status: 'to_ship', label: '待发货', icon: Package },
    { status: 'to_receive', label: '待收货', icon: Truck },
    { status: 'completed', label: '已完成', icon: ClipboardCheck },
    { status: 'refund', label: '退款/售后', icon: RotateCcw },
  ];

  const menuItems = [
    {
      label: '我的收藏',
      icon: Heart,
      iconColor: 'text-[#E12B38]',
      sub: `${favorites.length} 件装备`,
      onClick: () => setActiveModal({ type: 'favorites' }),
    },
    {
      label: member.isDistributor ? '分销员中心（已开通）' : '申请成为分销员',
      icon: Coins,
      iconColor: 'text-amber-500',
      badge: member.isDistributor ? '返佣8%' : undefined,
      onClick: () => setActiveModal({ type: 'distributor' }),
    },
    {
      label: '个人信息',
      icon: IdCard,
      iconColor: 'text-slate-600',
      onClick: () => setActiveModal({ type: 'profile' }),
    },
    {
      label: '附近门店',
      icon: Store,
      iconColor: 'text-slate-600',
      sub: '4家直营馆',
      onClick: () => setActiveModal({ type: 'stores' }),
    },
    {
      label: '邀请有礼',
      icon: Gift,
      iconColor: 'text-slate-600',
      sub: '各得¥30券',
      onClick: () => setActiveModal({ type: 'invite' }),
    },
    {
      label: '积分商城',
      icon: ShoppingBag,
      iconColor: 'text-slate-600',
      sub: `${member.points} 积分可用`,
      onClick: () => setActiveModal({ type: 'points_mall' }),
    },
  ];

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-20">
      {/* Dark Charcoal Top Profile Card */}
      <section className="member-header-bg px-4 pt-5 pb-12 text-white">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <button
              type="button"
              onClick={() =>
                setActiveModal(isLoggedIn ? { type: 'profile' } : { type: 'auth' })
              }
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-white/25 bg-gradient-to-br from-sky-100 to-indigo-200 text-[22px] font-black text-[#140B8C] shadow-md"
            >
              {isLoggedIn ? member.nickname.slice(0, 1) : '泳'}
            </button>

            <div className="min-w-0 flex-1">
              {isLoggedIn ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[17px] font-bold">{member.nickname}</span>
                    <span className="shrink-0 rounded-full bg-amber-300/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 ring-1 ring-amber-300/40">
                      {member.levelName}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    {member.phone || '已登录'} ·{' '}
                    {member.isActivated ? '全场购物享 95 折' : '激活黑金会员享 95 折'}
                  </p>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveModal({ type: 'auth' })}
                  className="text-left"
                >
                  <div className="text-[18px] font-semibold tracking-wide text-white">注册 / 登录</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    登录后同步收藏、订单物流与专属卡券
                  </div>
                </button>
              )}
            </div>
          </div>

          {isLoggedIn && (
            <button
              type="button"
              onClick={logoutCustomer}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-medium text-slate-200 hover:bg-white/20"
            >
              <LogOut size={12} /> 退出
            </button>
          )}
        </div>
      </section>

      {/* Gold VIP Banner + Coupons / Points / Favorites Card */}
      <section className="relative -mt-7 px-3">
        <div className="overflow-hidden rounded-xl bg-white shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
          <button
            type="button"
            onClick={() => {
              if (!isLoggedIn) {
                setActiveModal({ type: 'auth' });
              } else {
                setActiveModal(member.isActivated ? { type: 'coupons' } : { type: 'activate' });
              }
            }}
            className="vip-card-bg flex w-full items-center justify-between px-4 py-3 text-left"
          >
            <div className="flex items-center gap-2">
              <Gem size={17} className="text-[#784A0A]" strokeWidth={2.2} />
              <span className="text-[13px] font-semibold text-[#5A3A08]">
                {member.isActivated
                  ? '黑金会员权益已生效 · 全场95折 + 生日礼'
                  : '加入会员，享更多专属权益'}
              </span>
            </div>
            <span className="flex items-center gap-1 text-[12px] font-bold text-[#5A3A08]">
              {member.isActivated ? '查看' : '加入'}
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#5A3A08] text-amber-100">
                <ChevronRight size={11} strokeWidth={3} />
              </span>
            </span>
          </button>

          <div className="grid grid-cols-3 divide-x divide-slate-100 py-3.5">
            <button
              type="button"
              onClick={() => setActiveModal({ type: 'coupons' })}
              className="flex flex-col items-center transition-colors hover:bg-slate-50"
            >
              <span className="text-[19px] font-extrabold text-slate-900">{availableCoupons}</span>
              <span className="mt-0.5 text-[11px] text-slate-500">我的卡券</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal({ type: 'points_mall' })}
              className="flex flex-col items-center transition-colors hover:bg-slate-50"
            >
              <span className="text-[19px] font-extrabold text-slate-900">{member.points}</span>
              <span className="mt-0.5 text-[11px] text-slate-500">积分</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal({ type: 'favorites' })}
              className="flex flex-col items-center transition-colors hover:bg-slate-50"
            >
              <span className="text-[19px] font-extrabold text-slate-900">{favorites.length}</span>
              <span className="mt-0.5 text-[11px] text-slate-500">我的收藏</span>
            </button>
          </div>
        </div>
      </section>

      {/* Order Status Card */}
      <section className="mt-3 px-3">
        <div className="rounded-xl bg-white px-4 py-3.5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
          <button
            type="button"
            onClick={() => openOrders('all')}
            className="flex w-full items-center justify-between border-b border-slate-100 pb-3 text-[13.5px] font-semibold text-slate-800"
          >
            <span>查看全部订单</span>
            <ChevronRight size={16} className="text-slate-400" />
          </button>

          <div className="mt-3.5 grid grid-cols-5">
            {orderShortcuts.map(({ status, label, icon: Icon }) => {
              const count = countByStatus(status);
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => openOrders(status)}
                  className="flex flex-col items-center gap-1.5 transition-transform active:scale-95"
                >
                  <span className="relative text-slate-700">
                    <Icon size={21} strokeWidth={1.7} />
                    {count > 0 && (
                      <span className="absolute -top-1.5 -right-2 flex min-w-[15px] items-center justify-center rounded-full bg-[#E12B38] px-1 text-[9px] font-bold text-white">
                        {count}
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] text-slate-600">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Feature Service Menu List */}
      <section className="mt-3 px-3">
        <div className="divide-y divide-slate-100 rounded-xl bg-white px-4 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
          {menuItems.map(({ label, icon: Icon, iconColor, badge, sub, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className="flex w-full items-center justify-between py-3.5 text-left transition-colors active:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <Icon size={19} className={iconColor} strokeWidth={1.8} />
                <span className="text-[13.5px] font-medium text-slate-800">{label}</span>
                {badge && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800">
                    {badge}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {sub && <span className="text-[11px] text-slate-400">{sub}</span>}
                <ChevronRight size={15} className="text-slate-300" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
