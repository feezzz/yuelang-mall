import { useEffect, useState } from 'react';
import { Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { AdminBrand, adminApi } from '../services/api';
import { Product } from '../types/mall';
import { ImageUploader } from './ImageUploader';

interface AdminProductsProps {
  onNotify: (msg: string) => void;
}

const PRESET_IMAGES = [
  { label: '加绒棉服主图', url: '/images/hero-parka.jpg' },
  { label: '水下竞速主图', url: '/images/hero-racing.jpg' },
  { label: '女士快速泳衣', url: '/images/prod-tech-suit-women.jpg' },
  { label: '男士快速泳裤', url: '/images/prod-jammer-men.jpg' },
  { label: '竞技硅胶泳帽', url: '/images/prod-swim-cap.jpg' },
  { label: '女童运动泳衣', url: '/images/prod-kids-girl-suit.jpg' },
  { label: '男童防晒两件套', url: '/images/prod-kids-boy-set.jpg' },
  { label: '女士度假泳装', url: '/images/prod-casual-women.jpg' },
  { label: '训练短脚蹼', url: '/images/prod-fins.jpg' },
  { label: '游泳呼吸管', url: '/images/prod-snorkel.jpg' },
  { label: '镀膜防雾泳镜', url: '/images/prod-goggles.jpg' },
  { label: '保暖裤专题图', url: '/images/promo-warmpants.jpg' },
  { label: '碳纤维匹克球拍', url: '/images/promo-pickleball.jpg' },
];

const CATEGORY_OPTIONS = [
  { value: 'racing', label: '快速泳装' },
  { value: 'girls', label: '女童专区' },
  { value: 'boys', label: '男童专区' },
  { value: 'women', label: '女士专区' },
  { value: 'men', label: '男士专区' },
  { value: 'gear', label: '训练装备' },
  { value: 'pickleball', label: '匹克球' },
];

type AdminProduct = Product & { isActive: boolean; updatedAt?: string };

export function AdminProducts({ onNotify }: AdminProductsProps) {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [brands, setBrands] = useState<AdminBrand[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [creating, setCreating] = useState(false);

  // Modal form state
  const [title, setTitle] = useState('');
  const [shortTitle, setShortTitle] = useState('');
  const [brandId, setBrandId] = useState('zoke');
  const [categoryGroup, setCategoryGroup] = useState('racing');
  const [subCategory, setSubCategory] = useState('快速泳衣');
  const [price, setPrice] = useState('199');
  const [originalPrice, setOriginalPrice] = useState('269');
  const [stock, setStock] = useState('100');
  const [tag, setTag] = useState('2026新品');
  const [image, setImage] = useState(PRESET_IMAGES[2].url);
  const [colorsText, setColorsText] = useState('深海蓝, 极光紫');
  const [sizesText, setSizesText] = useState('S, M, L, XL');
  const [isNew, setIsNew] = useState(true);
  const [isClearance, setIsClearance] = useState(false);
  const [isRecommended, setIsRecommended] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async (q = search) => {
    setLoading(true);
    try {
      const res = await adminApi.getProducts(q);
      setProducts(res.products);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '加载商品失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load('');
    adminApi
      .getBrands()
      .then((res) => setBrands(res.brands))
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setTitle('');
    setShortTitle('');
    setBrandId('zoke');
    setCategoryGroup('racing');
    setSubCategory('快速泳衣');
    setPrice('199');
    setOriginalPrice('269');
    setStock('100');
    setTag('2026新品');
    setImage(PRESET_IMAGES[2].url);
    setColorsText('深海蓝, 极光紫');
    setSizesText('S, M, L, XL');
    setIsNew(true);
    setIsClearance(false);
    setIsRecommended(true);
  };

  const openEdit = (p: AdminProduct) => {
    setCreating(false);
    setEditing(p);
    setTitle(p.title);
    setShortTitle(p.shortTitle);
    setBrandId(p.brandId);
    setCategoryGroup(p.categoryGroup);
    setSubCategory(p.subCategory);
    setPrice(String(p.price));
    setOriginalPrice(String(p.originalPrice));
    setStock(String(p.stock));
    setTag(p.tag || '');
    setImage(p.images[0] || PRESET_IMAGES[0].url);
    setColorsText(p.sku.colors.join(', '));
    setSizesText(p.sku.sizes.join(', '));
    setIsNew(Boolean(p.isNew));
    setIsClearance(Boolean(p.isClearance));
    setIsRecommended(Boolean(p.isRecommended));
  };

  const closeModal = () => {
    setEditing(null);
    setCreating(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const brandObj = brands.find((b) => b.id === brandId);
    const payload = {
      title,
      shortTitle: shortTitle || title.slice(0, 20),
      brandId,
      brandName: brandObj?.cnName || '跃浪自有',
      categoryGroup,
      subCategory,
      price: Number(price),
      originalPrice: Number(originalPrice),
      stock: Number(stock),
      tag: tag || null,
      images: [image],
      colors: colorsText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
      sizes: sizesText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
      isNew,
      isClearance,
      isRecommended,
    };

    try {
      if (editing) {
        await adminApi.updateProduct(editing.id, payload);
        onNotify(`已更新商品「${payload.shortTitle}」，商城前端已同步`);
      } else {
        await adminApi.createProduct(payload);
        onNotify(`已新增上架商品「${payload.shortTitle}」`);
      }
      closeModal();
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (p: AdminProduct) => {
    try {
      await adminApi.updateProduct(p.id, { isActive: !p.isActive });
      onNotify(p.isActive ? `已下架「${p.shortTitle}」` : `已重新上架「${p.shortTitle}」`);
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '操作失败');
    }
  };

  const adjustStock = async (p: AdminProduct, delta: number) => {
    try {
      await adminApi.updateProduct(p.id, { stock: Math.max(0, p.stock + delta) });
      onNotify(`「${p.shortTitle}」库存已调整为 ${Math.max(0, p.stock + delta)} 件`);
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '库存更新失败');
    }
  };

  const handleDelete = async (p: AdminProduct) => {
    if (!window.confirm(`确定删除商品「${p.shortTitle}」吗？删除后无法恢复。`)) return;
    try {
      await adminApi.deleteProduct(p.id);
      onNotify('商品已删除');
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '删除失败');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-slate-900">商品与库存管理</h1>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            修改售价、库存、新品/清仓标签或上下架状态后，前台小程序商城即时生效
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#140B8C] px-4 py-2 text-[13px] font-semibold text-white shadow-xs hover:bg-[#1e12b5]"
        >
          <Plus size={15} /> 发布新商品
        </button>
      </div>

      {/* Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void load(search);
        }}
        className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-3"
      >
        <div className="flex flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70">
          <Search size={15} className="text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索商品标题、品牌（如 洲克 / Speedo / 匹克球）..."
            className="w-full bg-transparent text-[13px] text-slate-800 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-4 py-2 text-[12.5px] font-semibold text-white"
        >
          筛选
        </button>
      </form>

      {/* Product Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-[12.5px]">
            <thead className="border-b border-slate-200/80 bg-slate-50 text-[11.5px] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">商品信息</th>
                <th className="px-3 py-3 font-semibold">品牌 / 分区</th>
                <th className="px-3 py-3 font-semibold">售价 / 会员价</th>
                <th className="px-3 py-3 font-semibold">库存（快捷补货）</th>
                <th className="px-3 py-3 font-semibold">运营标签</th>
                <th className="px-3 py-3 font-semibold">状态</th>
                <th className="px-4 py-3 text-right font-semibold">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    正在加载商品库...
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.images[0]}
                          alt={p.shortTitle}
                          className="h-12 w-12 shrink-0 rounded-lg bg-slate-100 object-cover"
                        />
                        <div className="min-w-0 max-w-[230px]">
                          <div className="truncate font-semibold text-slate-900">
                            {p.shortTitle}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-slate-400">
                            已售 {p.sales} · {p.sku.colors.length} 色 {p.sku.sizes.length} 码
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-medium text-slate-800">{p.brandName}</div>
                      <div className="text-[11px] text-slate-400">{p.subCategory}</div>
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      <div className="font-bold text-[#E12B38]">¥{p.price.toFixed(2)}</div>
                      <div className="text-[11px] text-amber-700">
                        会员 ¥{p.memberPrice.toFixed(2)}
                      </div>
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-bold ${
                            p.stock < 40 ? 'text-rose-600' : 'text-slate-800'
                          }`}
                        >
                          {p.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustStock(p, 50)}
                          className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#140B8C] hover:bg-indigo-100"
                        >
                          +50
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        {p.isNew && (
                          <span className="rounded bg-lime-100 px-1.5 py-0.5 text-[10px] font-bold text-lime-800">
                            新品
                          </span>
                        )}
                        {p.isClearance && (
                          <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">
                            清仓
                          </span>
                        )}
                        {p.isRecommended && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            首页推荐
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => toggleActive(p)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                          p.isActive
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {p.isActive ? '上架中' : '已下架'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 size={12} /> 编辑
                        </button>
                        <button
                          type="button"
                          aria-label={`删除${p.shortTitle}`}
                          onClick={() => handleDelete(p)}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {(creating || editing) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={closeModal}
        >
          <div
            className="max-h-[90vh] w-full max-w-[640px] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <h2 className="text-[16px] font-bold text-slate-900">
                {editing ? '编辑商品信息' : '发布新商品到数据库'}
              </h2>
              <button
                type="button"
                aria-label="关闭弹窗"
                onClick={closeModal}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4 text-[13px]">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-[12px] font-semibold text-slate-700">商品完整标题</label>
                  <input
                    required
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="如：Speedo速比涛 2026竞速抗氯连体泳衣"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">商品简称（卡片展示）</label>
                  <input
                    type="text"
                    value={shortTitle}
                    onChange={(e) => setShortTitle(e.target.value)}
                    placeholder="留空自动截取"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">所属品牌</label>
                  <select
                    value={brandId}
                    onChange={(e) => setBrandId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.cnName} ({b.name})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">商城频道分区</label>
                  <select
                    value={categoryGroup}
                    onChange={(e) => setCategoryGroup(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">子品类名称</label>
                  <input
                    type="text"
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">销售价 (¥)</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">划线原价 (¥)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">可售库存（件）</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">角标文字</label>
                  <input
                    type="text"
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    placeholder="限时购 / 2026新品 / 清仓特惠"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">颜色规格（逗号分隔）</label>
                  <input
                    type="text"
                    value={colorsText}
                    onChange={(e) => setColorsText(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">尺码规格（逗号分隔）</label>
                  <input
                    type="text"
                    value={sizesText}
                    onChange={(e) => setSizesText(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                  />
                </div>
              </div>

              {/* Local Upload + Preset Image Picker */}
              <ImageUploader
                label="商品主图（支持本地上传、我的图库复用或内置精选图）"
                value={image}
                onChange={setImage}
                presets={PRESET_IMAGES}
                onNotify={onNotify}
              />

              {/* Flags */}
              <div className="flex flex-wrap gap-5 pt-1">
                <label className="flex items-center gap-2 text-[12.5px] text-slate-700">
                  <input
                    type="checkbox"
                    checked={isRecommended}
                    onChange={(e) => setIsRecommended(e.target.checked)}
                    className="h-4 w-4 accent-[#140B8C]"
                  />
                  展示在首页「商品推荐」
                </label>
                <label className="flex items-center gap-2 text-[12.5px] text-slate-700">
                  <input
                    type="checkbox"
                    checked={isNew}
                    onChange={(e) => setIsNew(e.target.checked)}
                    className="h-4 w-4 accent-[#140B8C]"
                  />
                  加入「新品专区」
                </label>
                <label className="flex items-center gap-2 text-[12.5px] text-slate-700">
                  <input
                    type="checkbox"
                    checked={isClearance}
                    onChange={(e) => setIsClearance(e.target.checked)}
                    className="h-4 w-4 accent-[#140B8C]"
                  />
                  加入「清仓专区」
                </label>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-medium text-slate-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#140B8C] px-5 py-2 text-[13px] font-semibold text-white disabled:opacity-50"
                >
                  {saving ? '保存中...' : '保存并同步到商城'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
