import { useEffect, useState } from 'react';
import {
  Clock,
  Cloud,
  Copy,
  Database,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Play,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  AuditLogEntry,
  SystemSettingsData,
  UploadedImageItem,
  adminApi,
} from '../services/api';
import { ImageUploader } from './ImageUploader';

interface AdminSystemProps {
  onNotify: (msg: string) => void;
}

const LOG_FILTERS = [
  { id: 'all', label: '全部操作' },
  { id: 'product', label: '商品' },
  { id: 'order', label: '订单/关单' },
  { id: 'brand', label: '品牌馆' },
  { id: 'banner', label: '首页装修' },
  { id: 'marketing', label: '卡券营销' },
  { id: 'member', label: '会员积分' },
  { id: 'crm', label: '团购/分销' },
  { id: 'media', label: '图片上传' },
  { id: 'system', label: '系统安全' },
];

export function AdminSystem({ onNotify }: AdminSystemProps) {
  const [subTab, setSubTab] = useState<'settings' | 'audit' | 'media' | 'cloud'>('settings');
  const [deployPreset, setDeployPreset] = useState<'mysql' | 'postgres' | 'sqlite'>('mysql');
  const [settings, setSettings] = useState<SystemSettingsData | null>(null);
  const [expireMinutes, setExpireMinutes] = useState('30');
  const [savingSettings, setSavingSettings] = useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  // Audit logs state
  const [logFilter, setLogFilter] = useState('all');
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);

  // Uploaded media gallery state
  const [uploads, setUploads] = useState<UploadedImageItem[]>([]);
  const [quickUploadUrl, setQuickUploadUrl] = useState('');

  const loadSettings = async () => {
    try {
      const res = await adminApi.getSettings();
      setSettings(res);
      setExpireMinutes(String(res.orderExpireMinutes));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '加载系统配置失败');
    }
  };

  const loadLogs = async (filter = logFilter) => {
    try {
      const res = await adminApi.getAuditLogs(filter, 120);
      setLogs(res.logs);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '加载操作日志失败');
    }
  };

  const loadUploads = async () => {
    try {
      const res = await adminApi.getUploads();
      setUploads(res.files);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '加载图库失败');
    }
  };

  useEffect(() => {
    void loadSettings();
    void loadLogs('all');
    void loadUploads();
  }, []);

  useEffect(() => {
    void loadLogs(logFilter);
  }, [logFilter]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await adminApi.updateSettings({
        orderExpireMinutes: Number(expireMinutes) || 30,
      });
      onNotify(`已保存：未支付订单超时 ${res.orderExpireMinutes} 分钟后自动关单并回滚库存`);
      await loadSettings();
      await loadLogs();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '保存配置失败');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSweep = async (forceAllUnpaid: boolean) => {
    try {
      const res = await adminApi.sweepExpiredOrders(forceAllUnpaid);
      if (res.closedCount === 0) {
        onNotify(
          forceAllUnpaid
            ? '当前没有待付款订单需要关闭'
            : '巡检完成：暂无到达超时阈值的未支付订单',
        );
      } else {
        onNotify(
          `已自动关闭 ${res.closedCount} 笔未支付订单，回滚库存 ${res.restoredStockTotal} 件，退还卡券 ${res.restoredCoupons} 张`,
        );
      }
      await loadSettings();
      await loadLogs();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '执行扫描失败');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      onNotify('两次输入的新密码不一致');
      return;
    }
    setChangingPwd(true);
    try {
      const res = await adminApi.changePassword(currentPassword, newPassword);
      onNotify(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await loadLogs();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '修改密码失败');
    } finally {
      setChangingPwd(false);
    }
  };

  const handleDeleteMedia = async (filename: string) => {
    if (!window.confirm(`确定删除本地上传的图片 ${filename} 吗？`)) return;
    try {
      await adminApi.deleteUpload(filename);
      onNotify(`已删除素材 ${filename}`);
      await loadUploads();
      await loadLogs();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '删除失败');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-bold text-slate-900">系统安全、自动关单与审计日志</h1>
        <p className="mt-0.5 text-[12.5px] text-slate-500">
          配置未支付超时关单回滚库存规则、修改管理员密码、查阅全站操作日志及管理本地上传图库
        </p>
      </div>

      {/* Sub-tabs */}
      <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setSubTab('settings')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12.5px] font-semibold ${
            subTab === 'settings' ? 'bg-[#140B8C] text-white' : 'text-slate-600'
          }`}
        >
          <ShieldCheck size={14} /> 交易规则与改密
        </button>
        <button
          type="button"
          onClick={() => {
            setSubTab('audit');
            void loadLogs();
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12.5px] font-semibold ${
            subTab === 'audit' ? 'bg-[#140B8C] text-white' : 'text-slate-600'
          }`}
        >
          <FileText size={14} /> 操作审计日志 ({logs.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setSubTab('media');
            void loadUploads();
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12.5px] font-semibold ${
            subTab === 'media' ? 'bg-[#140B8C] text-white' : 'text-slate-600'
          }`}
        >
          <ImageIcon size={14} /> 本地上传图库 ({uploads.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('cloud')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12.5px] font-semibold ${
            subTab === 'cloud' ? 'bg-[#140B8C] text-white' : 'text-slate-600'
          }`}
        >
          <Cloud size={14} /> 数据库与云端部署
        </button>
      </div>

      {/* Tab 1: Trade Rules & Password */}
      {subTab === 'settings' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Auto-Expiry Scheduler Card */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                <Clock size={16} className="text-[#140B8C]" /> 超时未支付自动关单调度器
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                每 60 秒自动巡检中
              </span>
            </div>
            <p className="mt-1.5 text-[12px] leading-relaxed text-slate-500">
              买家提交订单但未支付时，库存会立即锁定防止超卖；若超过设定分钟数仍未支付，后台调度器会自动关闭订单、<strong>回滚商品库存</strong>并<strong>退还已核销优惠券</strong>。
            </p>

            <form onSubmit={handleSaveSettings} className="mt-4 space-y-3 text-[13px]">
              <div>
                <label
                  htmlFor="expire-mins"
                  className="block text-[12px] font-semibold text-slate-700"
                >
                  未支付自动关单超时时间（分钟）
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    id="expire-mins"
                    type="number"
                    min="1"
                    max="1440"
                    value={expireMinutes}
                    onChange={(e) => setExpireMinutes(e.target.value)}
                    className="w-32 rounded-lg border border-slate-200 px-3 py-2 font-mono font-bold text-slate-900 focus:border-[#140B8C] focus:outline-none"
                  />
                  <span className="text-[12px] text-slate-500">分钟（推荐 15 ~ 30 分钟）</span>
                </div>
              </div>
              <button
                type="submit"
                disabled={savingSettings}
                className="rounded-lg bg-[#140B8C] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#1f13b8] disabled:opacity-50"
              >
                {savingSettings ? '保存中...' : '保存超时规则'}
              </button>
            </form>

            <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between text-[12px] text-slate-600">
                <span>当前库内「待付款」订单数</span>
                <strong className="text-[15px] text-amber-600 tabular-nums">
                  {settings?.unpaidOrderCount ?? 0} 笔
                </strong>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleSweep(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Play size={12} /> 立即执行一次超时巡检
                </button>
                <button
                  type="button"
                  onClick={() => void handleSweep(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-[12px] font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                >
                  强制关停全部待付款单并测试库存回滚
                </button>
              </div>
            </div>
          </div>

          {/* Change Password Card */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
              <KeyRound size={16} className="text-[#140B8C]" /> 修改管理员登录密码
            </h2>
            <p className="mt-1.5 text-[12px] text-slate-500">
              密码采用 bcrypt 加盐哈希存储于 SQLite 数据库 `admins` 表，部署到云端前建议第一时间修改默认密码。
            </p>

            <form onSubmit={handleChangePassword} className="mt-4 space-y-3 text-[13px]">
              <div>
                <label
                  htmlFor="cur-pwd"
                  className="block text-[12px] font-semibold text-slate-700"
                >
                  当前密码
                </label>
                <input
                  id="cur-pwd"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="默认初始密码为 yuelang2026"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="new-pwd"
                  className="block text-[12px] font-semibold text-slate-700"
                >
                  新密码（至少 6 位）
                </label>
                <input
                  id="new-pwd"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="cfm-pwd"
                  className="block text-[12px] font-semibold text-slate-700"
                >
                  确认新密码
                </label>
                <input
                  id="cfm-pwd"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#140B8C] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={changingPwd}
                className="rounded-lg bg-slate-900 px-5 py-2 text-[12.5px] font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {changingPwd ? '更新中...' : '确认修改管理员密码'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Tab 2: Audit Logs */}
      {subTab === 'audit' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {LOG_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLogFilter(f.id)}
                  className={`rounded-lg px-3 py-1.5 text-[11.5px] font-semibold ${
                    logFilter === f.id
                      ? 'bg-[#140B8C] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void loadLogs()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700"
            >
              <RefreshCw size={13} /> 刷新日志
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-[12.5px]">
                <thead className="border-b border-slate-200/80 bg-slate-50 text-[11.5px] text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">时间</th>
                    <th className="px-3 py-3 font-semibold">操作人</th>
                    <th className="px-3 py-3 font-semibold">操作动作</th>
                    <th className="px-3 py-3 font-semibold">对象标识</th>
                    <th className="px-4 py-3 font-semibold">变更详情</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400">
                        暂无操作审计记录
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-2.5 text-slate-400 tabular-nums">
                          {log.createdAt}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 font-medium text-slate-800">
                          {log.actorName}
                          <span className="ml-1 text-[10.5px] text-slate-400">
                            ({log.actorUsername})
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-[#140B8C]">
                            {log.action}
                          </span>
                        </td>
                        <td className="max-w-[140px] truncate px-3 py-2.5 font-mono text-[11px] text-slate-500">
                          {log.targetId || '-'}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{log.detail}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Local Uploaded Media Library */}
      {subTab === 'media' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs">
            <ImageUploader
              label="快速上传新图片到本地图库（上传后可在商品、品牌馆和轮播图中直接复用）"
              value={quickUploadUrl}
              onChange={(url) => {
                setQuickUploadUrl(url);
                void loadUploads();
              }}
              onNotify={onNotify}
            />
            {settings?.uploadsDir && (
              <div className="mt-2.5 text-[11px] text-slate-400">
                磁盘存储路径：<code className="font-mono">{settings.uploadsDir}</code>
              </div>
            )}
          </div>

          {uploads.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-[13px] text-slate-400">
              本地图库暂无自定义上传的图片，点击上方按钮即可上传测试
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {uploads.map((file) => (
                <div
                  key={file.filename}
                  className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs"
                >
                  <div className="aspect-square w-full bg-slate-100">
                    <img
                      src={file.url}
                      alt={file.filename}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-2.5">
                    <div className="truncate font-mono text-[10.5px] text-slate-700">
                      {file.filename}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      {(file.size / 1024).toFixed(1)} KB
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(file.url);
                          onNotify(`已复制路径：${file.url}`);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#140B8C]"
                      >
                        <Copy size={11} /> 复制路径
                      </button>
                      <button
                        type="button"
                        aria-label={`删除${file.filename}`}
                        onClick={() => void handleDeleteMedia(file.filename)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {/* Tab 4: Database Engine & Cloud One-Click Deploy */}
      {subTab === 'cloud' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="flex items-center gap-2 text-[12px] font-semibold text-slate-500">
                <Database size={14} className="text-emerald-600" /> 当前运行数据库引擎
              </div>
              <div className="mt-2 text-[22px] font-black text-slate-900 uppercase">
                {settings?.dbDialect === 'postgres'
                  ? 'PostgreSQL'
                  : settings?.dbDialect === 'mysql'
                    ? 'MySQL 8'
                    : 'SQLite'}
              </div>
              <div className="mt-1 truncate font-mono text-[11px] text-slate-400">
                {settings?.dbPath || './server/data/yuelang.db'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="text-[12px] font-semibold text-slate-500">支持的数据库引擎</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11.5px] font-bold text-emerald-700">
                  SQLite（默认本地）
                </span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11.5px] font-bold text-[#140B8C]">
                  MySQL 8 (utf8mb4)
                </span>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11.5px] font-bold text-sky-700">
                  PostgreSQL 16
                </span>
              </div>
              <div className="mt-2 text-[11px] text-slate-400">
                首次启动自动建表、建索引并灌入初始数据
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="text-[12px] font-semibold text-slate-500">已内置云端一键部署模板</div>
              <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[11px] text-slate-700">
                <span className="rounded bg-slate-100 px-2 py-0.5">docker-compose.mysql.yml</span>
                <span className="rounded bg-slate-100 px-2 py-0.5">docker-compose.postgres.yml</span>
                <span className="rounded bg-slate-100 px-2 py-0.5">render.yaml</span>
                <span className="rounded bg-slate-100 px-2 py-0.5">railway.json</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-slate-900">
                一键切换数据库与云端部署命令
              </h2>
              <div className="inline-flex rounded-lg bg-slate-100 p-1 text-[12px]">
                {(
                  [
                    { id: 'mysql', label: 'MySQL 8（腾讯云/阿里云）' },
                    { id: 'postgres', label: 'PostgreSQL 16（Render/Supabase）' },
                    { id: 'sqlite', label: 'SQLite（轻量单机）' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDeployPreset(item.id)}
                    className={`rounded-md px-3 py-1 font-semibold ${
                      deployPreset === item.id
                        ? 'bg-white text-[#140B8C] shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const snippets = {
                mysql: {
                  cmd: 'JWT_SECRET="请替换为32位随机密钥" ADMIN_DEFAULT_PASSWORD="请设置强密码" docker compose -f docker-compose.mysql.yml up -d --build',
                  env: `DB_CLIENT=mysql\nDATABASE_URL=mysql://yuelang:你的密码@你的RDS地址:3306/yuelang_mall\nJWT_SECRET=请替换为32位以上随机密钥\nADMIN_DEFAULT_PASSWORD=你的强密码`,
                },
                postgres: {
                  cmd: 'JWT_SECRET="请替换为32位随机密钥" ADMIN_DEFAULT_PASSWORD="请设置强密码" docker compose -f docker-compose.postgres.yml up -d --build',
                  env: `DB_CLIENT=postgres\nDATABASE_URL=postgresql://yuelang:你的密码@你的PG地址:5432/yuelang_mall\nDB_SSL=true\nJWT_SECRET=请替换为32位以上随机密钥\nADMIN_DEFAULT_PASSWORD=你的强密码`,
                },
                sqlite: {
                  cmd: 'JWT_SECRET="请替换为32位随机密钥" ADMIN_DEFAULT_PASSWORD="请设置强密码" docker compose up -d --build',
                  env: `DB_CLIENT=sqlite\nDB_PATH=./server/data/yuelang.db\nJWT_SECRET=请替换为32位以上随机密钥\nADMIN_DEFAULT_PASSWORD=你的强密码`,
                },
              };
              const cur = snippets[deployPreset];
              return (
                <div className="mt-4 space-y-4">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-[12px] font-semibold text-slate-700">
                      <span>1. 云主机 Docker Compose 一键部署命令</span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(cur.cmd);
                          onNotify('已复制 Docker 一键部署命令');
                        }}
                        className="inline-flex items-center gap-1 text-[#140B8C] hover:underline"
                      >
                        <Copy size={12} /> 复制命令
                      </button>
                    </div>
                    <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3.5 font-mono text-[12px] text-emerald-300">
                      {cur.cmd}
                    </pre>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-[12px] font-semibold text-slate-700">
                      <span>2. 连接外部托管云数据库环境变量（写入 .env 后执行 npm run db:check 自检）</span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(cur.env);
                          onNotify('已复制环境变量模板');
                        }}
                        className="inline-flex items-center gap-1 text-[#140B8C] hover:underline"
                      >
                        <Copy size={12} /> 复制 .env 配置
                      </button>
                    </div>
                    <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3.5 font-mono text-[12px] text-sky-200">
                      {cur.env}
                    </pre>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
