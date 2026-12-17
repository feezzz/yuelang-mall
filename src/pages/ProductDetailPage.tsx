import { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Headset,
  Heart,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useMall } from '../store/MallContext';

interface ProductDetailPageProps {
  productId: string;
}

export function ProductDetailPage({ productId }: ProductDetailPageProps) {
  const {
    products,
    getProduct,
    member,
    favorites,
    toggleFavorite,
    openSkuSheet,
    setActiveTab,
    setActiveModal,
    cartTotalCount,
    openProductDetail,
  } = useMall();

  const product = getProduct(productId) ?? products[0];
  const [imgIdx, setImgIdx] = useState(0);
  const isFav = favorites.includes(product.id);
  const displayPrice = member.isActivated ? product.memberPrice : product.price;
  const related = products.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <div className="flex min-h-full flex-col bg-[#F5F6F8] pb-20">
      {/* Main Product Gallery */}
      <section className="relative bg-white">
        <div className="aspect-square w-full overflow-hidden bg-[#F5F6F8]">
          <img
            src={product.images[imgIdx] ?? product.images[0]}
            alt={product.title}
            className="h-full w-full object-cover"
          />
        </div>
        {product.images.length > 1 && (
          <div className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white">
            {product.images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setImgIdx(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === imgIdx ? 'w-3.5 bg-[#A9F92E]' : 'w-1.5 bg-white/60'
                }`}
                aria-label={`查看第 ${idx + 1} 张商品图`}
              />
            ))}
          </div>
        )}
      </section>

      {/* Price & Title Card */}
      <section className="bg-white px-4 pt-3.5 pb-4">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[13px] font-bold text-[#E12B38]">¥</span>
              <span className="text-[26px] font-black leading-none text-[#E12B38]">
                {displayPrice.toFixed(2)}
              </span>
              <span className="text-[12px] text-slate-400 line-through">
                ¥{product.originalPrice}
              </span>
            </div>
            {member.isActivated ? (
              <span className="mt-1 inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                <Sparkles size={10} /> 已享黑金会员 95 折（原价 ¥{product.price}）
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setActiveModal({ type: 'activate' })}
                className="mt-1.5 flex items-center gap-1 rounded-full bg-[#181A20] px-2.5 py-0.5 text-[10px] font-semibold text-amber-200"
              >
                <Sparkles size={10} /> 激活会员到手仅 ¥{product.memberPrice.toFixed(2)} · 立即开通 &gt;
              </button>
            )}
          </div>
          <span className="text-[11px] text-slate-400">已售 {product.sales}+</span>
        </div>

        <h2 className="mt-3 text-[15px] font-bold leading-snug text-slate-900">
          {product.tag && (
            <span className="mr-1.5 inline-block rounded bg-[#FFF0E5] px-1.5 py-0.5 align-middle text-[10px] font-bold text-[#DF5D1F]">
              {product.tag}
            </span>
          )}
          <span className="align-middle">{product.title}</span>
        </h2>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {product.highlights.map((h) => (
            <span
              key={h}
              className="inline-flex items-center gap-1 rounded-md bg-[#F2F4FF] px-2 py-1 text-[10.5px] font-medium text-[#140B8C]"
            >
              <CheckCircle2 size={11} />
              {h}
            </span>
          ))}
        </div>
      </section>

      {/* SKU & Service Guarantees */}
      <section className="mt-2.5 divide-y divide-slate-100 bg-white px-4">
        <button
          type="button"
          onClick={() => openSkuSheet(product, 'cart')}
          className="flex w-full items-center justify-between py-3.5 text-left text-[12.5px]"
        >
          <div className="flex items-center gap-3">
            <span className="text-slate-400">选择</span>
            <span className="font-medium text-slate-800">
              {product.sku.colors[0]} / {product.sku.sizes[0]}（共 {product.sku.colors.length} 色{' '}
              {product.sku.sizes.length} 码）
            </span>
          </div>
          <ChevronRight size={15} className="text-slate-400" />
        </button>

        <div className="flex items-center gap-3 py-3 text-[12px]">
          <span className="shrink-0 text-slate-400">发货</span>
          <div className="flex items-center gap-1.5 text-slate-700">
            <Truck size={14} className="text-[#140B8C]" />
            <span>成都/重庆/西安三仓就近直发 · 48小时内发货</span>
          </div>
        </div>

        <div className="flex items-center gap-3 py-3 text-[12px]">
          <span className="shrink-0 text-slate-400">保障</span>
          <div className="flex items-center gap-1.5 text-slate-700">
            <ShieldCheck size={14} className="text-emerald-600" />
            <span>官方授权正品 · 7天无理由退换 · 尺码不合免费换</span>
          </div>
        </div>
      </section>

      {/* Fabric & Spec Table */}
      <section className="mt-2.5 bg-white px-4 py-4">
        <h3 className="text-[13.5px] font-bold text-slate-900">产品参数与科技说明</h3>
        <dl className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-100 text-[12px]">
          <div className="grid grid-cols-3 bg-slate-50/70 px-3 py-2">
            <dt className="text-slate-400">品牌</dt>
            <dd className="col-span-2 font-medium text-slate-800">{product.brandName}</dd>
          </div>
          {product.fabricSpecs.map((spec) => (
            <div key={spec.label} className="grid grid-cols-3 px-3 py-2">
              <dt className="text-slate-400">{spec.label}</dt>
              <dd className="col-span-2 text-slate-700">{spec.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Related Recommendations */}
      <section className="mt-2.5 bg-white px-4 py-4">
        <h3 className="text-[13.5px] font-bold text-slate-900">同馆热搭推荐</h3>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {related.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openProductDetail(item.id)}
              className="overflow-hidden rounded-lg border border-slate-100 text-left"
            >
              <div className="aspect-square w-full bg-[#F5F6F8]">
                <img src={item.images[0]} alt={item.shortTitle} className="h-full w-full object-cover" />
              </div>
              <div className="p-2">
                <div className="line-clamp-1 text-[11.5px] font-medium text-slate-800">
                  {item.shortTitle}
                </div>
                <div className="mt-1 text-[13px] font-extrabold text-[#E12B38]">¥{item.price}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Fixed Bottom Action Bar */}
      <div className="sticky bottom-0 z-20 mt-auto flex items-center justify-between gap-2 border-t border-slate-100 bg-white px-3 py-2 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
        <div className="flex items-center gap-3.5 pl-1">
          <button
            type="button"
            onClick={() => setActiveModal({ type: 'service' })}
            className="flex flex-col items-center text-[10px] text-slate-600"
          >
            <Headset size={18} strokeWidth={1.8} />
            <span className="mt-0.5">客服</span>
          </button>
          <button
            type="button"
            onClick={() => toggleFavorite(product.id)}
            className={`flex flex-col items-center text-[10px] ${
              isFav ? 'text-[#E12B38]' : 'text-slate-600'
            }`}
          >
            <Heart size={18} strokeWidth={1.8} className={isFav ? 'fill-current' : ''} />
            <span className="mt-0.5">{isFav ? '已收藏' : '收藏'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cart')}
            className="relative flex flex-col items-center text-[10px] text-slate-600"
          >
            <ShoppingCart size={18} strokeWidth={1.8} />
            <span className="mt-0.5">购物车</span>
            {cartTotalCount > 0 && (
              <span className="absolute -top-1 -right-2 rounded-full bg-[#E12B38] px-1 text-[9px] font-bold text-white">
                {cartTotalCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-1 items-center gap-2">
          <button
            type="button"
            onClick={() => openSkuSheet(product, 'cart')}
            className="flex-1 rounded-full bg-[#140B8C] py-2.5 text-[12.5px] font-bold text-[#A9F92E] transition-transform active:scale-95"
          >
            加入购物车
          </button>
          <button
            type="button"
            onClick={() => openSkuSheet(product, 'buy')}
            className="flex-1 rounded-full bg-[#E12B38] py-2.5 text-[12.5px] font-bold text-white transition-transform active:scale-95"
          >
            立即购买
          </button>
        </div>
      </div>
    </div>
  );
}
