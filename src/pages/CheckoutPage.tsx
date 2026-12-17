import { useState } from 'react';
import { Check, CheckCircle2, MapPin, ShieldCheck, Ticket } from 'lucide-react';
import { useMall } from '../store/MallContext';
import { CartItem, Order } from '../types/mall';

interface CheckoutPageProps {
  directItems?: CartItem[];
}

export function CheckoutPage({ directItems }: CheckoutPageProps) {
  const {
    getProduct,
    cart,
    member,
    coupons,
    selectedCouponId,
    setSelectedCouponId,
    addresses,
    selectedAddressId,
    setSelectedAddressId,
    placeOrder,
    openOrders,
    setActiveTab,
    showToast,
  } = useMall();

  const itemsToBuy = directItems ?? cart.filter((c) => c.selected);

  const enriched = itemsToBuy
    .map((item) => {
      const product = getProduct(item.productId);
      if (!product) return null;
      return { item, product };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = enriched.reduce((sum, e) => sum + e.product.price * e.item.quantity, 0);
  const memberDiscount = member.isActivated
    ? Number((subtotal * (1 - member.discountRate)).toFixed(2))
    : 0;

  const usableCoupons = [...coupons]
    .filter((c) => !c.used && subtotal >= c.minSpend)
    .sort((a, b) => b.amount - a.amount);
  const [remark, setRemark] = useState('');
  const [paySheetOpen, setPaySheetOpen] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const chosenCoupon =
    selectedCouponId === ''
      ? undefined
      : selectedCouponId
        ? usableCoupons.find((c) => c.id === selectedCouponId) ?? usableCoupons[0]
        : usableCoupons[0];
  const couponDiscount = chosenCoupon ? chosenCoupon.amount : 0;
  const payableTotal = Math.max(
    0.01,
    Number((subtotal - memberDiscount - couponDiscount).toFixed(2)),
  );

  if (completedOrder) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center bg-white px-6 py-10 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
          <CheckCircle2 size={42} strokeWidth={2} />
        </div>
        <h2 className="mt-4 text-[20px] font-black text-slate-900">
          {completedOrder.status === 'to_ship' ? '模拟微信支付成功' : '订单已提交（待付款）'}
        </h2>
        <p className="mt-1 text-[12px] text-slate-500">订单号：{completedOrder.id}</p>
        <div className="mt-4 w-full rounded-xl bg-[#F5F6F8] p-4 text-left text-[12px] text-slate-600">
          <div className="flex justify-between">
            <span>实付金额</span>
            <span className="font-bold text-[#E12B38]">¥{completedOrder.total.toFixed(2)}</span>
          </div>
          <div className="mt-1.5 flex justify-between">
            <span>收货人</span>
            <span>
              {completedOrder.address.name} {completedOrder.address.phone}
            </span>
          </div>
          {completedOrder.status === 'to_ship' && (
            <div className="mt-1.5 flex justify-between text-emerald-700">
              <span>本次获赠积分</span>
              <span className="font-bold">+{Math.floor(completedOrder.total / 2)} 积分</span>
            </div>
          )}
        </div>

        <div className="mt-6 flex w-full gap-3">
          <button
            type="button"
            onClick={() => openOrders(completedOrder.status)}
            className="flex-1 rounded-full bg-[#140B8C] py-2.5 text-[13px] font-bold text-[#A9F92E]"
          >
            查看订单
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex-1 rounded-full border border-slate-200 py-2.5 text-[13px] font-semibold text-slate-700"
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  if (enriched.length === 0) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center p-8 text-center">
        <p className="text-[13px] text-slate-500">没有待结算商品</p>
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="mt-4 rounded-full bg-[#E12B38] px-6 py-2 text-[13px] font-bold text-white"
        >
          去挑选商品
        </button>
      </div>
    );
  }

  const handleConfirmPay = async (payImmediately: boolean) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const order = await placeOrder({
        items: itemsToBuy,
        couponId: chosenCoupon?.id,
        remark: remark.trim() || undefined,
        payImmediately,
      });
      if (!order) return;
      setPaySheetOpen(false);
      setCompletedOrder(order);
      showToast(payImmediately ? '支付成功！积分已发放' : '订单已保存至待付款');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-full flex-col bg-[#F5F6F8]">
      {/* Address Selection */}
      <section className="m-2.5 rounded-xl bg-white p-3.5 shadow-2xs">
        <div className="mb-2.5 flex items-center gap-1.5 text-[12px] font-bold text-slate-800">
          <MapPin size={14} className="text-[#E12B38]" />
          <span>选择收货地址</span>
        </div>
        <div className="space-y-2">
          {addresses.map((addr) => {
            const active = addr.id === selectedAddressId;
            return (
              <button
                key={addr.id}
                type="button"
                onClick={() => setSelectedAddressId(addr.id)}
                className={`flex w-full items-start justify-between rounded-lg border p-2.5 text-left transition-colors ${
                  active ? 'border-[#140B8C] bg-[#F5F7FF]' : 'border-slate-100 bg-slate-50/50'
                }`}
              >
                <div className="text-[12px]">
                  <div className="font-bold text-slate-900">
                    {addr.name}{' '}
                    <span className="ml-1 font-normal text-slate-500">{addr.phone}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-600">
                    {addr.region} {addr.detail}
                  </div>
                </div>
                <span
                  className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                    active ? 'bg-[#140B8C] text-white' : 'border border-slate-300'
                  }`}
                >
                  {active && <Check size={10} strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Items Summary */}
      <section className="mx-2.5 rounded-xl bg-white p-3.5 shadow-2xs">
        <div className="mb-2.5 text-[12px] font-bold text-slate-800">跃浪体育官方旗舰仓</div>
        <div className="space-y-3">
          {enriched.map(({ item, product }) => (
            <div key={item.key} className="flex gap-2.5">
              <img
                src={product.images[0]}
                alt={product.shortTitle}
                className="h-16 w-16 shrink-0 rounded-lg bg-[#F5F6F8] object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="line-clamp-2 text-[12px] font-medium text-slate-800">
                  {product.title}
                </div>
                <div className="mt-1 text-[10.5px] text-slate-400">
                  {item.color} · {item.size}
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-[13px] font-extrabold text-[#E12B38]">
                    ¥{product.price.toFixed(2)}
                  </span>
                  <span className="text-[11px] text-slate-500">× {item.quantity}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Coupons & Remark */}
      <section className="m-2.5 space-y-3 rounded-xl bg-white p-3.5 text-[12px] shadow-2xs">
        <div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Ticket size={14} className="text-[#E12B38]" /> 优惠券抵扣
            </span>
            <span className="text-[11px] text-slate-400">
              {usableCoupons.length > 0 ? `${usableCoupons.length} 张可用` : '暂无满足门槛卡券'}
            </span>
          </div>
          {usableCoupons.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCouponId('')}
                className={`rounded-full px-2.5 py-1 text-[11px] ${
                  !chosenCoupon
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                不使用
              </button>
              {usableCoupons.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCouponId(c.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    chosenCoupon?.id === c.id
                      ? 'bg-[#E12B38] text-white'
                      : 'bg-[#FFF1F2] text-[#E12B38]'
                  }`}
                >
                  满{c.minSpend}减¥{c.amount}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 pt-3">
          <label htmlFor="order-remark" className="block font-semibold text-slate-800">
            订单备注（选填）
          </label>
          <input
            id="order-remark"
            type="text"
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            placeholder="例如：俱乐部团购需印队名、或指定快递时间"
            className="mt-1.5 w-full rounded-lg bg-[#F5F6F8] px-3 py-2 text-[12px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5 border-t border-slate-100 pt-3 text-[12px]">
          <div className="flex justify-between text-slate-600">
            <span>商品总额</span>
            <span>¥{subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>运费</span>
            <span className="text-emerald-600">免运费</span>
          </div>
          {memberDiscount > 0 && (
            <div className="flex justify-between text-amber-700">
              <span>黑金会员 95 折</span>
              <span>-¥{memberDiscount.toFixed(2)}</span>
            </div>
          )}
          {couponDiscount > 0 && (
            <div className="flex justify-between text-[#E12B38]">
              <span>优惠券减免</span>
              <span>-¥{couponDiscount.toFixed(2)}</span>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Submit Bar */}
      <div className="sticky bottom-0 z-20 mt-auto flex items-center justify-between border-t border-slate-100 bg-white px-4 py-2.5 shadow-[0_-2px_8px_rgba(0,0,0,0.04)]">
        <div>
          <span className="text-[11px] text-slate-500">实付合计：</span>
          <span className="text-[19px] font-black text-[#E12B38]">¥{payableTotal.toFixed(2)}</span>
        </div>
        <button
          type="button"
          onClick={() => setPaySheetOpen(true)}
          className="rounded-full bg-[#E12B38] px-6 py-2.5 text-[13px] font-bold text-white shadow-xs active:scale-95"
        >
          提交订单
        </button>
      </div>

      {/* Simulated WeChat Pay Bottom Sheet */}
      {paySheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 animate-fade-in">
          <div className="w-full max-w-[390px] rounded-t-2xl bg-white p-5 animate-sheet-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-[14px] font-bold text-slate-900">模拟微信支付收银台</span>
              <button
                type="button"
                onClick={() => setPaySheetOpen(false)}
                className="text-[12px] text-slate-400"
              >
                取消
              </button>
            </div>

            <div className="py-5 text-center">
              <p className="text-[11px] text-slate-500">跃浪体育小程序商城</p>
              <p className="mt-1 text-[32px] font-black text-slate-900">
                ¥{payableTotal.toFixed(2)}
              </p>
              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700">
                <ShieldCheck size={13} /> 演示模式 · 不会产生真实扣款
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => handleConfirmPay(true)}
                className="w-full rounded-full bg-[#07C160] py-3 text-[14px] font-bold text-white shadow-xs active:scale-[0.99]"
              >
                确认模拟微信支付
              </button>
              <button
                type="button"
                onClick={() => handleConfirmPay(false)}
                className="w-full rounded-full bg-slate-100 py-2.5 text-[12.5px] font-semibold text-slate-600"
              >
                暂不支付（测试“待付款”订单流转）
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
