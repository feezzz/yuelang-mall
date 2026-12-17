import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  Waves,
} from 'lucide-react';
import {
  AdminDashboardData,
  adminApi,
  getAdminToken,
  setAdminToken,
} from '../services/api';
import { AdminBanners } from './AdminBanners';
import { AdminBrands } from './AdminBrands';
import { AdminCrm } from './AdminCrm';
import { AdminDashboard } from './AdminDashboard';
import { AdminMarketing } from './AdminMarketing';
import { AdminOrders } from './AdminOrders';
import { AdminProducts } from './AdminProducts';
import { AdminSystem } from './AdminSystem';

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'orders'
  | 'brands'
  | 'banners'
  | 'marketing'
  | 'crm'
  | 'system';

interface AdminAppProps {
  onGoStorefront: () => void;
}

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: '经营概览', icon: LayoutDashboard },
  { id: 'products', label: '商品管理', icon: Package },
  { id: 'orders', label: '订单与发货', icon: ShoppingBag },
  { id: 'brands', label: '品牌馆管理', icon: Award },
  { id: 'banners', label: '首页装修', icon: ImageIcon },
  { id: 'marketing', label: '卡券与会员', icon: Ticket },
  { id: 'crm', label: '团购与分销', icon: Briefcase },
  { id: 'system', label: '系统与日志', icon: ShieldCheck },
];

export function AdminApp({ onGoStorefront }: AdminAppProps) {
  const [adminUser, setAdminUser] = useState<{
    username: string;
    displayName: string;
  } | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [dashboardData, setDashboardData] = useState<AdminDashboardData | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Login form state
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('yuelang2026');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const loadDashboard = useCallback(async () => {
    setLoadingDash(true);
    try {
      const data = await adminApi.dashboard();
      setDashboardData(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : '拉取经营数据失败');
    } finally {
      setLoadingDash(false);
    }
  }, [notify]);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    adminApi
      .me()
      .then((res) => {
        setAdminUser(res.admin);
        return loadDashboard();
      })
      .catch(() => {
        setAdminToken(null);
      })
      .finally(() => setCheckingAuth(false));
  }, [loadDashboard]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await adminApi.login(username, password);
      setAdminToken(res.token);
      setAdminUser(res.admin);
      void loadDashboard();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : '登录失败');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setAdminToken(null);
    setAdminUser(null);
    setDashboardData(null);
  };

  const handleResetDb = async () => {
    if (!window.confirm('确认将 SQLite 数据库重置为初始演示数据吗？（自定义修改将被还原）')) return;
    try {
      const res = await adminApi.resetDatabase();
      notify(res.message);
      await loadDashboard();
    } catch (err) {
      notify(err instanceof Error ? err.message : '重置失败');
    }
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-[13px] text-slate-500">
        正在校验商家后台登录态...
      </div>
    );
  }

  // Admin Login Gate
  if (!adminUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_15%_15%,#1E1B4B_0%,#0B1020_58%,#05070E_100%)] p-4">
        <div className="w-full max-w-[400px] rounded-2xl border border-white/10 bg-white p-7 shadow-2xl">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#140B8C] text-[#A9F92E]">
              <Waves size={22} strokeWidth={2.4} />
            </span>
            <div>
              <h1 className="text-[18px] font-black text-slate-900">跃浪体育 · 商家管理后台</h1>
              <p className="text-[11.5px] text-slate-400">全栈云数据库驱动 · 商品/订单/会员运营中枢</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4 text-[13px]">
            <div>
              <label htmlFor="admin-user" className="block text-[12px] font-semibold text-slate-700">
                管理员账号
              </label>
              <input
                id="admin-user"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 focus:border-[#140B8C] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="admin-pass" className="block text-[12px] font-semibold text-slate-700">
                密码
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 focus:border-[#140B8C] focus:outline-none"
              />
            </div>

            {loginError && (
              <div className="rounded-lg bg-rose-50 px-3 py-2 text-[12px] font-medium text-rose-700">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#140B8C] py-3 text-[13.5px] font-bold text-white shadow-sm hover:bg-[#1e12b5] disabled:opacity-60"
            >
              <Lock size={14} />
              {loggingIn ? '登录中...' : '登录商家后台'}
            </button>
          </form>

          <div className="mt-4 rounded-xl bg-slate-50 p-3 text-[11.5px] text-slate-500">
            默认演示账号：<code className="font-mono font-bold text-slate-800">admin</code> / 密码：
            <code className="font-mono font-bold text-slate-800">yuelang2026</code>
          </div>

          <button
            type="button"
            onClick={onGoStorefront}
            className="mt-4 flex w-full items-center justify-center gap-1.5 text-[12px] font-semibold text-[#140B8C] hover:underline"
          >
            返回小程序商城前端预览 <ExternalLink size={13} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Left Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[236px] shrink-0 flex-col border-r border-slate-200/80 bg-white lg:flex">
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#140B8C] text-[#A9F92E]">
            <Waves size={19} strokeWidth={2.4} />
          </span>
          <div>
            <div className="text-[15px] font-black leading-tight text-slate-900">跃浪体育</div>
            <div className="text-[10.5px] font-medium text-slate-400">商家运营管理后台</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            const badge =
              id === 'orders' && dashboardData
                ? dashboardData.kpis.toShipCount + dashboardData.kpis.refundCount
                : id === 'crm' && dashboardData
                  ? dashboardData.kpis.pendingLeads + dashboardData.kpis.pendingDistributors
                  : 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  if (id === 'dashboard') void loadDashboard();
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#140B8C] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon size={16} />
                  {label}
                </span>
                {badge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-[#A9F92E] text-[#140B8C]' : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-100 p-3">
          <button
            type="button"
            onClick={onGoStorefront}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#EEF1FF] px-3 py-2.5 text-[12.5px] font-bold text-[#140B8C] transition-colors hover:bg-indigo-100"
          >
            打开小程序商城预览 <ExternalLink size={13} />
          </button>
          <div className="flex items-center justify-between px-2 pt-1 text-[11.5px] text-slate-500">
            <span>{adminUser.displayName}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-600"
            >
              <LogOut size={13} /> 退出
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile/Tablet Topbar */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2 font-black text-slate-900">
            <Waves size={18} className="text-[#140B8C]" />
            <span>跃浪商家后台</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onGoStorefront}
              className="rounded-lg bg-[#EEF1FF] px-2.5 py-1.5 text-[11.5px] font-bold text-[#140B8C]"
            >
              商城预览 ↗
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11.5px] text-slate-600"
            >
              退出
            </button>
          </div>
          <div className="no-scrollbar flex w-full gap-1.5 overflow-x-auto pt-1">
            {NAV_ITEMS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[12px] font-semibold ${
                  activeTab === id ? 'bg-[#140B8C] text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1220px] flex-1 p-5 lg:p-7">
          {activeTab === 'dashboard' && (
            <AdminDashboard
              data={dashboardData}
              loading={loadingDash}
              onRefresh={() => void loadDashboard()}
              onJumpTab={(t) => setActiveTab(t)}
              onResetDb={() => void handleResetDb()}
            />
          )}
          {activeTab === 'products' && <AdminProducts onNotify={notify} />}
          {activeTab === 'orders' && (
            <AdminOrders onNotify={notify} onDataChanged={() => void loadDashboard()} />
          )}
          {activeTab === 'brands' && <AdminBrands onNotify={notify} />}
          {activeTab === 'banners' && <AdminBanners onNotify={notify} />}
          {activeTab === 'marketing' && <AdminMarketing onNotify={notify} />}
          {activeTab === 'crm' && (
            <AdminCrm onNotify={notify} onDataChanged={() => void loadDashboard()} />
          )}
          {activeTab === 'system' && <AdminSystem onNotify={notify} />}
        </main>
      </div>

      {/* Admin Toast */}
      {toast && (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-[70] rounded-xl bg-slate-900 px-4 py-3 text-[13px] font-medium text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
