import { ShoppingCart } from 'lucide-react';
import { useMall } from '../store/MallContext';
import { Product } from '../types/mall';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

export function ProductCard({ product, compact = false }: ProductCardProps) {
  const { openProductDetail, openSkuSheet, member } = useMall();

  const displayPrice = member.isActivated ? product.memberPrice : product.price;
  const [intPart, decPart] = displayPrice.toFixed(2).split('.');

  return (
    <article
      className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition-transform active:scale-[0.985]"
    >
      <button
        type="button"
        onClick={() => openProductDetail(product.id)}
        className="relative aspect-square w-full overflow-hidden bg-[#F5F6F8] text-left focus:outline-none"
      >
        <img
          src={product.images[0]}
          alt={product.shortTitle}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute top-1.5 left-1.5 rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white backdrop-blur-[2px]">
          {product.brandName}
        </span>
        {product.isClearance && (
          <span className="absolute right-1.5 bottom-1.5 rounded bg-[#140B8C] px-1.5 py-0.5 text-[9px] font-bold text-[#A9F92E]">
            清仓直降
          </span>
        )}
      </button>

      <div className={`flex flex-1 flex-col justify-between ${compact ? 'p-2' : 'p-2.5'}`}>
        <button
          type="button"
          onClick={() => openProductDetail(product.id)}
          className="text-left focus:outline-none"
        >
          <div className="line-clamp-2 min-h-[32px] text-[12px] leading-[1.35] font-medium text-slate-800">
            {product.tag && (
              <span className="mr-1 inline-block rounded bg-[#FFF0E5] px-1 py-0.5 align-middle text-[9px] font-bold text-[#DF5D1F]">
                {product.tag}
              </span>
            )}
            <span className="align-middle">{compact ? product.shortTitle : product.title}</span>
          </div>
        </button>

        <div className="mt-2 flex items-end justify-between gap-1">
          <div className="leading-none">
            <div className="flex items-baseline text-[#E12B38]">
              <span className="text-[11px] font-bold">¥</span>
              <span className={compact ? 'text-[15px] font-extrabold' : 'text-[17px] font-extrabold'}>
                {intPart}
              </span>
              <span className="text-[10px] font-bold">.{decPart}</span>
            </div>
            {member.isActivated ? (
              <span className="mt-0.5 inline-block rounded bg-amber-100 px-1 py-0.5 text-[8px] font-bold text-amber-900">
                会员95折
              </span>
            ) : (
              <span className="mt-0.5 block text-[10px] text-slate-400 line-through">
                ¥{product.originalPrice}
              </span>
            )}
          </div>

          <button
            type="button"
            aria-label={`将${product.shortTitle}加入购物车`}
            onClick={(e) => {
              e.stopPropagation();
              openSkuSheet(product, 'cart');
            }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E12B38] text-white shadow-xs transition-transform hover:bg-[#c81f2c] active:scale-90"
          >
            <ShoppingCart size={14} strokeWidth={2.4} />
          </button>
        </div>
      </div>
    </article>
  );
}
