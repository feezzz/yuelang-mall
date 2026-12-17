import { useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { IpBadge } from '../components/IpBadge';
import { CATEGORY_SIDEBAR, HOME_SHELVES, IP_COLLECTIONS } from '../data/categories';
import { useMall } from '../store/MallContext';

export function CategoryPage() {
  const { brands, products, openList, openProductDetail } = useMall();
  const [selectedId, setSelectedId] = useState<string>('new');
  const [searchText, setSearchText] = useState('');

  const activeCategory = CATEGORY_SIDEBAR.find((c) => c.id === selectedId) ?? CATEGORY_SIDEBAR[0];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    openList({
      title: searchText.trim() ? `搜索：${searchText.trim()}` : '全部商品',
      keyword: searchText.trim() || undefined,
    });
  };

  const renderRightContent = () => {
    if (activeCategory.type === 'new') {
      const newProducts = products.filter((p) => p.isNew);
      return (
        <div className="space-y-5">
          <div>
            <button
              type="button"
              onClick={() => openList({ title: '新品上新', onlyNew: true })}
              className="flex w-full items-center justify-between py-1 text-[13px] font-bold text-slate-800"
            >
              <span>新品上新</span>
              <ChevronRight size={15} className="text-slate-400" />
            </button>
            <div className="mt-2 grid grid-cols-3 gap-2.5">
              {newProducts.slice(0, 6).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => openProductDetail(p.id)}
                  className="flex flex-col items-center text-center transition-transform active:scale-95"
                >
                  <div className="aspect-square w-full overflow-hidden rounded-lg bg-[#F5F6F8]">
                    <img
                      src={p.images[0]}
                      alt={p.shortTitle}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span className="mt-1.5 line-clamp-2 text-[10.5px] leading-tight text-slate-600">
                    {p.shortTitle}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => openList({ title: '热销IP联名系列' })}
              className="flex w-full items-center justify-between py-1 text-[13px] font-bold text-slate-800"
            >
              <span>热销IP</span>
              <ChevronRight size={15} className="text-slate-400" />
            </button>
            <div className="mt-2.5 grid grid-cols-3 gap-x-2 gap-y-3.5">
              {IP_COLLECTIONS.map((ip) => (
                <button
                  key={ip.id}
                  type="button"
                  onClick={() => openList({ title: `${ip.name}系列`, ipId: ip.id })}
                  className="flex flex-col items-center gap-1.5 transition-transform active:scale-95"
                >
                  <IpBadge ip={ip} />
                  <span className="line-clamp-2 text-center text-[10.5px] leading-tight text-slate-600">
                    {ip.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (activeCategory.type === 'ip') {
      return (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] font-bold text-slate-800">热销IP · 正版授权联名</span>
            <button
              type="button"
              onClick={() => openList({ title: '全部 IP 联名商品' })}
              className="flex items-center text-[11px] text-slate-400"
            >
              全部 <ChevronRight size={13} />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-x-2.5 gap-y-4">
            {IP_COLLECTIONS.map((ip) => (
              <button
                key={ip.id}
                type="button"
                onClick={() => openList({ title: `${ip.name} · 联名专区`, ipId: ip.id })}
                className="flex flex-col items-center rounded-xl bg-[#F8F9FB] px-1.5 py-2.5 transition-transform active:scale-95"
              >
                <IpBadge ip={ip} />
                <span className="mt-1.5 text-[11px] font-semibold text-slate-800">{ip.name}</span>
                <span className="mt-0.5 text-[9px] text-slate-400">{ip.subtitle}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (activeCategory.type === 'brand' && activeCategory.brandId) {
      const brand = brands.find((b) => b.id === activeCategory.brandId);
      const brandProducts = products.filter((p) => p.brandId === activeCategory.brandId);
      return (
        <div className="space-y-4">
          {brand && (
            <button
              type="button"
              onClick={() => openList({ title: `${brand.cnName}品牌馆`, brandId: brand.id })}
              className="flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-[#140B8C] to-[#2419C4] px-3.5 py-3 text-left text-white"
            >
              <div>
                <div className="text-[14px] font-black">{brand.cnName} · 官方授权</div>
                <div className="mt-0.5 text-[10px] text-indigo-200">{brand.tagline}</div>
              </div>
              <div className="rounded-lg bg-white px-2.5 py-1.5">
                <BrandLogo brand={brand} />
              </div>
            </button>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12.5px] font-bold text-slate-800">热销单品</span>
              <button
                type="button"
                onClick={() =>
                  openList({
                    title: `${brand?.cnName ?? ''}全部商品`,
                    brandId: activeCategory.brandId,
                  })
                }
                className="flex items-center text-[11px] text-slate-400"
              >
                查看全部 <ChevronRight size={13} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(brandProducts.length > 0 ? brandProducts : products.slice(0, 4)).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => openProductDetail(p.id)}
                  className="overflow-hidden rounded-lg border border-slate-100 bg-white text-left shadow-2xs transition-transform active:scale-95"
                >
                  <div className="aspect-square w-full bg-[#F5F6F8]">
                    <img
                      src={p.images[0]}
                      alt={p.shortTitle}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-2">
                    <div className="line-clamp-2 min-h-[28px] text-[10.5px] font-medium text-slate-700">
                      {p.shortTitle}
                    </div>
                    <div className="mt-1 text-[12px] font-extrabold text-[#E12B38]">
                      ¥{p.price}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-[12.5px] font-bold text-slate-800">按人群快速筛选</div>
            <div className="grid grid-cols-3 gap-2">
              {HOME_SHELVES.slice(0, 3).map((shelf) => (
                <button
                  key={shelf.id}
                  type="button"
                  onClick={() =>
                    openList({
                      title: `${brand?.cnName ?? ''} · ${shelf.title}`,
                      brandId: activeCategory.brandId,
                      categoryGroup: shelf.id,
                    })
                  }
                  className="rounded-lg bg-[#F5F6F8] py-2 text-center text-[11px] font-medium text-slate-700"
                >
                  {shelf.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    const groupKey = activeCategory.type === 'pickleball' ? 'pickleball' : 'gear';
    const items = products.filter((p) => p.categoryGroup === groupKey);
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => openList({ title: activeCategory.label, categoryGroup: groupKey })}
          className="flex w-full items-center justify-between text-[13px] font-bold text-slate-800"
        >
          <span>{activeCategory.label}精选</span>
          <ChevronRight size={15} className="text-slate-400" />
        </button>
        <div className="grid grid-cols-2 gap-2.5">
          {items.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => openProductDetail(p.id)}
              className="overflow-hidden rounded-lg border border-slate-100 bg-white text-left"
            >
              <div className="aspect-square w-full bg-[#F5F6F8]">
                <img src={p.images[0]} alt={p.shortTitle} className="h-full w-full object-cover" />
              </div>
              <div className="p-2">
                <div className="line-clamp-2 text-[11px] font-medium text-slate-700">
                  {p.shortTitle}
                </div>
                <div className="mt-1 text-[12px] font-extrabold text-[#E12B38]">¥{p.price}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Top Search Bar */}
      <form onSubmit={handleSearchSubmit} className="shrink-0 border-b border-slate-100 px-3 py-2">
        <div className="flex items-center gap-2 rounded-full bg-[#F3F4F6] px-3 py-1.5">
          <Search size={14} className="shrink-0 text-slate-400" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="搜索品牌、泳衣、泳镜、脚蹼..."
            aria-label="搜索商品"
            className="w-full bg-transparent text-[12px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          {searchText && (
            <button
              type="submit"
              className="shrink-0 rounded-full bg-[#E12B38] px-2.5 py-0.5 text-[10px] font-semibold text-white"
            >
              搜索
            </button>
          )}
        </div>
      </form>

      {/* Two-Column Split View (Matching Screenshot 6) */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar Navigation */}
        <aside className="no-scrollbar w-[92px] shrink-0 overflow-y-auto bg-[#F5F6F8]">
          {CATEGORY_SIDEBAR.map((item) => {
            const active = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`relative flex w-full items-center justify-center px-2 py-3.5 text-center text-[12px] transition-colors ${
                  active
                    ? 'bg-white font-bold text-[#E12B38]'
                    : 'font-normal text-slate-600 hover:text-slate-900'
                }`}
              >
                {active && (
                  <span
                    className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-[#E12B38]"
                    aria-hidden="true"
                  />
                )}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Right Detail Grid */}
        <div className="no-scrollbar flex-1 overflow-y-auto bg-white p-3">
          {renderRightContent()}
        </div>
      </div>
    </div>
  );
}
