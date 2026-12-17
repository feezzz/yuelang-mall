import { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { HeroSlide } from '../data/content';
import { adminApi } from '../services/api';
import { ImageUploader } from './ImageUploader';

interface AdminBannersProps {
  onNotify: (msg: string) => void;
}

type AdminBanner = HeroSlide & { isActive: boolean; sortOrder: number };

const BANNER_PRESETS = [
  { label: '加绒长棉服主图', url: '/images/hero-parka.jpg' },
  { label: '水下竞速主图', url: '/images/hero-racing.jpg' },
  { label: '洲克保暖裤海报', url: '/images/promo-warmpants.jpg' },
  { label: '匹克球主题海报', url: '/images/promo-pickleball.jpg' },
];

export function AdminBanners({ onNotify }: AdminBannersProps) {
  const [banners, setBanners] = useState<AdminBanner[]>([]);
  const [editing, setEditing] = useState<AdminBanner | null>(null);
  const [creating, setCreating] = useState(false);

  const [brandBadge, setBrandBadge] = useState('跃浪体育 · 限时活动');
  const [headline, setHeadline] = useState('');
  const [subheadline, setSubheadline] = useState('');
  const [ctaLabel, setCtaLabel] = useState('立即选购');
  const [image, setImage] = useState(BANNER_PRESETS[0].url);

  const load = async () => {
    try {
      const res = await adminApi.getBanners();
      setBanners(res.banners);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '加载轮播图失败');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setBrandBadge('2026 泳池特惠季');
    setHeadline('专业训练装备满减');
    setSubheadline('脚蹼 / 泳镜 / 泳衣 满299立减40');
    setCtaLabel('立即抢购');
    setImage(BANNER_PRESETS[1].url);
  };

  const openEdit = (b: AdminBanner) => {
    setCreating(false);
    setEditing(b);
    setBrandBadge(b.brandBadge);
    setHeadline(b.headline);
    setSubheadline(b.subheadline);
    setCtaLabel(b.ctaLabel);
    setImage(b.image);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await adminApi.updateBanner(editing.id, {
          brandBadge,
          headline,
          subheadline,
          ctaLabel,
          image,
        });
        onNotify('首页轮播图已更新，切回小程序预览即可看到效果');
      } else {
        await adminApi.createBanner({ brandBadge, headline, subheadline, ctaLabel, image });
        onNotify('新轮播海报已上线');
      }
      setEditing(null);
      setCreating(false);
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '保存失败');
    }
  };

  const toggleActive = async (b: AdminBanner) => {
    await adminApi.updateBanner(b.id, { isActive: !b.isActive });
    onNotify(b.isActive ? '已隐藏该轮播图' : '已启用该轮播图');
    await load();
  };

  const handleDelete = async (b: AdminBanner) => {
    if (!window.confirm(`确定删除海报「${b.headline}」吗？`)) return;
    await adminApi.deleteBanner(b.id);
    onNotify('海报已删除');
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-slate-900">首页装修 · 轮播海报配置</h1>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            实时编辑商城首页顶部主视觉轮播图、主标题、活动角标与上下线状态
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#140B8C] px-4 py-2 text-[13px] font-semibold text-white"
        >
          <Plus size={15} /> 新增轮播海报
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {banners.map((b) => (
          <div
            key={b.id}
            className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs"
          >
            <div className="relative h-44 w-full bg-slate-900">
              <img src={b.image} alt={b.headline} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-transparent to-black/45 p-3.5 text-white">
                <span className="rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-semibold">
                  {b.brandBadge}
                </span>
                <div className="mt-2 text-[20px] font-black">{b.headline}</div>
                <div className="mt-0.5 text-[11.5px] text-sky-100">{b.subheadline}</div>
              </div>
              <span
                className={`absolute right-3 bottom-3 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                  b.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-200'
                }`}
              >
                {b.isActive ? '展示中' : '已停用'}
              </span>
            </div>
            <div className="flex items-center justify-between p-3.5 text-[12px]">
              <button
                type="button"
                onClick={() => void toggleActive(b)}
                className="font-semibold text-slate-600 hover:text-[#140B8C]"
              >
                {b.isActive ? '停用隐藏' : '立即启用'}
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(b)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 size={12} /> 编辑文案
                </button>
                <button
                  type="button"
                  aria-label="删除轮播"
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

      {(creating || editing) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => {
            setCreating(false);
            setEditing(null);
          }}
        >
          <div
            className="w-full max-w-[500px] rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-[16px] font-bold text-slate-900">
                {editing ? '编辑首页轮播海报' : '新增首页轮播海报'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3.5 text-[13px]">
              <div>
                <label className="block text-[12px] font-semibold text-slate-700">左上角标签</label>
                <input
                  type="text"
                  value={brandBadge}
                  onChange={(e) => setBrandBadge(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-slate-700">主标题</label>
                <input
                  required
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-slate-700">副标题卖点</label>
                <input
                  type="text"
                  value={subheadline}
                  onChange={(e) => setSubheadline(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-slate-700">行动按钮文字</label>
                <input
                  type="text"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <ImageUploader
                label="背景海报图（支持本地上传或内置海报图）"
                value={image}
                onChange={setImage}
                presets={BANNER_PRESETS}
                onNotify={onNotify}
              />
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setCreating(false);
                    setEditing(null);
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-slate-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#140B8C] px-5 py-2 font-semibold text-white"
                >
                  保存并发布
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
