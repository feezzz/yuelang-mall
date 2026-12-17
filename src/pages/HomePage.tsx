import { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarCheck2,
  ChevronRight,
  Gift,
  Lightbulb,
  Play,
  QrCode,
  Search,
  Truck,
  Waves,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { IpBadge } from '../components/IpBadge';
import { ProductCard } from '../components/ProductCard';
import { HOME_SHELVES, IP_COLLECTIONS } from '../data/categories';
import { COMPANY_HONORS } from '../data/content';
import { useMall } from '../store/MallContext';

export function HomePage() {
  const {
    brands,
    banners,
    products,
    openList,
    openProductDetail,
    openOrders,
    setActiveModal,
    member,
  } = useMall();

  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (banners.length === 0) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  const currentSlide = banners[slideIdx % Math.max(1, banners.length)] ?? banners[0];
  const recommendedProducts = products.filter((p) => p.isRecommended);

  const quickEntries = [
    {
      label: '每日签到',
      icon: CalendarCheck2,
      badge: member.checkedInToday ? undefined : '+20',
      onClick: () => setActiveModal({ type: 'checkin' }),
    },
    {
      label: '积分兑换',
      icon: Gift,
      onClick: () => setActiveModal({ type: 'points_mall' }),
    },
    {
      label: '待收快递',
      icon: Truck,
      onClick: () => openOrders('to_receive'),
    },
    {
      label: '游泳资讯',
      icon: Waves,
      onClick: () => setActiveModal({ type: 'articles', tab: 'news' }),
    },
    {
      label: '装备小知识',
      icon: Lightbulb,
      onClick: () => setActiveModal({ type: 'articles', tab: 'tips' }),
    },
  ];

  return (
    <div className="pb-6">
      {/* Subtle quick search strip */}
      <div className="bg-white px-3 pt-1.5 pb-2">
        <button
          type="button"
          onClick={() => openList({ title: '全部商品' })}
          className="flex w-full items-center gap-2 rounded-full bg-[#F3F4F6] px-3.5 py-1.5 text-left text-[12px] text-slate-400 transition-colors hover:bg-slate-200/70"
        >
          <Search size={14} className="shrink-0 text-slate-400" />
          <span className="truncate">搜速比涛鲨鱼皮、洲克脚蹼、起水棉服、匹克球...</span>
        </button>
      </div>

      {/* Hero Carousel Banner (Screenshot 1) */}
      <section aria-label="主推活动轮播" className="relative overflow-hidden bg-slate-900">
        <button
          type="button"
          onClick={() => openList(currentSlide.filter)}
          className="relative block aspect-[3/3.45] w-full overflow-hidden text-left focus:outline-none"
        >
          <img
            src={currentSlide.image}
            alt={currentSlide.headline}
            className="h-full w-full object-cover object-center transition-all duration-500"
          />
          {/* Top readability scrim + editorial headline */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-slate-950/65 via-slate-900/25 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent" />

          <div className="absolute inset-x-0 top-0 px-4 pt-3.5 text-center">
            <div className="mb-2 flex items-center justify-between">
              <span className="rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white backdrop-blur-xs">
                {currentSlide.brandBadge}
              </span>
              <span className="rounded-full bg-[#A9F92E] px-2.5 py-0.5 text-[10px] font-extrabold text-[#110870]">
                {currentSlide.ctaLabel} →
              </span>
            </div>
            <h2
              className="text-[30px] font-black tracking-wide text-white"
              style={{
                textShadow: '0 3px 12px rgba(10, 24, 96, 0.7), 0 0 2px rgba(20, 11, 140, 0.9)',
              }}
            >
              {currentSlide.headline}
            </h2>
            <p className="mt-1 inline-block rounded-full bg-sky-500/85 px-3.5 py-0.5 text-[12px] font-bold text-white shadow-xs backdrop-blur-xs">
              {currentSlide.subheadline}
            </p>
          </div>
        </button>

        {/* Carousel dots */}
        <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5">
          {banners.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`切换到第 ${idx + 1} 张海报`}
              onClick={() => setSlideIdx(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === slideIdx % Math.max(1, banners.length) ? 'w-4 bg-[#E12B38]' : 'w-1.5 bg-white/75'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Brand Hall — 品牌馆 (Screenshot 1) */}
      <section className="bg-[#140B8C] px-2.5 pt-3 pb-3.5">
        <div className="mb-2.5 flex items-center justify-center gap-2">
          <span className="h-[1px] w-7 bg-[#A9F92E]/40" aria-hidden="true" />
          <h2 className="text-[16px] font-black tracking-[0.14em] text-[#A9F92E]">品牌馆</h2>
          <span className="h-[1px] w-7 bg-[#A9F92E]/40" aria-hidden="true" />
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {brands.map((brand) => (
            <button
              key={brand.id}
              type="button"
              onClick={() => openList({ title: `${brand.cnName}品牌馆`, brandId: brand.id })}
              className="flex h-12 items-center justify-center rounded-lg bg-white px-1 shadow-xs transition-transform hover:brightness-95 active:scale-95"
              title={brand.cnName}
            >
              <BrandLogo brand={brand} />
            </button>
          ))}
        </div>
      </section>

      {/* 5-Icon Quick Navigation Row (Screenshot 2) */}
      <section className="grid grid-cols-5 bg-white px-2 py-3.5">
        {quickEntries.map(({ label, icon: Icon, badge, onClick }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className="flex flex-col items-center gap-1.5 transition-transform active:scale-95"
          >
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#111216] text-white shadow-xs">
              <Icon size={18} strokeWidth={2.1} />
              {badge && (
                <span className="absolute -top-1 -right-2 rounded-full bg-[#E12B38] px-1 py-[1px] text-[8px] font-bold text-white">
                  {badge}
                </span>
              )}
            </span>
            <span className="text-[11px] font-medium text-slate-700">{label}</span>
          </button>
        ))}
      </section>

      {/* Dual Promo Cards: 新品专区 & 清仓专区 (Screenshot 2) */}
      <section className="grid grid-cols-2 gap-2.5 bg-white px-3 pt-0.5 pb-3">
        <button
          type="button"
          onClick={() => openList({ title: '2026 新品专区', onlyNew: true })}
          className="new-zone-bg relative overflow-hidden rounded-xl px-3 py-3 text-center transition-transform active:scale-[0.98]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-2 -bottom-3 text-[44px] font-black leading-none text-[#140B8C]/10 select-none"
          >
            NEW
          </span>
          <div className="text-[20px] font-black tracking-wide text-[#140B8C]">新品专区</div>
          <div className="mx-auto mt-1.5 inline-block rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#140B8C]">
            2026 新品等你来体验
          </div>
          <div className="mt-1.5 flex items-center justify-center gap-0.5 text-[10px] font-bold text-[#140B8C]">
            <span>立即抢购</span>
            <Play size={9} className="fill-current" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => openList({ title: '清仓特惠专区', onlyClearance: true })}
          className="clearance-zone-bg relative overflow-hidden rounded-xl px-3 py-3 text-center transition-transform active:scale-[0.98]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-1 -bottom-3 text-[42px] font-black leading-none text-white/10 select-none"
          >
            SALE
          </span>
          <div className="text-[20px] font-black tracking-wide text-[#A9F92E]">清仓专区</div>
          <div className="mx-auto mt-1.5 inline-block rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-[#140B8C]">
            超低折扣 售完即止
          </div>
          <div className="mt-1.5 flex items-center justify-center gap-0.5 text-[10px] font-bold text-[#A9F92E]">
            <span>立即抢购</span>
            <Play size={9} className="fill-current" />
          </div>
        </button>
      </section>

      {/* Wide Promo Banner: 洲克保暖裤 (Screenshot 2) */}
      <section className="px-0 pb-2">
        <button
          type="button"
          onClick={() => openProductDetail('p-warmpants-01')}
          className="relative block h-36 w-full overflow-hidden bg-[#0E275A] text-left"
        >
          <img
            src="/images/promo-warmpants.jpg"
            alt="洲克保暖裤专题"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A1E47]/90 via-[#0A1E47]/65 to-transparent" />
          <div className="absolute inset-y-0 left-0 flex flex-col justify-center px-4">
            <span className="text-[10px] font-bold tracking-[0.2em] text-sky-200">ZOKE 洲克</span>
            <div className="mt-0.5 text-[17px] font-black leading-snug text-[#A9F92E]">
              游泳保暖就穿
            </div>
            <div className="text-[19px] font-black leading-tight text-white">
              洲克<span className="text-rose-400">「保暖裤」</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[9px] font-medium text-sky-100/90">
              <span className="rounded bg-white/15 px-1.5 py-0.5">瞬吸水分</span>
              <span className="rounded bg-white/15 px-1.5 py-0.5">上身即暖</span>
              <span className="rounded bg-white/15 px-1.5 py-0.5">防风锁温</span>
            </div>
          </div>
        </button>
      </section>

      {/* 热销IP Section (Screenshot 2) */}
      <section className="bg-white pb-3">
        <div className="relative flex items-center justify-between overflow-hidden bg-gradient-to-r from-[#C8EBFF] via-[#DDF3FF] to-[#CBEAFF] px-3.5 py-2">
          <span className="rounded-full bg-white px-4 py-1 text-[13px] font-black tracking-wide text-slate-900 shadow-xs">
            热销IP
          </span>
          <button
            type="button"
            onClick={() => openList({ title: '热销 IP 联名专区' })}
            className="flex items-center text-[11px] font-semibold text-sky-900/80"
          >
            全部系列 <ChevronRight size={13} />
          </button>
        </div>

        <div className="grid grid-cols-5 gap-y-3 px-2 pt-3">
          {IP_COLLECTIONS.map((ip) => (
            <button
              key={ip.id}
              type="button"
              onClick={() => openList({ title: `${ip.name} · 联名专区`, ipId: ip.id })}
              className="flex flex-col items-center gap-1.5"
            >
              <IpBadge ip={ip} />
              <span className="max-w-[66px] truncate text-[10px] font-medium text-slate-700">
                {ip.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Audience & Racing Category Shelves (Screenshots 2 & 3) */}
      <section className="mt-2 space-y-2">
        {HOME_SHELVES.map((shelf) => {
          const isFourCol = shelf.items.length === 4;
          return (
            <div key={shelf.id} className="bg-white pb-3">
              <button
                type="button"
                onClick={() => openList({ title: shelf.title, categoryGroup: shelf.id })}
                className="shelf-header-bg flex w-full items-center justify-center py-2"
              >
                <span className="text-[16px] font-black tracking-[0.14em] text-[#A9F92E]">
                  {shelf.title}
                </span>
              </button>

              <div
                className={`mt-2.5 grid gap-2 px-2.5 ${
                  isFourCol ? 'grid-cols-4' : 'grid-cols-5 gap-1.5'
                }`}
              >
                {shelf.items.map((item) => (
                  <button
                    key={`${shelf.id}-${item.label}`}
                    type="button"
                    onClick={() =>
                      openList({
                        title: item.isAll ? shelf.title : `${shelf.title} · ${item.label}`,
                        categoryGroup: shelf.id,
                        subCategory: item.isAll ? undefined : item.subCategory,
                      })
                    }
                    className="flex flex-col items-center transition-transform active:scale-95"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#F5F6F8] p-1">
                      <img
                        src={item.image}
                        alt={item.label}
                        loading="lazy"
                        className="h-full w-full rounded-md object-cover"
                      />
                      {item.isAll && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#140B8C]/65 p-1 text-center">
                          <span className="text-[10px] font-black text-[#A9F92E]">极速流光</span>
                          <span className="mt-0.5 rounded bg-white/90 px-1.5 py-0.5 text-[8px] font-extrabold text-[#140B8C]">
                            ALL 全部
                          </span>
                        </div>
                      )}
                    </div>
                    <span className="mt-1.5 truncate text-[10.5px] font-medium text-slate-700">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* JOOLA Pickleball Promo Banner (Screenshot 4) */}
      <section className="mt-2.5 px-0">
        <button
          type="button"
          onClick={() => openList({ title: 'JOOLA 优拉 · 匹克球馆', categoryGroup: 'pickleball' })}
          className="relative block h-28 w-full overflow-hidden bg-slate-950 text-center"
        >
          <img
            src="/images/promo-pickleball.jpg"
            alt="JOOLA优拉匹克球"
            className="h-full w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 px-4">
            <span className="text-[22px] font-black tracking-[0.1em] text-white drop-shadow-sm">
              JOOLA 优拉 · 匹克球
            </span>
            <span className="mt-1 rounded-full border border-white/40 bg-black/30 px-3 py-0.5 text-[10px] font-semibold text-[#A9F92E]">
              专业碳纤维球拍与球馆装备 →
            </span>
          </div>
        </button>
      </section>

      {/* Product Recommendations — 商品推荐 (Screenshot 4) */}
      <section className="mt-3 px-2.5">
        <div className="py-2 text-center">
          <h2 className="text-[20px] font-extrabold tracking-[0.14em] text-slate-800">商品推荐</h2>
          <p className="mt-0.5 text-[9px] font-semibold tracking-[0.22em] text-slate-400">
            — PRODUCT RECOMMEND —
          </p>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2.5">
          {recommendedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <button
          type="button"
          onClick={() => openList({ title: '全部精选商品' })}
          className="mt-3 flex w-full items-center justify-center gap-1 rounded-full border border-slate-200 bg-white py-2.5 text-[12px] font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          查看全部 {products.length} 款在售商品 <ChevronRight size={14} />
        </button>
      </section>

      {/* B2B Club / Swim Team Group Buy Banner (Screenshot 5) */}
      <section className="mt-4 bg-[#140B8C] px-4 py-4 text-white">
        <div className="mb-2 flex items-center justify-center gap-1.5 text-[13px] font-black tracking-wider text-white">
          <span>全案设计</span>
          <span className="text-[#A9F92E]">▶▶</span>
        </div>

        <button
          type="button"
          onClick={() => setActiveModal({ type: 'groupbuy' })}
          className="flex w-full items-center justify-between rounded-xl bg-white/8 px-3.5 py-3 text-left ring-1 ring-white/15 transition-colors hover:bg-white/12"
        >
          <div>
            <div className="text-[19px] font-black leading-snug tracking-wide">俱乐部/长训队</div>
            <div className="text-[19px] font-black leading-snug tracking-wide text-[#A9F92E]">
              团购 / 定制
            </div>
            <span className="mt-1.5 inline-block rounded-full bg-[#A9F92E] px-2.5 py-0.5 text-[10px] font-extrabold text-[#140B8C]">
              点击获取团购报价方案
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex flex-col items-center text-[11px] font-black leading-tight text-[#A9F92E]">
              <span>联</span>
              <span>系</span>
              <span>我</span>
              <span>们</span>
            </div>
            <div className="flex h-20 w-20 flex-col items-center justify-center rounded-lg bg-white p-1.5 text-slate-900 shadow-md">
              <QrCode size={54} strokeWidth={1.6} />
              <span className="mt-0.5 text-[8px] font-bold text-[#140B8C]">企微专属顾问</span>
            </div>
          </div>
        </button>
      </section>

      {/* Company Profile & Honors — 公司简介 & 公司荣誉 (Screenshot 5) */}
      <section className="bg-white px-4 pt-6 pb-6">
        <div className="text-center">
          <h2 className="text-[20px] font-extrabold tracking-[0.14em] text-slate-800">公司简介</h2>
          <p className="mt-0.5 text-[9px] font-semibold tracking-[0.22em] text-slate-400">
            — COMPANY PROFILE —
          </p>
        </div>

        <div className="mt-4 space-y-4 text-[12px] leading-relaxed text-slate-600">
          <div>
            <h3 className="text-[14px] font-black text-[#140B8C]">专注29年</h3>
            <p className="mt-1">
              跃浪体育深耕水运动领域，布局成都、重庆、西安三大直营运营中心，是专业从事泳装、水运动训练器材、匹克球装备与体育文化传播的大型集成供应商。
            </p>
          </div>
          <div>
            <h3 className="text-[14px] font-black text-[#140B8C]">全方位助力游泳事业的发展</h3>
            <p className="mt-1">
              集产品企划、队服定制、市场营销与场馆服务为一体，是 Speedo、arena、安踏、李宁、洲克、范德安、SWANS、JOOLA 等国内外知名品牌核心授权经销商，提供鲨鱼皮竞赛服、防雾泳镜与专业打腿脚蹼全链条配装。
            </p>
          </div>
          <div>
            <h3 className="text-[14px] font-black text-[#140B8C]">货品结构丰富</h3>
            <p className="mt-1">
              代理十余个国际国内一线专业与时尚泳装品牌，并拥有高抗氯常训自有品牌系列，覆盖少儿启蒙、体校常训、成人健身与俱乐部团采全场景。
            </p>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-center gap-3">
            <span className="h-[1px] flex-1 bg-slate-200" />
            <span className="text-[13px] font-bold tracking-widest text-slate-700">公司荣誉</span>
            <span className="h-[1px] flex-1 bg-slate-200" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {COMPANY_HONORS.map((honor) => (
              <div
                key={honor.title}
                className="rounded-lg bg-gradient-to-b from-[#140B8C] to-[#0D0660] p-2.5 text-center text-white"
              >
                <div className="text-[14px] font-black text-[#A9F92E]">{honor.year}</div>
                <div className="mt-1 text-[10px] font-bold leading-snug">{honor.title}</div>
                <div className="mt-0.5 text-[9px] text-indigo-200">{honor.sub}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
          <BookOpen size={11} />
          <span>跃浪体育 · 正品授权 · 7天无理由退换</span>
        </div>
      </section>
    </div>
  );
}
