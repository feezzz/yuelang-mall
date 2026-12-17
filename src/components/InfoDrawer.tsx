import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Gift,
  History,
  MapPin,
  Package,
  Phone,
  ShoppingBag,
  Ticket,
  UserRound,
  X,
} from 'lucide-react';
import { STORE_LOCATIONS, SWIM_ARTICLES } from '../data/content';
import { useMall } from '../store/MallContext';
import { PointsMallItem } from '../types/mall';

export function InfoDrawer() {
  const {
    activeModal,
    setActiveModal,
    member,
    coupons,
    pointsItems,
    pointsLogs,
    addresses,
    selectedAddressId,
    setSelectedAddressId,
    openOrders,
    useCouponNow,
    redeemPointsItem,
    applyDistributor,
    updateNickname,
    showToast,
  } = useMall();

  const [distName, setDistName] = useState('');
  const [distPhone, setDistPhone] = useState('');
  const [distTeam, setDistTeam] = useState('');
  const [nickInput, setNickInput] = useState(member.nickname);
  const [articleTab, setArticleTab] = useState<'news' | 'tips'>('news');
  const [pointsTab, setPointsTab] = useState<'mall' | 'logs'>('mall');
  const [confirmItem, setConfirmItem] = useState<PointsMallItem | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemSuccess, setRedeemSuccess] = useState<{
    kind: 'gift' | 'coupon';
    title: string;
    orderId?: string;
  } | null>(null);

  useEffect(() => {
    if (activeModal.type === 'articles') {
      setArticleTab(activeModal.tab);
    }
    if (activeModal.type === 'profile') {
      setNickInput(member.nickname);
    }
    if (activeModal.type === 'points_mall') {
      setConfirmItem(null);
      setRedeemSuccess(null);
    }
  }, [activeModal, member.nickname]);

  const handledTypes = [
    'coupons',
    'points_mall',
    'stores',
    'distributor',
    'invite',
    'profile',
    'articles',
  ];

  if (!handledTypes.includes(activeModal.type)) return null;

  const close = () => setActiveModal({ type: 'none' });

  const getTitle = () => {
    switch (activeModal.type) {
      case 'coupons':
        return '我的卡券';
      case 'points_mall':
        return '积分商城';
      case 'stores':
        return '附近直营门店';
      case 'distributor':
        return '分销员合伙计划';
      case 'invite':
        return '邀请好友有礼';
      case 'profile':
        return '个人信息';
      case 'articles':
        return '游泳资讯与装备小知识';
      default:
        return '';
    }
  };

  const currentArticleTab = articleTab;

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-black/50 animate-fade-in"
      onClick={close}
    >
      <div
        className="flex max-h-[82%] w-full flex-col rounded-t-2xl bg-[#F5F6F8] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between rounded-t-2xl border-b border-slate-100 bg-white px-4 py-3.5">
          <h3 className="text-[15px] font-bold text-slate-900">{getTitle()}</h3>
          <button
            type="button"
            aria-label="关闭弹窗"
            onClick={close}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="no-scrollbar flex-1 overflow-y-auto p-4">
          {/* Coupons */}
          {activeModal.type === 'coupons' && (
            <div className="space-y-2.5">
              {coupons.length === 0 ? (
                <div className="rounded-xl bg-white px-4 py-10 text-center text-[12px] text-slate-400">
                  <Ticket size={32} className="mx-auto mb-2 text-slate-300" />
                  <p>暂无可用优惠券，可通过积分兑换或激活会员领取</p>
                </div>
              ) : (
                coupons.map((c) => (
                  <div
                    key={c.id}
                    className={`flex items-center overflow-hidden rounded-xl bg-white shadow-2xs ${
                      c.used ? 'opacity-55' : ''
                    }`}
                  >
                    <div className="flex w-24 shrink-0 flex-col items-center justify-center bg-gradient-to-b from-[#E12B38] to-[#C61D2A] py-4 text-white">
                      <div className="flex items-baseline">
                        <span className="text-[12px] font-bold">¥</span>
                        <span className="text-[24px] font-black leading-none">{c.amount}</span>
                      </div>
                      <span className="mt-1 text-[9.5px] text-rose-100">满 {c.minSpend} 可用</span>
                    </div>
                    <div className="flex flex-1 items-center justify-between gap-2 px-3.5 py-3">
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-bold text-slate-900">
                          {c.title}
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-slate-500">{c.subtitle}</div>
                        <div className="mt-1 text-[9.5px] text-slate-400">
                          有效期至 {c.expiresAt}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={c.used}
                        onClick={() => useCouponNow(c)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-transform ${
                          c.used
                            ? 'cursor-default bg-slate-100 text-slate-400'
                            : 'bg-[#E12B38] text-white shadow-2xs hover:bg-[#c81f2c] active:scale-95'
                        }`}
                      >
                        {c.used ? '已使用' : '去使用'}
                      </button>
                    </div>
                  </div>
                ))
              )}
              {!member.isActivated && (
                <button
                  type="button"
                  onClick={() => setActiveModal({ type: 'activate' })}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#140B8C] py-3 text-[12.5px] font-bold text-[#A9F92E]"
                >
                  <Ticket size={15} /> 激活黑金会员再领 ¥50 专属满减券
                </button>
              )}
            </div>
          )}

          {/* Points Mall */}
          {activeModal.type === 'points_mall' && (
            <div className="space-y-3">
              {/* Points Balance Header */}
              <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-[#140B8C] to-[#2419C4] px-4 py-3 text-white">
                <div>
                  <div className="text-[11px] text-indigo-200">我的可用积分</div>
                  <div className="text-[24px] font-black text-[#A9F92E] tabular-nums">
                    {member.points}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal({ type: 'checkin' })}
                  className="rounded-full bg-white/15 px-3.5 py-1.5 text-[11.5px] font-bold text-white hover:bg-white/25"
                >
                  签到赚积分
                </button>
              </div>

              {/* Mall vs Logs Tab Bar */}
              <div className="grid grid-cols-2 rounded-xl bg-white p-1 shadow-2xs">
                <button
                  type="button"
                  onClick={() => {
                    setPointsTab('mall');
                    setConfirmItem(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[12px] font-bold transition-colors ${
                    pointsTab === 'mall' ? 'bg-[#140B8C] text-[#A9F92E]' : 'text-slate-500'
                  }`}
                >
                  <Gift size={13} /> 积分好礼 ({pointsItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPointsTab('logs');
                    setConfirmItem(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[12px] font-bold transition-colors ${
                    pointsTab === 'logs' ? 'bg-[#140B8C] text-[#A9F92E]' : 'text-slate-500'
                  }`}
                >
                  <History size={13} /> 积分明细 ({pointsLogs.length})
                </button>
              </div>

              {/* Success Callout after Redemption */}
              {redeemSuccess && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-[12px] text-emerald-900">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-700">
                    <CheckCircle2 size={15} />
                    <span>
                      {redeemSuccess.kind === 'gift'
                        ? `实物礼品「${redeemSuccess.title}」兑换成功！`
                        : `卡券「${redeemSuccess.title}」已存入我的卡包！`}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-emerald-800/80">
                    {redeemSuccess.kind === 'gift'
                      ? `已为您自动生成待发货礼品单（${redeemSuccess.orderId}），商家后台打包发货后可实时追踪物流。`
                      : '下次结算满额将自动为您抵扣，也可以立即前往卡包点击「去使用」。'}
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    {redeemSuccess.kind === 'gift' ? (
                      <button
                        type="button"
                        onClick={() => {
                          close();
                          openOrders('to_ship');
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-[11px] font-bold text-white"
                      >
                        <Package size={12} /> 查看礼品订单 →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveModal({ type: 'coupons' })}
                        className="inline-flex items-center gap-1 rounded-full bg-[#E12B38] px-3.5 py-1.5 text-[11px] font-bold text-white"
                      >
                        <Ticket size={12} /> 去我的卡券使用 →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setRedeemSuccess(null)}
                      className="rounded-full border border-emerald-300 bg-white px-3 py-1.5 text-[11px] font-medium text-emerald-700"
                    >
                      继续逛逛
                    </button>
                  </div>
                </div>
              )}

              {pointsTab === 'mall' ? (
                confirmItem ? (
                  /* Inline Redemption Confirmation + Address Selection */
                  <div className="space-y-3 rounded-xl bg-white p-3.5 shadow-2xs">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <span className="text-[13px] font-bold text-slate-900">确认积分兑换</span>
                      <button
                        type="button"
                        onClick={() => setConfirmItem(null)}
                        className="text-[11px] font-medium text-slate-400 hover:text-slate-600"
                      >
                        返回列表
                      </button>
                    </div>

                    <div className="flex gap-3">
                      <img
                        src={confirmItem.image}
                        alt={confirmItem.title}
                        className="h-16 w-16 shrink-0 rounded-lg bg-[#F5F6F8] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-bold text-slate-900">
                          {confirmItem.title}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-semibold text-[#140B8C]">
                            {confirmItem.itemType === 'gift' ? '实物包邮 · 后台发货' : '电子卡券 · 即时到账'}
                          </span>
                          <span className="text-slate-400">剩余 {confirmItem.stock} 件</span>
                        </div>
                        <div className="mt-1.5 text-[13px] font-black text-[#E12B38]">
                          消耗 {confirmItem.points} 积分
                          <span className="ml-2 text-[10.5px] font-normal text-slate-400">
                            （兑后余 {Math.max(0, member.points - confirmItem.points)} 积分）
                          </span>
                        </div>
                      </div>
                    </div>

                    {confirmItem.itemType === 'gift' && (
                      <div className="border-t border-slate-100 pt-2.5">
                        <div className="mb-2 flex items-center gap-1 text-[11.5px] font-bold text-slate-800">
                          <MapPin size={13} className="text-[#E12B38]" />
                          <span>选择礼品收货地址（免费包邮）</span>
                        </div>
                        <div className="space-y-1.5">
                          {addresses.map((addr) => {
                            const active = addr.id === selectedAddressId;
                            return (
                              <button
                                key={addr.id}
                                type="button"
                                onClick={() => setSelectedAddressId(addr.id)}
                                className={`flex w-full items-start justify-between rounded-lg border p-2 text-left text-[11px] ${
                                  active
                                    ? 'border-[#140B8C] bg-[#F4F6FF]'
                                    : 'border-slate-100 bg-slate-50/70'
                                }`}
                              >
                                <div>
                                  <div className="font-bold text-slate-900">
                                    {addr.name}{' '}
                                    <span className="ml-1 font-normal text-slate-500">
                                      {addr.phone}
                                    </span>
                                  </div>
                                  <div className="mt-0.5 text-slate-600">
                                    {addr.region} {addr.detail}
                                  </div>
                                </div>
                                <span
                                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                                    active ? 'bg-[#140B8C] text-white' : 'border border-slate-300'
                                  }`}
                                >
                                  {active && <Check size={10} strokeWidth={3} />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        disabled={redeeming}
                        onClick={() => setConfirmItem(null)}
                        className="flex-1 rounded-full border border-slate-200 py-2.5 text-[12px] font-semibold text-slate-600"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        disabled={redeeming}
                        onClick={async () => {
                          if (redeeming) return;
                          setRedeeming(true);
                          try {
                            const addr = addresses.find((a) => a.id === selectedAddressId);
                            const res = await redeemPointsItem(confirmItem.id, addr);
                            if (res.ok) {
                              setRedeemSuccess({
                                kind: res.kind ?? confirmItem.itemType,
                                title: confirmItem.title,
                                orderId: res.orderId,
                              });
                              setConfirmItem(null);
                            }
                          } finally {
                            setRedeeming(false);
                          }
                        }}
                        className="flex-[1.6] rounded-full bg-[#E12B38] py-2.5 text-[12.5px] font-bold text-white shadow-xs disabled:opacity-50"
                      >
                        {redeeming
                          ? '兑换处理中...'
                          : `确认消耗 ${confirmItem.points} 积分兑换`}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {pointsItems.map((item) => {
                      const outOfStock = item.stock <= 0;
                      const notEnough = member.points < item.points;
                      const disabled = outOfStock || notEnough;
                      return (
                        <div key={item.id} className="overflow-hidden rounded-xl bg-white shadow-2xs">
                          <div className="relative aspect-[4/3] w-full bg-[#F5F6F8]">
                            <img
                              src={item.image}
                              alt={item.title}
                              className={`h-full w-full object-cover ${outOfStock ? 'opacity-50 grayscale' : ''}`}
                            />
                            <span className="absolute top-1.5 left-1.5 rounded bg-[#140B8C] px-1.5 py-0.5 text-[9px] font-bold text-[#A9F92E]">
                              {item.tag}
                            </span>
                            <span className="absolute top-1.5 right-1.5 rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                              {item.itemType === 'coupon' ? `满减¥${item.couponAmount}` : '实物包邮'}
                            </span>
                          </div>
                          <div className="p-2.5">
                            <div className="line-clamp-2 min-h-[30px] text-[11.5px] font-semibold text-slate-800">
                              {item.title}
                            </div>
                            <div className="mt-1 flex items-center justify-between text-[9.5px] text-slate-400">
                              <span>{outOfStock ? '已兑完' : `剩余 ${item.stock} 件`}</span>
                              <span>已兑 {item.redeemedCount}</span>
                            </div>
                            <div className="mt-2 flex items-center justify-between gap-1">
                              <span className="text-[12.5px] font-black text-[#E12B38] tabular-nums">
                                {item.points} 积分
                              </span>
                              <button
                                type="button"
                                disabled={disabled}
                                onClick={() => {
                                  setRedeemSuccess(null);
                                  setConfirmItem(item);
                                }}
                                className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition-transform ${
                                  disabled
                                    ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                                    : 'bg-[#E12B38] text-white active:scale-95'
                                }`}
                              >
                                {outOfStock
                                  ? '已兑完'
                                  : notEnough
                                    ? `差${item.points - member.points}分`
                                    : '立即兑换'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                /* Points Logs & Redemption History */
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        openOrders('all');
                      }}
                      className="flex-1 rounded-xl bg-white px-3 py-2 text-[11.5px] font-semibold text-[#140B8C] shadow-2xs"
                    >
                      查看礼品发货订单 →
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModal({ type: 'coupons' })}
                      className="flex-1 rounded-xl bg-white px-3 py-2 text-[11.5px] font-semibold text-[#E12B38] shadow-2xs"
                    >
                      查看已兑卡券 →
                    </button>
                  </div>

                  {pointsLogs.length === 0 ? (
                    <div className="rounded-xl bg-white py-10 text-center text-[12px] text-slate-400">
                      暂无积分收支明细，去每日签到或购物即可赚取积分
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 rounded-xl bg-white shadow-2xs">
                      {pointsLogs.map((log) => (
                        <div
                          key={log.id}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="text-[12px] font-medium text-slate-800">
                              {log.reason}
                            </div>
                            <div className="mt-0.5 text-[10px] text-slate-400">{log.createdAt}</div>
                          </div>
                          <span
                            className={`shrink-0 text-[13.5px] font-black tabular-nums ${
                              log.delta >= 0 ? 'text-emerald-600' : 'text-[#E12B38]'
                            }`}
                          >
                            {log.delta >= 0 ? `+${log.delta}` : log.delta}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Nearby Stores */}
          {activeModal.type === 'stores' && (
            <div className="space-y-2.5">
              {STORE_LOCATIONS.map((s) => (
                <div key={s.id} className="rounded-xl bg-white p-3.5 shadow-2xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[13.5px] font-bold text-slate-900">{s.name}</div>
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                        <MapPin size={12} className="shrink-0 text-[#E12B38]" />
                        <span>{s.address}</span>
                      </div>
                      <div className="mt-1 text-[10.5px] text-slate-400">营业时间：{s.hours}</div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#EEF1FF] px-2 py-0.5 text-[10px] font-bold text-[#140B8C]">
                      {s.distance}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {s.services.map((srv) => (
                      <span
                        key={srv}
                        className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600"
                      >
                        {srv}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => showToast(`已拨打门店电话：${s.phone}`)}
                      className="flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-[11px] font-medium text-slate-700"
                    >
                      <Phone size={11} /> 致电门店
                    </button>
                    <button
                      type="button"
                      onClick={() => showToast(`已打开导航前往「${s.name}」`)}
                      className="rounded-full bg-[#140B8C] px-3.5 py-1 text-[11px] font-bold text-[#A9F92E]"
                    >
                      到店试穿导航
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Distributor Application */}
          {activeModal.type === 'distributor' && (
            <div>
              {member.isDistributor ? (
                <div className="rounded-xl bg-white p-5 text-center shadow-2xs">
                  <CheckCircle2 size={42} className="mx-auto text-emerald-500" />
                  <h4 className="mt-2.5 text-[16px] font-black text-slate-900">
                    您已是跃浪认证分销员
                  </h4>
                  <p className="mt-1 text-[12px] text-slate-500">
                    分享任意商品给泳友或家长下单，即享 8% 现金返佣，月结直达微信零钱。
                  </p>
                  <button
                    type="button"
                    onClick={() => showToast('专属分销海报链接已复制')}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#140B8C] px-6 py-2.5 text-[12.5px] font-bold text-[#A9F92E]"
                  >
                    <Copy size={14} /> 复制专属推广链接
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    applyDistributor(distName, distPhone, distTeam);
                  }}
                  className="space-y-3 rounded-xl bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-[12px] text-amber-900">
                    <Coins size={18} className="shrink-0 text-amber-600" />
                    <span>适合游泳教练、俱乐部领队与泳友达人，0 囤货轻松赚取 8% 推广返佣。</span>
                  </div>
                  <input
                    required
                    type="text"
                    value={distName}
                    onChange={(e) => setDistName(e.target.value)}
                    placeholder="您的姓名 / 教练称呼"
                    className="w-full rounded-xl bg-[#F5F6F8] px-3.5 py-2.5 text-[12.5px] focus:outline-none"
                  />
                  <input
                    required
                    type="tel"
                    value={distPhone}
                    onChange={(e) => setDistPhone(e.target.value)}
                    placeholder="联系电话"
                    className="w-full rounded-xl bg-[#F5F6F8] px-3.5 py-2.5 text-[12.5px] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={distTeam}
                    onChange={(e) => setDistTeam(e.target.value)}
                    placeholder="所属泳馆 / 俱乐部（选填）"
                    className="w-full rounded-xl bg-[#F5F6F8] px-3.5 py-2.5 text-[12.5px] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-full bg-[#E12B38] py-3 text-[13.5px] font-bold text-white"
                  >
                    提交分销员申请
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Invite & Earn */}
          {activeModal.type === 'invite' && (
            <div className="rounded-xl bg-white p-5 text-center shadow-2xs">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF1F2] text-[#E12B38]">
                <Gift size={28} />
              </div>
              <h4 className="mt-3 text-[17px] font-black text-slate-900">邀请泳友注册，双方各得 ¥30</h4>
              <p className="mt-1.5 text-[12px] leading-relaxed text-slate-500">
                好友通过您的专属邀请码进入跃浪体育小程序并激活会员，您与好友均可立即获得满 260 减 30 元装备专享券。
              </p>
              <div className="mt-4 rounded-xl border border-dashed border-[#140B8C]/40 bg-[#F4F6FF] py-3">
                <div className="text-[10px] text-slate-500">我的专属邀请码</div>
                <div className="mt-0.5 font-mono text-[20px] font-black tracking-widest text-[#140B8C]">
                  YUELANG-2026
                </div>
              </div>
              <button
                type="button"
                onClick={() => showToast('邀请口令已复制，可转发至微信好友/泳队群')}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#E12B38] py-3 text-[13.5px] font-bold text-white"
              >
                <Copy size={15} /> 一键复制邀请口令
              </button>
            </div>
          )}

          {/* Profile */}
          {activeModal.type === 'profile' && (
            <div className="space-y-3 rounded-xl bg-white p-4 shadow-2xs">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF1FF] text-[#140B8C]">
                  <UserRound size={24} />
                </div>
                <div>
                  <div className="text-[14px] font-bold text-slate-900">{member.nickname}</div>
                  <div className="text-[11px] text-slate-400">
                    {member.isActivated ? `${member.levelName} · ${member.phone}` : '未激活会员'}
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="edit-nick" className="block text-[11.5px] font-semibold text-slate-600">
                  修改昵称
                </label>
                <input
                  id="edit-nick"
                  type="text"
                  value={nickInput}
                  onChange={(e) => setNickInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl bg-[#F5F6F8] px-3.5 py-2.5 text-[13px] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  updateNickname(nickInput);
                  close();
                }}
                className="w-full rounded-full bg-[#140B8C] py-2.5 text-[13px] font-bold text-[#A9F92E]"
              >
                保存资料
              </button>
            </div>
          )}

          {/* Swim News & Gear Tips */}
          {activeModal.type === 'articles' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 rounded-xl bg-white p-1">
                <button
                  type="button"
                  onClick={() => setArticleTab('news')}
                  className={`rounded-lg py-2 text-[12px] font-bold ${
                    currentArticleTab === 'news'
                      ? 'bg-[#140B8C] text-[#A9F92E]'
                      : 'text-slate-500'
                  }`}
                >
                  游泳资讯
                </button>
                <button
                  type="button"
                  onClick={() => setArticleTab('tips')}
                  className={`rounded-lg py-2 text-[12px] font-bold ${
                    currentArticleTab === 'tips'
                      ? 'bg-[#140B8C] text-[#A9F92E]'
                      : 'text-slate-500'
                  }`}
                >
                  装备小知识
                </button>
              </div>

              {(currentArticleTab === 'news' ? SWIM_ARTICLES.news : SWIM_ARTICLES.tips).map(
                (art) => (
                  <article key={art.id} className="rounded-xl bg-white p-3.5 shadow-2xs">
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="rounded bg-[#EEF1FF] px-1.5 py-0.5 font-semibold text-[#140B8C]">
                        {art.date}
                      </span>
                      <span className="flex items-center gap-1">
                        <ShoppingBag size={10} /> {art.reads} 阅读
                      </span>
                    </div>
                    <h4 className="mt-2 text-[13.5px] font-bold leading-snug text-slate-900">
                      {art.title}
                    </h4>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-600">
                      {art.summary}
                    </p>
                  </article>
                ),
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
