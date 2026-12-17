import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Minus, PackageOpen, Plus, Ticket, Trash2 } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useMall } from '../store/MallContext';

export function CartPage() {
  const {
    products,
    getProduct,
    cart,
    member,
    coupons,
    selectedCouponId,
    setSelectedCouponId,
    setActiveTab,
    toggleCartItem,
    toggleAllCart,
    updateCartQty,
    removeCartItem,
    openProductDetail,
    openList,
    openCheckout,
    setActiveModal,
  } = useMall();

  const [couponPickerOpen, setCouponPickerOpen] = useState(false);

  const enriched = cart
    .map((item) => {
      const product = getProduct(item.productId);
      if (!product) return null;
      return { item, product };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (enriched.length === 0) {
    return (
      <div className="flex min-h-full flex-col bg-white">
        {/* Authentic Empty Cart State matching Screenshot 7 */}
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-slate-50 text-slate-300">
            <PackageOpen size={52} strokeWidth={1.3} />
          </div>
          <p className="mt-3 text-[13px] text-slate-400">购物车还是空的，去挑几件专业装备吧</p>
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="mt-5 rounded-full border border-[#E12B38] px-8 py-1.5 text-[13px] font-medium text-[#E12B38] transition-colors hover:bg-[#FFF1F2] active:scale-95"
          >
            去逛逛
          </button>
        </div>

        {/* Helpful recommendations below empty state */}
        <div className="flex-1 bg-[#F5F6F8] px-2.5 pt-4 pb-6">
          <div className="mb-3 text-center text-[12px] font-bold tracking-widest text-slate-500">
            — 猜你喜欢 —
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {products.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const allSelected = enriched.every((e) => e.item.selected);
  const selectedRows = enriched.filter((e) => e.item.selected);
  const selectedCount = selectedRows.reduce((sum, e) => sum + e.item.quantity, 0);
  const rawTotal = Number(
    selectedRows.reduce((sum, e) => sum + e.product.price * e.item.quantity, 0).toFixed(2),
  );
  const memberDiscount = member.isActivated
    ? Number((rawTotal * (1 - member.discountRate)).toFixed(2))
    : 0;

  const unusedCoupons = coupons.filter((c) => !c.used);
  const usableCoupons = [...unusedCoupons]
    .filter((c) => selectedCount > 0 && rawTotal >= c.minSpend)
    .sort((a, b) => b.amount - a.amount);

  const activeCoupon =
    selectedCount === 0 || selectedCouponId === ''
      ? null
      : selectedCouponId
        ? usableCoupons.find((c) => c.id === selectedCouponId) ?? usableCoupons[0] ?? null
        : usableCoupons[0] ?? null;

  const couponDiscount = activeCoupon ? activeCoupon.amount : 0;
  const finalTotal =
    selectedCount > 0
      ? Math.max(0.01, Number((rawTotal - memberDiscount - couponDiscount).toFixed(2)))
      : 0;
  const totalSaved = Number((memberDiscount + couponDiscount).toFixed(2));

  const nextCoupon =
    unusedCoupons
      .filter((c) => c.minSpend > rawTotal)
      .sort((a, b) => a.minSpend - b.minSpend)[0] ?? null;

  return (
    <div className="flex min-h-full flex-col bg-[#F5F6F8]">
      {/* Free shipping / Member promo bar */}
      <div className="flex items-center justify-between bg-[#FFF8EB] px-3.5 py-2 text-[11px] text-amber-900">
        <span>
          {member.isActivated
            ? `跃浪黑金会员专享 95 折，本单会员已省 ¥${memberDiscount.toFixed(2)}`
            : '激活黑金会员立享全场 95 折 + 赠 ¥50 专属满减券'}
        </span>
        {!member.isActivated && (
          <button
            type="button"
            onClick={() => setActiveModal({ type: 'activate' })}
            className="shrink-0 font-bold text-[#E12B38]"
          >
            去激活 &gt;
          </button>
        )}
      </div>

      {/* Cart Items */}
      <div className="flex-1 space-y-2.5 p-2.5 pb-4">
        {enriched.map(({ item, product }) => {
          const unitPrice = member.isActivated ? product.memberPrice : product.price;
          return (
            <div
              key={item.key}
              className="flex items-start gap-2.5 rounded-xl bg-white p-3 shadow-[0_1px_4px_rgba(15,23,42,0.04)]"
            >
              <button
                type="button"
                aria-label={item.selected ? '取消勾选商品' : '勾选商品'}
                onClick={() => toggleCartItem(item.key)}
                className={`mt-7 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                  item.selected
                    ? 'border-[#E12B38] bg-[#E12B38] text-white'
                    : 'border-slate-300 bg-white'
                }`}
              >
                {item.selected && <Check size={12} strokeWidth={3} />}
              </button>

              <button
                type="button"
                onClick={() => openProductDetail(product.id)}
                className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F5F6F8]"
              >
                <img
                  src={product.images[0]}
                  alt={product.shortTitle}
                  className="h-full w-full object-cover"
                />
              </button>

              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openProductDetail(product.id)}
                    className="line-clamp-2 text-left text-[12.5px] font-medium leading-snug text-slate-800"
                  >
                    {product.title}
                  </button>
                  <button
                    type="button"
                    aria-label="删除商品"
                    onClick={() => removeCartItem(item.key)}
                    className="shrink-0 p-1 text-slate-300 transition-colors hover:text-rose-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="mt-1 inline-flex w-fit items-center rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
                  {item.color} · {item.size}
                </div>

                <div className="mt-2.5 flex items-center justify-between">
                  <div className="flex items-baseline text-[#E12B38]">
                    <span className="text-[11px] font-bold">¥</span>
                    <span className="text-[15px] font-extrabold">{unitPrice.toFixed(2)}</span>
                  </div>

                  <div className="flex items-center rounded-full border border-slate-200 bg-slate-50">
                    <button
                      type="button"
                      aria-label="减少数量"
                      onClick={() => updateCartQty(item.key, -1)}
                      className="flex h-6 w-6 items-center justify-center text-slate-600"
                    >
                      <Minus size={11} />
                    </button>
                    <span className="min-w-[24px] text-center text-[12px] font-semibold text-slate-800">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="增加数量"
                      onClick={() => updateCartQty(item.key, 1)}
                      className="flex h-6 w-6 items-center justify-center text-slate-600"
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sticky Bottom Coupon Strip + Checkout Bar (flush right above bottom tab bar) */}
      <div className="sticky bottom-0 z-20 mt-auto bg-white shadow-[0_-2px_10px_rgba(15,23,42,0.06)]">
        {/* Inline Coupon Picker when expanded */}
        {couponPickerOpen && usableCoupons.length > 0 && (
          <div className="border-t border-rose-100 bg-[#FFF9FA] px-3.5 py-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-700">
              <span>选择本单抵扣优惠券</span>
              <button
                type="button"
                onClick={() => setCouponPickerOpen(false)}
                className="text-[10.5px] font-medium text-slate-400"
              >
                收起
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedCouponId('');
                  setCouponPickerOpen(false);
                }}
                className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-colors ${
                  !activeCoupon
                    ? 'bg-slate-800 text-white'
                    : 'border border-slate-200 bg-white text-slate-600'
                }`}
              >
                不使用优惠券
              </button>
              {usableCoupons.map((c) => {
                const picked = activeCoupon?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedCouponId(c.id);
                      setCouponPickerOpen(false);
                    }}
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold transition-colors ${
                      picked
                        ? 'bg-[#E12B38] text-white'
                        : 'border border-rose-200 bg-white text-[#E12B38]'
                    }`}
                  >
                    满{c.minSpend}减¥{c.amount}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Coupon Auto-Apply / Threshold Banner */}
        {selectedCount > 0 && usableCoupons.length > 0 ? (
          <div className="flex items-center justify-between border-t border-rose-100 bg-[#FFF3F4] px-3.5 py-1.5 text-[11px]">
            <div className="flex min-w-0 items-center gap-1.5 font-semibold text-[#C61D2A]">
              <Ticket size={13} className="shrink-0 text-[#E12B38]" />
              <span className="truncate">
                {activeCoupon
                  ? `已自动抵扣：满${activeCoupon.minSpend}减¥${activeCoupon.amount}（${activeCoupon.title}）`
                  : `有 ${usableCoupons.length} 张可用券未选用`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCouponPickerOpen((v) => !v)}
              className="ml-2 flex shrink-0 items-center gap-0.5 font-bold text-[#E12B38]"
            >
              <span>{usableCoupons.length > 1 || !activeCoupon ? '切换' : '选券'}</span>
              {couponPickerOpen ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
            </button>
          </div>
        ) : (
          selectedCount > 0 &&
          nextCoupon && (
            <div className="flex items-center justify-between border-t border-amber-100 bg-[#FFFBF0] px-3.5 py-1.5 text-[11px]">
              <span className="truncate text-amber-900">
                再凑 <strong className="text-[#E12B38]">¥{(nextCoupon.minSpend - rawTotal).toFixed(2)}</strong> 可用满{nextCoupon.minSpend}减¥{nextCoupon.amount}券
              </span>
              <button
                type="button"
                onClick={() =>
                  openList({ title: `满${nextCoupon.minSpend}减¥${nextCoupon.amount} 凑单推荐` })
                }
                className="ml-2 shrink-0 font-bold text-[#E12B38]"
              >
                去凑单 &gt;
              </button>
            </div>
          )
        )}

        {/* Main Total & Submit Row */}
        <div className="flex items-center justify-between border-t border-slate-100 px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => toggleAllCart(!allSelected)}
            className="flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-slate-700"
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                allSelected
                  ? 'border-[#E12B38] bg-[#E12B38] text-white'
                  : 'border-slate-300 bg-white'
              }`}
            >
              {allSelected && <Check size={12} strokeWidth={3} />}
            </span>
            全选
          </button>

          <div className="flex items-center gap-2.5">
            <div className="text-right leading-tight">
              <div className="text-[12px] text-slate-700">
                合计：
                <span className="text-[16px] font-extrabold text-[#E12B38] tabular-nums">
                  ¥{finalTotal.toFixed(2)}
                </span>
              </div>
              {totalSaved > 0 && (
                <div className="text-[9.5px] font-medium text-[#C61D2A]">
                  {memberDiscount > 0 && couponDiscount > 0
                    ? `共省 ¥${totalSaved.toFixed(2)}（会员¥${memberDiscount.toFixed(2)}+券¥${couponDiscount}）`
                    : couponDiscount > 0
                      ? `优惠券已减 ¥${couponDiscount.toFixed(2)}`
                      : `会员已优惠 ¥${memberDiscount.toFixed(2)}`}
                </div>
              )}
            </div>
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={() => openCheckout()}
              className="shrink-0 rounded-full bg-[#E12B38] px-4.5 py-2 text-[13px] font-bold text-white shadow-xs transition-opacity disabled:opacity-40 active:scale-95"
            >
              去结算({selectedCount})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
