import { useMemo, useState } from 'react';
import { ArrowUpDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useMall } from '../store/MallContext';
import { CatalogFilter } from '../types/mall';

interface ProductListPageProps {
  filter: CatalogFilter;
}

type SortKey = 'default' | 'sales' | 'price_asc' | 'price_desc';

export function ProductListPage({ filter }: ProductListPageProps) {
  const { products, brands } = useMall();
  const [keyword, setKeyword] = useState(filter.keyword ?? '');
  const [selectedBrand, setSelectedBrand] = useState<string>(filter.brandId ?? 'all');
  const [sortBy, setSortBy] = useState<SortKey>('default');
  const [showBrandBar, setShowBrandBar] = useState(false);

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => {
      if (filter.onlyNew && !p.isNew) return false;
      if (filter.onlyClearance && !p.isClearance) return false;
      if (filter.categoryGroup && p.categoryGroup !== filter.categoryGroup) return false;
      if (filter.subCategory && p.subCategory !== filter.subCategory) {
        // Soft fallback: still match categoryGroup if subCategory has few items
        const exactExists = products.some(
          (item) =>
            item.categoryGroup === filter.categoryGroup && item.subCategory === filter.subCategory,
        );
        if (exactExists) return false;
      }
      if (filter.ipId && p.ipId !== filter.ipId) {
        const ipExists = products.some((item) => item.ipId === filter.ipId);
        if (ipExists) return false;
      }
      if (selectedBrand !== 'all' && p.brandId !== selectedBrand) return false;
      if (keyword.trim()) {
        const q = keyword.trim().toLowerCase();
        const hay = `${p.title} ${p.brandName} ${p.subCategory} ${p.highlights.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'sales') {
      list = [...list].sort((a, b) => b.sales - a.sales);
    } else if (sortBy === 'price_asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    }

    return list;
  }, [filter, keyword, products, selectedBrand, sortBy]);

  const togglePriceSort = () => {
    setSortBy((prev) => (prev === 'price_asc' ? 'price_desc' : 'price_asc'));
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-8">
      {/* Search + Sort Sticky Bar */}
      <div className="sticky top-0 z-10 border-b border-slate-100 bg-white">
        <div className="px-3 pt-2 pb-2">
          <div className="flex items-center gap-2 rounded-full bg-[#F3F4F6] px-3 py-1.5">
            <Search size={14} className="shrink-0 text-slate-400" />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={`在「${filter.title}」中搜索商品...`}
              aria-label="筛选商品关键词"
              className="w-full bg-transparent text-[12px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            {keyword && (
              <button
                type="button"
                aria-label="清空搜索词"
                onClick={() => setKeyword('')}
                className="text-slate-400"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 border-t border-slate-100 py-2 text-[12px]">
          <button
            type="button"
            onClick={() => setSortBy('default')}
            className={sortBy === 'default' ? 'font-bold text-[#E12B38]' : 'text-slate-600'}
          >
            综合
          </button>
          <button
            type="button"
            onClick={() => setSortBy('sales')}
            className={sortBy === 'sales' ? 'font-bold text-[#E12B38]' : 'text-slate-600'}
          >
            销量优先
          </button>
          <button
            type="button"
            onClick={togglePriceSort}
            className={`flex items-center justify-center gap-0.5 ${
              sortBy === 'price_asc' || sortBy === 'price_desc'
                ? 'font-bold text-[#E12B38]'
                : 'text-slate-600'
            }`}
          >
            <span>价格</span>
            <ArrowUpDown size={11} />
          </button>
          <button
            type="button"
            onClick={() => setShowBrandBar((v) => !v)}
            className={`flex items-center justify-center gap-0.5 ${
              selectedBrand !== 'all' || showBrandBar
                ? 'font-bold text-[#140B8C]'
                : 'text-slate-600'
            }`}
          >
            <span>品牌</span>
            <SlidersHorizontal size={11} />
          </button>
        </div>

        {showBrandBar && (
          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 bg-slate-50 px-3 py-2.5">
            <button
              type="button"
              onClick={() => setSelectedBrand('all')}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                selectedBrand === 'all'
                  ? 'bg-[#140B8C] text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200'
              }`}
            >
              全部品牌
            </button>
            {brands.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBrand(b.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  selectedBrand === b.id
                    ? 'bg-[#140B8C] text-white'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200'
                }`}
              >
                {b.cnName}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Grid */}
      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
          <p className="text-[13px] font-medium text-slate-500">当前筛选条件下暂无匹配商品</p>
          <button
            type="button"
            onClick={() => {
              setKeyword('');
              setSelectedBrand('all');
            }}
            className="mt-4 rounded-full bg-[#140B8C] px-5 py-1.5 text-[12px] font-semibold text-white"
          >
            重置筛选条件
          </button>
        </div>
      ) : (
        <div className="p-2.5">
          <div className="mb-2 flex items-center justify-between px-0.5 text-[11px] text-slate-400">
            <span>共找到 {filteredProducts.length} 款商品</span>
            <span>官方授权 · 正品保障</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
