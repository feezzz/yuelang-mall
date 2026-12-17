import { Check, Minus, PackageOpen, Plus, Trash2 } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useMall } from '../store/MallContext';

export function CartPage() {
  const {
    products,
    getProduct,
    cart,
    member,
    setActiveTab,
    toggleCartItem,
    toggleAllCart,
    updateCartQty,
    removeCartItem,
    openProductDetail,
    openCheckout,
    setActiveModal,
  } = useMall();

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
  const rawTotal = selectedRows.reduce((sum, e) => sum + e.product.price * e.item.quantity, 0);
  const finalTotal = member.isActivated
    ? Number((rawTotal * member.discountRate).toFixed(2))
    : rawTotal;
  const savedAmount = Number((rawTotal - finalTotal).toFixed(2));

  return (
    <div className="flex min-h-full flex-col bg-[#F5F6F8] pb-20">
      {/* Free shipping / Member promo bar */}
      <div className="flex items-center justify-between bg-[#FFF8EB] px-3.5 py-2 text-[11px] text-amber-900">
        <span>
          {member.isActivated
            ? `跃浪黑金会员专享 95 折，当前已省 ¥${savedAmount.toFixed(2)}`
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
      <div className="space-y-2.5 p-2.5">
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

      {/* Sticky Bottom Checkout Bar */}
      <div className="sticky bottom-0 mt-auto flex items-center justify-between border-t border-slate-100 bg-white px-3.5 py-2.5 shadow-[0_-2px_8px_rgba(0,0,0,0.04)]">
        <button
          type="button"
          onClick={() => toggleAllCart(!allSelected)}
          className="flex items-center gap-2 text-[12px] font-medium text-slate-700"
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

        <div className="flex items-center gap-3">
          <div className="text-right leading-tight">
            <div className="text-[12px] text-slate-700">
              合计：
              <span className="text-[16px] font-extrabold text-[#E12B38]">
                ¥{finalTotal.toFixed(2)}
              </span>
            </div>
            {savedAmount > 0 && (
              <div className="text-[9.5px] text-amber-700">会员已优惠 ¥{savedAmount.toFixed(2)}</div>
            )}
          </div>
          <button
            type="button"
            disabled={selectedCount === 0}
            onClick={() => openCheckout()}
            className="rounded-full bg-[#E12B38] px-5 py-2 text-[13px] font-bold text-white shadow-xs transition-opacity disabled:opacity-40"
          >
            去结算({selectedCount})
          </button>
        </div>
      </div>
    </div>
  );
}
