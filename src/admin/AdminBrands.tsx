import { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { AdminBrand, adminApi } from '../services/api';
import { ImageUploader } from './ImageUploader';

interface AdminBrandsProps {
  onNotify: (msg: string) => void;
}

export function AdminBrands({ onNotify }: AdminBrandsProps) {
  const [brands, setBrands] = useState<AdminBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminBrand | null>(null);

  const [name, setName] = useState('');
  const [cnName, setCnName] = useState('');
  const [tagline, setTagline] = useState('');
  const [accentColor, setAccentColor] = useState('#140B8C');
  const [sortOrder, setSortOrder] = useState('11');
  const [logoUrl, setLogoUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getBrands();
      setBrands(res.brands);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '加载品牌馆失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setName('');
    setCnName('');
    setTagline('国际专业水运动合作品牌');
    setAccentColor('#140B8C');
    setSortOrder(String(brands.length + 1));
    setLogoUrl('');
  };

  const openEdit = (b: AdminBrand) => {
    setCreating(false);
    setEditing(b);
    setName(b.name);
    setCnName(b.cnName);
    setTagline(b.tagline);
    setAccentColor(b.accentColor);
    setSortOrder(String(b.sortOrder));
    setLogoUrl(b.logoUrl || '');
  };

  const closeModal = () => {
    setCreating(false);
    setEditing(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        cnName,
        tagline,
        accentColor,
        sortOrder: Number(sortOrder) || 1,
        logoUrl,
      };
      if (editing) {
        await adminApi.updateBrand(editing.id, payload);
        onNotify(`已更新品牌「${cnName}」，商城首页品牌馆已实时同步`);
      } else {
        await adminApi.createBrand(payload);
        onNotify(`已新增品牌「${cnName}」并展示到首页品牌馆`);
      }
      closeModal();
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '保存品牌失败');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (b: AdminBrand) => {
    try {
      await adminApi.updateBrand(b.id, { isActive: !b.isActive });
      onNotify(b.isActive ? `已在前台隐藏「${b.cnName}」` : `已恢复展示「${b.cnName}」`);
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '更新状态失败');
    }
  };

  const handleDelete = async (b: AdminBrand) => {
    if (!window.confirm(`确定删除品牌「${b.cnName}」吗？`)) return;
    try {
      await adminApi.deleteBrand(b.id);
      onNotify(`已删除品牌「${b.cnName}」`);
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '删除失败');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-slate-900">品牌馆管理</h1>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            管理小程序首页「品牌馆」和分类页品牌列表，支持自定义上传品牌 Logo 图片与排序
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#140B8C] px-4 py-2 text-[13px] font-semibold text-white shadow-xs hover:bg-[#1e12b5]"
        >
          <Plus size={15} /> 新增合作品牌
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl bg-white p-12 text-center text-[13px] text-slate-400">
          加载品牌馆数据中...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {brands.map((b) => (
            <div
              key={b.id}
              className={`flex flex-col justify-between rounded-xl border bg-white p-4 shadow-2xs ${
                b.isActive ? 'border-slate-200/80' : 'border-slate-200 opacity-65'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 px-1.5">
                  <BrandLogo brand={b} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[14.5px] font-bold text-slate-900">
                      {b.cnName}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                      #{b.sortOrder}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-slate-500">{b.tagline}</div>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-400">
                    <span>关联商品 {b.productCount} 款</span>
                    <span>·</span>
                    <span className={b.isActive ? 'font-semibold text-emerald-600' : 'text-slate-400'}>
                      {b.isActive ? '首页展示中' : '已隐藏'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[12px]">
                <button
                  type="button"
                  onClick={() => void toggleActive(b)}
                  className="font-semibold text-slate-600 hover:text-[#140B8C]"
                >
                  {b.isActive ? '隐藏品牌' : '开启展示'}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(b)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 size={12} /> 编辑
                  </button>
                  <button
                    type="button"
                    aria-label={`删除品牌${b.cnName}`}
                    onClick={() => void handleDelete(b)}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Brand Modal */}
      {(creating || editing) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={closeModal}
        >
          <div
            className="max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-[16px] font-bold text-slate-900">
                {editing ? `编辑品牌 · ${editing.cnName}` : '新增合作品牌'}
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

            <form onSubmit={handleSave} className="mt-4 space-y-3.5 text-[13px]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">中文品牌名</label>
                  <input
                    required
                    type="text"
                    value={cnName}
                    onChange={(e) => setCnName(e.target.value)}
                    placeholder="如：英发"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">英文 / 缩写标识</label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="如：YINGFA"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-slate-700">品牌定位卖点</label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">排序值（越小越靠前）</label>
                  <input
                    type="number"
                    min="1"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">文字标主题色</label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="h-9 w-11 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono text-[12px]"
                    />
                  </div>
                </div>
              </div>

              <ImageUploader
                label="自定义品牌 Logo 图片（选填，留空则显示矢量/文字标）"
                value={logoUrl}
                onChange={setLogoUrl}
                onNotify={onNotify}
                allowEmpty
              />

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-slate-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#140B8C] px-5 py-2 font-semibold text-white disabled:opacity-50"
                >
                  {saving ? '保存中...' : '保存并同步品牌馆'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
