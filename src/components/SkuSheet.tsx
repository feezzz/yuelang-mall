import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { useMall } from '../store/MallContext';

export function SkuSheet() {
  const {
    skuSheetProduct,
    skuSheetMode,
    closeSkuSheet,
    addToCart,
    openCheckout,
    member,
  } = useMall();

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (skuSheetProduct) {
      setSelectedColor(skuSheetProduct.sku.colors[0] ?? '');
      setSelectedSize(skuSheetProduct.sku.sizes[0] ?? '');
      setQty(1);
    }
  }, [skuSheetProduct]);

  if (!skuSheetProduct) return null;

  const unitPrice = member.isActivated ? skuSheetProduct.memberPrice : skuSheetProduct.price;

  const handleConfirm = () => {
    if (skuSheetMode === 'buy') {
      const directItem = {
        key: `${skuSheetProduct.id}__${selectedColor}__${selectedSize}`,
        productId: skuSheetProduct.id,
        color: selectedColor,
        size: selectedSize,
        quantity: qty,
        selected: true,
      };
      closeSkuSheet();
      openCheckout([directItem]);
    } else {
      addToCart(skuSheetProduct, selectedColor, selectedSize, qty);
      closeSkuSheet();
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[1px] animate-fade-in"
      onClick={closeSkuSheet}
    >
      <div
        className="w-full rounded-t-2xl bg-white p-4 pb-5 animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top product summary */}
        <div className="flex items-start gap-3">
          <img
            src={skuSheetProduct.images[0]}
            alt={skuSheetProduct.shortTitle}
            className="h-20 w-20 shrink-0 rounded-xl bg-[#F5F6F8] object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-baseline text-[#E12B38]">
                  <span className="text-[12px] font-bold">¥</span>
                  <span className="text-[22px] font-black leading-none">
                    {unitPrice.toFixed(2)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">库存 {skuSheetProduct.stock} 件</p>
              </div>
              <button
                type="button"
                aria-label="关闭规格选择"
                onClick={closeSkuSheet}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-1 truncate text-[11.5px] text-slate-700">
              已选：{selectedColor} / {selectedSize}
            </p>
          </div>
        </div>

        {/* Color options */}
        <div className="mt-4">
          <div className="text-[12px] font-bold text-slate-800">颜色分类</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {skuSheetProduct.sku.colors.map((c) => {
              const active = c === selectedColor;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedColor(c)}
                  className={`rounded-lg px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
                    active
                      ? 'bg-[#FFF1F2] font-bold text-[#E12B38] ring-1 ring-[#E12B38]'
                      : 'bg-[#F5F6F8] text-slate-700'
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>

        {/* Size options */}
        <div className="mt-4">
          <div className="text-[12px] font-bold text-slate-800">尺码 / 规格</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {skuSheetProduct.sku.sizes.map((s) => {
              const active = s === selectedSize;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedSize(s)}
                  className={`rounded-lg px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
                    active
                      ? 'bg-[#FFF1F2] font-bold text-[#E12B38] ring-1 ring-[#E12B38]'
                      : 'bg-[#F5F6F8] text-slate-700'
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quantity */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
          <span className="text-[12px] font-bold text-slate-800">购买数量</span>
          <div className="flex items-center rounded-full border border-slate-200 bg-slate-50">
            <button
              type="button"
              aria-label="减少数量"
              onClick={() => setQty((n) => Math.max(1, n - 1))}
              className="flex h-7 w-7 items-center justify-center text-slate-600"
            >
              <Minus size={12} />
            </button>
            <span className="min-w-[28px] text-center text-[13px] font-bold text-slate-900">
              {qty}
            </span>
            <button
              type="button"
              aria-label="增加数量"
              onClick={() => setQty((n) => Math.min(20, n + 1))}
              className="flex h-7 w-7 items-center justify-center text-slate-600"
            >
              <Plus size={12} />
            </button>
          </div>
        </div>

        {/* CTA Button */}
        <button
          type="button"
          onClick={handleConfirm}
          className={`mt-5 w-full rounded-full py-3 text-[13.5px] font-bold shadow-xs transition-transform active:scale-[0.98] ${
            skuSheetMode === 'buy'
              ? 'bg-[#E12B38] text-white'
              : 'bg-[#140B8C] text-[#A9F92E]'
          }`}
        >
          {skuSheetMode === 'buy'
            ? `立即购买 · ¥${(unitPrice * qty).toFixed(2)}`
            : `确定加入购物车 · ¥${(unitPrice * qty).toFixed(2)}`}
        </button>
      </div>
    </div>
  );
}
