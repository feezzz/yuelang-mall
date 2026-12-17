import { useEffect, useState } from 'react';
import {
  Database,
  LayoutDashboard,
  Maximize2,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { AdminApp } from './admin/AdminApp';
import { AfterSaleModal } from './components/AfterSaleModal';
import { AuthModal } from './components/AuthModal';
import { CheckInModal } from './components/CheckInModal';
import { CustomerServiceModal } from './components/CustomerServiceModal';
import { FavoritesDrawer } from './components/FavoritesDrawer';
import { GroupBuyModal } from './components/GroupBuyModal';
import { InfoDrawer } from './components/InfoDrawer';
import { LogisticsModal } from './components/LogisticsModal';
import { MemberActivateModal } from './components/MemberActivateModal';
import { SkuSheet } from './components/SkuSheet';
import { WeChatShell } from './components/WeChatShell';
import { CartPage } from './pages/CartPage';
import { CategoryPage } from './pages/CategoryPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { MemberPage } from './pages/MemberPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductListPage } from './pages/ProductListPage';
import { MallProvider, useMall } from './store/MallContext';

function MiniProgramViewport() {
  const { activeTab, subView, toastMessage } = useMall();

  const renderPage = () => {
    if (subView.type === 'list') return <ProductListPage filter={subView.filter} />;
    if (subView.type === 'detail') return <ProductDetailPage productId={subView.productId} />;
    if (subView.type === 'checkout') return <CheckoutPage directItems={subView.directItems} />;
    if (subView.type === 'orders') return <OrdersPage initialStatus={subView.initialStatus} />;

    switch (activeTab) {
      case 'home':
        return <HomePage />;
      case 'category':
        return <CategoryPage />;
      case 'cart':
        return <CartPage />;
      case 'member':
        return <MemberPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden [transform:translateZ(0)]">
      <WeChatShell>{renderPage()}</WeChatShell>

      {/* Modals & Sheets scoped cleanly inside the Mini Program viewport */}
      <SkuSheet />
      <AuthModal />
      <FavoritesDrawer />
      <LogisticsModal />
      <AfterSaleModal />
      <MemberActivateModal />
      <CheckInModal />
      <CustomerServiceModal />
      <GroupBuyModal />
      <InfoDrawer />

      {/* Native-style Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute top-1/2 left-1/2 z-[60] max-w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-slate-900/88 px-4 py-2.5 text-center text-[12.5px] font-medium text-white shadow-lg backdrop-blur-xs animate-fade-in"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

function DemoWorkspace({ onOpenAdmin }: { onOpenAdmin: () => void }) {
  const {
    isLoggedIn,
    member,
    demoLoginCustomer,
    logoutCustomer,
    isBackendConnected,
    dbDialect,
    refreshStore,
    resetDemoData,
    seedSampleCartAndOrder,
    setActiveTab,
    setActiveModal,
    showToast,
  } = useMall();
  const [phoneFrame, setPhoneFrame] = useState(true);

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[radial-gradient(circle_at_20%_15%,#1E1B4B_0%,#0B1020_55%,#05070E_100%)] sm:p-6">
      <div className="flex w-full max-w-[980px] flex-col items-center justify-center gap-8 lg:flex-row lg:items-center">
        {/* Main Mini Program Phone Container */}
        <div
          className={
            phoneFrame
              ? 'relative h-[100dvh] w-full overflow-hidden bg-white sm:h-[844px] sm:w-[390px] sm:shrink-0 sm:rounded-[42px] sm:border-[10px] sm:border-slate-900 sm:shadow-[0_28px_80px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.12)]'
              : 'relative h-[100dvh] w-full max-w-[480px] overflow-hidden bg-white shadow-2xl'
          }
        >
          <MiniProgramViewport />
        </div>

        {/* Desktop Full-Stack Control Panel */}
        <aside className="hidden w-[332px] shrink-0 flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-5 text-slate-100 backdrop-blur-md lg:flex">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A9F92E]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#A9F92E]">
                <Sparkles size={12} /> 全栈联动演示版
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                  isBackendConnected ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                <Database size={12} />
                {isBackendConnected
                  ? `${dbDialect === 'postgres' ? 'PostgreSQL' : dbDialect === 'mysql' ? 'MySQL' : 'SQLite'} 已连接`
                  : '离线模式'}
              </span>
            </div>
            <h2 className="mt-2.5 text-[20px] font-black tracking-wide text-white">
              跃浪体育 · 商城 &amp; 后台
            </h2>
            <p className="mt-1.5 text-[12px] leading-relaxed text-slate-300">
              前后台共用同一套 SQLite 数据库。点击下方按钮进入商家管理后台修改商品价格、库存、轮播图或给订单发货，小程序端实时同步。
            </p>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-3.5">
            <button
              type="button"
              onClick={onOpenAdmin}
              className="flex w-full items-center justify-between rounded-xl bg-[#A9F92E] px-4 py-3 text-[13px] font-black text-[#110870] shadow-sm transition-transform hover:brightness-105 active:scale-[0.98]"
            >
              <span className="flex items-center gap-2">
                <LayoutDashboard size={16} /> 进入商家运营管理后台
              </span>
              <span>/admin →</span>
            </button>

            <button
              type="button"
              onClick={() => {
                void refreshStore().then(() => showToast('已从 SQLite 数据库同步最新商品与订单'));
              }}
              className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3.5 py-2 text-[12px] font-medium text-white transition-colors hover:bg-white/15"
            >
              <span className="flex items-center gap-2">
                <RefreshCw size={13} /> 同步最新后台数据
              </span>
              <span>↻</span>
            </button>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-3.5">
            <div className="text-[11px] font-semibold tracking-wider text-slate-400">
              快捷体验场景
            </div>
            <button
              type="button"
              onClick={() => {
                if (isLoggedIn) {
                  logoutCustomer();
                } else {
                  void demoLoginCustomer();
                }
              }}
              className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3.5 py-2 text-[12px] font-medium text-white transition-colors hover:bg-white/15"
            >
              <span>
                {isLoggedIn ? `当前已登录：${member.nickname}（点此退出）` : '一键登录演示会员账号'}
              </span>
              <span>→</span>
            </button>
            <button
              type="button"
              onClick={() => {
                seedSampleCartAndOrder();
                setActiveTab('cart');
              }}
              className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3.5 py-2 text-[12px] font-medium text-white transition-colors hover:bg-white/15"
            >
              <span>一键加购 2 件热销商品去下单</span>
              <span>→</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal({ type: 'favorites' })}
              className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3.5 py-2 text-[12px] font-medium text-white transition-colors hover:bg-white/15"
            >
              <span>查看我的收藏（数据库同步）</span>
              <span>→</span>
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2 text-[12px] font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <RotateCcw size={13} /> 清空本地购物车
            </button>
          </div>

          <div className="border-t border-white/10 pt-3.5">
            <button
              type="button"
              onClick={() => setPhoneFrame((v) => !v)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900/70 py-2 text-[12px] font-medium text-slate-200 ring-1 ring-white/10 hover:bg-slate-900"
            >
              {phoneFrame ? <Maximize2 size={13} /> : <Smartphone size={13} />}
              {phoneFrame ? '切换为无边框全高视图' : '切换回手机外壳视图'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
    }
  };

  if (pathname.startsWith('/admin')) {
    return <AdminApp onGoStorefront={() => navigate('/')} />;
  }

  return (
    <MallProvider>
      <DemoWorkspace onOpenAdmin={() => navigate('/admin')} />
    </MallProvider>
  );
}

export default App;
