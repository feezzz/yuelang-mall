import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronLeft,
  CreditCard,
  Headset,
  Home,
  LayoutGrid,
  MoreHorizontal,
  ShoppingCart,
  UserRound,
} from 'lucide-react';
import { useMall } from '../store/MallContext';
import { MainTab } from '../types/mall';

interface WeChatShellProps {
  children: React.ReactNode;
}

const TAB_ITEMS: { id: MainTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: '商城首页', icon: Home },
  { id: 'category', label: '商品分类', icon: LayoutGrid },
  { id: 'cart', label: '购物车', icon: ShoppingCart },
  { id: 'member', label: '会员中心', icon: UserRound },
];

export function WeChatShell({ children }: WeChatShellProps) {
  const {
    isLoggedIn,
    activeTab,
    setActiveTab,
    subView,
    goBack,
    member,
    cartTotalCount,
    setActiveModal,
    showToast,
  } = useMall();

  const scrollRef = useRef<HTMLDivElement>(null);
  const [showBackTop, setShowBackTop] = useState(false);

  const isSubPage = subView.type !== 'none';

  // Reset scroll viewport to top whenever switching tabs or navigating into/out of subpages (DEF-008)
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    setShowBackTop(false);
  }, [activeTab, subView]);

  const getHeaderTitle = () => {
    if (subView.type === 'list') return subView.filter.title;
    if (subView.type === 'detail') return '商品详情';
    if (subView.type === 'checkout') return '确认订单';
    if (subView.type === 'orders') return '我的订单';
    if (activeTab === 'home') return '跃浪体育';
    if (activeTab === 'category') return '商品分类';
    if (activeTab === 'cart') return '购物车';
    return '会员中心';
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const top = e.currentTarget.scrollTop;
    setShowBackTop(top > 420);
  };

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Show the sticky member activation bar on all 4 main tabs when member is not yet activated (matching all 8 screenshots)
  const showMemberBanner = !member.isActivated && !isSubPage;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#F5F6F8] text-slate-900">
      {/* Simulated iOS/Android Status Bar + WeChat Mini Program Navigation Bar */}
      <header className="z-30 shrink-0 bg-white">
        <div className="flex items-center justify-between px-5 pt-2 pb-1 text-[11px] font-semibold text-slate-900 select-none">
          <span>19:06</span>
          <div className="flex items-center gap-1.5 text-[10px]">
            <span className="font-bold tracking-tight">5G</span>
            <div className="flex items-end gap-[1.5px]" aria-hidden="true">
              <span className="h-1.5 w-[2px] rounded-xs bg-slate-900" />
              <span className="h-2 w-[2px] rounded-xs bg-slate-900" />
              <span className="h-2.5 w-[2px] rounded-xs bg-slate-900" />
              <span className="h-3 w-[2px] rounded-xs bg-slate-900" />
            </div>
            <div className="flex items-center gap-0.5 rounded-[4px] border border-slate-800 px-1 py-[1px] text-[9px] font-bold">
              <span>86</span>
            </div>
          </div>
        </div>

        <div className="relative flex h-11 items-center justify-between px-3">
          {/* Left area: back button on subpages or non-occluding service pill on main tabs (DEF-007) */}
          <div className="flex w-20 items-center">
            {isSubPage ? (
              <button
                type="button"
                onClick={goBack}
                aria-label="返回上一页"
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-800 transition-colors hover:bg-slate-100 active:scale-95"
              >
                <ChevronLeft size={22} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveModal({ type: 'service' })}
                aria-label="联系在线客服"
                className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-indigo-50 hover:text-[#140B8C] active:scale-95"
              >
                <Headset size={13} className="text-[#140B8C]" strokeWidth={2.2} />
                <span>客服</span>
              </button>
            )}
          </div>

          {/* Center title */}
          <h1 className="max-w-[170px] truncate text-center text-[15px] font-semibold text-slate-900">
            {getHeaderTitle()}
          </h1>

          {/* Right authentic WeChat capsule button */}
          <div className="flex items-center rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-1 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <button
              type="button"
              aria-label="小程序更多菜单"
              onClick={() => showToast('转发好友 / 添加到我的小程序（演示模式）')}
              className="flex items-center justify-center pr-2 text-slate-900"
            >
              <MoreHorizontal size={16} strokeWidth={2.5} />
            </button>
            <span className="h-3.5 w-[1px] bg-slate-200" aria-hidden="true" />
            <button
              type="button"
              aria-label="回到商城首页"
              onClick={() => setActiveTab('home')}
              className="flex items-center justify-center pl-2 text-slate-900"
            >
              <span className="flex h-4 w-4 items-center justify-center rounded-full border-[1.7px] border-slate-900">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-900" />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Persistent Member Activation Bar (Matches every single screenshot!) */}
      {showMemberBanner && (
        <div className="z-20 flex shrink-0 items-center justify-between border-t border-b border-slate-100 bg-white px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="relative flex h-8 w-9 items-center justify-center rounded-md bg-gradient-to-br from-slate-800 to-slate-950 text-amber-200 shadow-xs">
              <CreditCard size={17} strokeWidth={2.1} />
              <span className="absolute -top-0.5 right-1 h-1.5 w-4 rounded-t-xs bg-amber-300/90" />
            </div>
            <div>
              <p className="text-[13px] font-semibold leading-tight text-slate-800">
                {isLoggedIn ? '您还没有激活会员' : '登录享受会员专享价与收藏同步'}
              </p>
              <p className="mt-0.5 text-[10px] leading-tight text-slate-400">
                {isLoggedIn ? '激活会员后，享受更多会员权益' : '支持手机号注册或一键体验演示账号'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(isLoggedIn ? { type: 'activate' } : { type: 'auth' })}
            className="shrink-0 rounded-full bg-[#111216] px-4 py-1.5 text-[12px] font-semibold text-white transition-transform hover:bg-slate-800 active:scale-95"
          >
            {isLoggedIn ? '会员激活' : '立即登录'}
          </button>
        </div>
      )}

      {/* Main Scrollable Viewport */}
      <main
        ref={scrollRef}
        onScroll={handleScroll}
        className="no-scrollbar relative flex-1 overflow-y-auto overflow-x-hidden"
      >
        {children}
      </main>

      {/* Floating Back-to-Top Control (Appears only after scrolling past fold so it never occludes initial quick actions) */}
      {(!isSubPage || subView.type === 'list') && activeTab !== 'cart' && showBackTop && (
        <div className="pointer-events-none absolute right-2.5 bottom-[72px] z-20 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="返回顶部"
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-slate-100 bg-white/95 text-slate-700 shadow-[0_4px_14px_rgba(15,23,42,0.12)] transition-transform active:scale-90"
          >
            <ArrowUp size={16} strokeWidth={2.2} />
          </button>
        </div>
      )}

      {/* Bottom 4-Tab Bar (Hidden on deep subpages like Detail/Checkout) */}
      {!isSubPage && (
        <nav
          aria-label="主导航"
          className="z-30 grid shrink-0 grid-cols-4 border-t border-slate-100 bg-white pb-2 pt-1.5 shadow-[0_-2px_10px_rgba(15,23,42,0.03)]"
        >
          {TAB_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  scrollRef.current?.scrollTo({ top: 0 });
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-0.5 transition-colors ${
                  isActive ? 'text-[#E12B38]' : 'text-slate-600'
                }`}
              >
                <span className="relative">
                  <Icon size={21} strokeWidth={isActive ? 2.2 : 1.7} />
                  {id === 'cart' && cartTotalCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 flex min-w-[16px] items-center justify-center rounded-full bg-[#E12B38] px-1 py-[1px] text-[9px] font-bold leading-none text-white">
                      {cartTotalCount > 99 ? '99+' : cartTotalCount}
                    </span>
                  )}
                </span>
                <span className={`text-[10px] ${isActive ? 'font-semibold' : 'font-normal'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
