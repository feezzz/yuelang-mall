import { useEffect, useRef, useState } from 'react';
import { FolderOpen, Loader2, Upload } from 'lucide-react';
import { UploadedImageItem, adminApi } from '../services/api';

interface ImageUploaderProps {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  presets?: { label: string; url: string }[];
  onNotify?: (msg: string) => void;
  allowEmpty?: boolean;
}

export function ImageUploader({
  label = '图片素材',
  value,
  onChange,
  presets = [],
  onNotify,
  allowEmpty = false,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploads, setUploads] = useState<UploadedImageItem[]>([]);
  const [galleryTab, setGalleryTab] = useState<'uploaded' | 'presets'>(
    presets.length > 0 ? 'presets' : 'uploaded',
  );

  const loadUploads = async () => {
    try {
      const res = await adminApi.getUploads();
      setUploads(res.files);
    } catch {
      // ignore initial load failures
    }
  };

  useEffect(() => {
    void loadUploads();
  }, []);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      onNotify?.('请选择 JPG / PNG / WebP / GIF 格式的图片文件');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onNotify?.('单张图片大小不能超过 5MB');
      return;
    }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = String(reader.result || '');
        const res = await adminApi.uploadImage(file.name, dataUrl);
        onChange(res.url);
        setGalleryTab('uploaded');
        await loadUploads();
        onNotify?.(`图片已上传保存：${res.filename}`);
      } catch (err) {
        onNotify?.(err instanceof Error ? err.message : '图片上传失败');
      } finally {
        setUploading(false);
      }
    };
    reader.onerror = () => {
      setUploading(false);
      onNotify?.('读取本地文件失败');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="block text-[12px] font-semibold text-slate-700">{label}</label>
        {allowEmpty && value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-[11px] font-medium text-rose-600 hover:underline"
          >
            清除图片（使用默认文字标）
          </button>
        )}
      </div>

      {/* Upload Dropzone + Current Preview */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        className={`flex items-center gap-3 rounded-xl border-2 border-dashed p-3 transition-colors ${
          dragging ? 'border-[#140B8C] bg-indigo-50/60' : 'border-slate-200 bg-slate-50/70'
        }`}
      >
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
          {value ? (
            <img src={value} alt="当前预览" className="h-full w-full object-cover" />
          ) : (
            <FolderOpen size={20} className="text-slate-300" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#140B8C] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#1f13b8] disabled:opacity-60"
            >
              {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
              {uploading ? '上传中...' : '从电脑上传图片'}
            </button>
            <span className="text-[11px] text-slate-400">支持拖拽，JPG/PNG/WebP ≤ 5MB</span>
          </div>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="或直接输入 /uploads/... 或外部 CDN 图片 URL"
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11.5px] text-slate-700 focus:border-[#140B8C] focus:outline-none"
          />
        </div>
      </div>

      {/* Gallery Switcher (Local Uploaded + Built-in Presets) */}
      {(presets.length > 0 || uploads.length > 0) && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
          <div className="mb-2 flex items-center gap-2 text-[11px]">
            {presets.length > 0 && (
              <button
                type="button"
                onClick={() => setGalleryTab('presets')}
                className={`rounded-md px-2 py-0.5 font-semibold ${
                  galleryTab === 'presets'
                    ? 'bg-indigo-50 text-[#140B8C]'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                内置精选图 ({presets.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setGalleryTab('uploaded')}
              className={`rounded-md px-2 py-0.5 font-semibold ${
                galleryTab === 'uploaded'
                  ? 'bg-indigo-50 text-[#140B8C]'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              我的本地上传 ({uploads.length})
            </button>
          </div>

          {galleryTab === 'presets' && presets.length > 0 ? (
            <div className="grid grid-cols-6 gap-1.5">
              {presets.map((img) => (
                <button
                  key={img.url}
                  type="button"
                  title={img.label}
                  onClick={() => onChange(img.url)}
                  className={`overflow-hidden rounded-lg border-2 ${
                    value === img.url ? 'border-[#140B8C]' : 'border-transparent'
                  }`}
                >
                  <img src={img.url} alt={img.label} className="aspect-square w-full object-cover" />
                </button>
              ))}
            </div>
          ) : uploads.length === 0 ? (
            <p className="py-3 text-center text-[11px] text-slate-400">
              还没有本地上传的图片，点击上方「从电脑上传图片」即可保存到本地图库
            </p>
          ) : (
            <div className="grid grid-cols-6 gap-1.5">
              {uploads.map((u) => (
                <button
                  key={u.filename}
                  type="button"
                  title={`${u.filename} (${(u.size / 1024).toFixed(1)} KB)`}
                  onClick={() => onChange(u.url)}
                  className={`overflow-hidden rounded-lg border-2 ${
                    value === u.url ? 'border-[#140B8C]' : 'border-transparent'
                  }`}
                >
                  <img src={u.url} alt={u.filename} className="aspect-square w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
