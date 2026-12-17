import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BRANDS as FALLBACK_BRANDS } from '../data/brands';
import {
  DEFAULT_ADDRESSES,
  HERO_SLIDES as FALLBACK_BANNERS,
  HeroSlide,
  INITIAL_COUPONS,
} from '../data/content';
import { PRODUCTS as FALLBACK_PRODUCTS } from '../data/products';
import { storeApi } from '../services/api';
import {
  ActiveModal,
  BrandItem,
  CartItem,
  CatalogFilter,
  Coupon,
  MainTab,
  MemberState,
  Order,
  OrderStatus,
  Product,
  ShippingAddress,
  SubView,
} from '../types/mall';

const CART_STORAGE_KEY = 'yuelang_mall_cart_v2';

interface LocalCartState {
  cart: CartItem[];
  favorites: string[];
  selectedAddressId: string;
}

const DEFAULT_LOCAL: LocalCartState = {
  cart: [],
  favorites: [],
  selectedAddressId: DEFAULT_ADDRESSES[0].id,
};

function loadLocalCart(): LocalCartState {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return DEFAULT_LOCAL;
    return { ...DEFAULT_LOCAL, ...(JSON.parse(raw) as Partial<LocalCartState>) };
  } catch {
    return DEFAULT_LOCAL;
  }
}

const DEFAULT_MEMBER: MemberState = {
  isActivated: false,
  nickname: '微信用户',
  phone: '',
  levelName: '普通游客',
  discountRate: 1,
  points: 0,
  checkedInToday: false,
  checkInStreak: 0,
  isDistributor: false,
};

interface MallContextValue {
  // Backend connection & live DB catalog
  isBackendConnected: boolean;
  dbDialect: 'sqlite' | 'postgres' | 'mysql';
  isLoadingStore: boolean;
  brands: BrandItem[];
  banners: HeroSlide[];
  products: Product[];
  getProduct: (id: string) => Product | undefined;
  refreshStore: () => Promise<void>;

  // Navigation
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  subView: SubView;
  openList: (filter: CatalogFilter) => void;
  openProductDetail: (productId: string) => void;
  openCheckout: (directItems?: CartItem[]) => void;
  openOrders: (status?: OrderStatus | 'all') => void;
  goBack: () => void;

  // Modals & Quick SKU
  activeModal: ActiveModal;
  setActiveModal: (modal: ActiveModal) => void;
  skuSheetProduct: Product | null;
  skuSheetMode: 'cart' | 'buy';
  openSkuSheet: (product: Product, mode?: 'cart' | 'buy') => void;
  closeSkuSheet: () => void;

  // Domain state
  cart: CartItem[];
  member: MemberState;
  coupons: Coupon[];
  orders: Order[];
  favorites: string[];
  addresses: ShippingAddress[];
  selectedAddressId: string;
  setSelectedAddressId: (id: string) => void;

  // Cart actions
  addToCart: (product: Product, color: string, size: string, quantity?: number) => void;
  updateCartQty: (key: string, delta: number) => void;
  toggleCartItem: (key: string) => void;
  toggleAllCart: (selected: boolean) => void;
  removeCartItem: (key: string) => void;
  cartTotalCount: number;

  // Member & Marketing actions (Backed by SQLite API)
  activateMember: (phone: string, nickname?: string) => Promise<void>;
  performCheckIn: () => Promise<boolean>;
  redeemPointsItem: (item: {
    title: string;
    points: number;
    couponAmount?: number;
    couponMinSpend?: number;
  }) => Promise<boolean>;
  applyDistributor: (name: string, phone: string, team: string) => Promise<void>;
  submitGroupBuyLead: (orgName: string, contact: string, quantityRange: string) => Promise<boolean>;
  updateNickname: (nickname: string) => Promise<void>;
  toggleFavorite: (productId: string) => void;

  // Order actions (Backed by SQLite API)
  placeOrder: (params: {
    items: CartItem[];
    couponId?: string;
    remark?: string;
    payImmediately: boolean;
  }) => Promise<Order | null>;
  updateOrderStatus: (orderId: string, nextStatus: OrderStatus, refundReason?: string) => Promise<void>;

  // Toast & Demo utilities
  toastMessage: string | null;
  showToast: (msg: string) => void;
  resetDemoData: () => void;
  seedSampleCartAndOrder: () => void;
}

const MallContext = createContext<MallContextValue | null>(null);

export function MallProvider({ children }: { children: React.ReactNode }) {
  const [localState, setLocalState] = useState<LocalCartState>(loadLocalCart);
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [dbDialect, setDbDialect] = useState<'sqlite' | 'postgres' | 'mysql'>('sqlite');
  const [isLoadingStore, setIsLoadingStore] = useState(true);

  const [brands, setBrands] = useState<BrandItem[]>(FALLBACK_BRANDS);
  const [banners, setBanners] = useState<HeroSlide[]>(FALLBACK_BANNERS);
  const [products, setProducts] = useState<Product[]>(FALLBACK_PRODUCTS);
  const [member, setMember] = useState<MemberState>(DEFAULT_MEMBER);
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [orders, setOrders] = useState<Order[]>([]);

  const [activeTab, setActiveTabState] = useState<MainTab>('home');
  const [viewStack, setViewStack] = useState<SubView[]>([]);
  const [activeModal, setActiveModal] = useState<ActiveModal>({ type: 'none' });
  const [skuSheetProduct, setSkuSheetProduct] = useState<Product | null>(null);
  const [skuSheetMode, setSkuSheetMode] = useState<'cart' | 'buy'>('cart');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(localState));
    } catch {
      // ignore
    }
  }, [localState]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const refreshStore = useCallback(async () => {
    try {
      const data = await storeApi.bootstrap();
      setBrands(data.brands.length > 0 ? data.brands : FALLBACK_BRANDS);
      setBanners(data.banners.length > 0 ? data.banners : FALLBACK_BANNERS);
      setProducts(data.products);
      setMember(data.member);
      setCoupons(data.coupons);
      setOrders(data.orders);
      if (data.dbDialect) setDbDialect(data.dbDialect);
      setIsBackendConnected(true);
    } catch {
      setIsBackendConnected(false);
    } finally {
      setIsLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    void refreshStore();
    // Auto-sync when returning to this browser tab (e.g. after editing in /admin)
    const onFocus = () => {
      void refreshStore();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshStore]);

  const getProduct = useCallback(
    (id: string) => products.find((p) => p.id === id),
    [products],
  );

  const subView: SubView = viewStack.length > 0 ? viewStack[viewStack.length - 1] : { type: 'none' };

  const setActiveTab = useCallback((tab: MainTab) => {
    setActiveTabState(tab);
    setViewStack([]);
  }, []);

  const pushView = useCallback((next: SubView) => {
    setViewStack((prev) => [...prev, next]);
  }, []);

  const goBack = useCallback(() => {
    setViewStack((prev) => prev.slice(0, -1));
  }, []);

  const openList = useCallback((filter: CatalogFilter) => pushView({ type: 'list', filter }), [pushView]);
  const openProductDetail = useCallback((productId: string) => pushView({ type: 'detail', productId }), [pushView]);
  const openCheckout = useCallback((directItems?: CartItem[]) => pushView({ type: 'checkout', directItems }), [pushView]);
  const openOrders = useCallback(
    (initialStatus: OrderStatus | 'all' = 'all') => pushView({ type: 'orders', initialStatus }),
    [pushView],
  );

  const openSkuSheet = useCallback((product: Product, mode: 'cart' | 'buy' = 'cart') => {
    setSkuSheetProduct(product);
    setSkuSheetMode(mode);
  }, []);

  const closeSkuSheet = useCallback(() => setSkuSheetProduct(null), []);

  const addToCart = useCallback(
    (product: Product, color: string, size: string, quantity = 1) => {
      const key = `${product.id}__${color}__${size}`;
      setLocalState((prev) => {
        const existing = prev.cart.find((c) => c.key === key);
        const nextCart = existing
          ? prev.cart.map((c) =>
              c.key === key ? { ...c, quantity: c.quantity + quantity, selected: true } : c,
            )
          : [...prev.cart, { key, productId: product.id, color, size, quantity, selected: true }];
        return { ...prev, cart: nextCart };
      });
      showToast('已加入购物车');
    },
    [showToast],
  );

  const updateCartQty = useCallback((key: string, delta: number) => {
    setLocalState((prev) => ({
      ...prev,
      cart: prev.cart
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0),
    }));
  }, []);

  const toggleCartItem = useCallback((key: string) => {
    setLocalState((prev) => ({
      ...prev,
      cart: prev.cart.map((c) => (c.key === key ? { ...c, selected: !c.selected } : c)),
    }));
  }, []);

  const toggleAllCart = useCallback((selected: boolean) => {
    setLocalState((prev) => ({
      ...prev,
      cart: prev.cart.map((c) => ({ ...c, selected })),
    }));
  }, []);

  const removeCartItem = useCallback(
    (key: string) => {
      setLocalState((prev) => ({
        ...prev,
        cart: prev.cart.filter((c) => c.key !== key),
      }));
      showToast('已移出购物车');
    },
    [showToast],
  );

  const activateMember = useCallback(
    async (phone: string, nickname?: string) => {
      try {
        await storeApi.activateMember(phone, nickname);
        await refreshStore();
        showToast('会员激活成功！已赠送 200 积分与 ¥50 专属券');
      } catch (err) {
        showToast(err instanceof Error ? err.message : '会员激活失败');
      }
    },
    [refreshStore, showToast],
  );

  const performCheckIn = useCallback(async () => {
    try {
      const res = await storeApi.checkIn();
      await refreshStore();
      if (res.checkedIn) {
        showToast(`签到成功！积分 +${res.reward ?? 20}`);
        return true;
      }
      showToast(res.message || '今天已经签到过了哦');
      return false;
    } catch (err) {
      showToast(err instanceof Error ? err.message : '签到失败');
      return false;
    }
  }, [refreshStore, showToast]);

  const redeemPointsItem = useCallback(
    async (item: {
      title: string;
      points: number;
      couponAmount?: number;
      couponMinSpend?: number;
    }) => {
      try {
        await storeApi.redeemPoints(item);
        await refreshStore();
        showToast(`兑换成功：${item.title}`);
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : '兑换失败');
        return false;
      }
    },
    [refreshStore, showToast],
  );

  const applyDistributor = useCallback(
    async (name: string, phone: string, team: string) => {
      try {
        await storeApi.applyDistributor({ name, phone, team });
        await refreshStore();
        showToast('分销员申请已提交，可在商家后台审核通过');
      } catch (err) {
        showToast(err instanceof Error ? err.message : '提交失败');
      }
    },
    [refreshStore, showToast],
  );

  const submitGroupBuyLead = useCallback(
    async (orgName: string, contact: string, quantityRange: string) => {
      try {
        await storeApi.submitGroupBuy({ orgName, contact, quantityRange });
        showToast('团购定制需求已写入数据库，商家后台已同步收到');
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : '提交失败');
        return false;
      }
    },
    [showToast],
  );

  const updateNickname = useCallback(
    async (nickname: string) => {
      if (!nickname.trim()) return;
      try {
        await storeApi.updateProfile(nickname.trim());
        await refreshStore();
        showToast('个人信息已更新');
      } catch (err) {
        showToast(err instanceof Error ? err.message : '更新失败');
      }
    },
    [refreshStore, showToast],
  );

  const toggleFavorite = useCallback(
    (productId: string) => {
      setLocalState((prev) => {
        const exists = prev.favorites.includes(productId);
        showToast(exists ? '已取消收藏' : '已加入收藏');
        return {
          ...prev,
          favorites: exists
            ? prev.favorites.filter((id) => id !== productId)
            : [...prev.favorites, productId],
        };
      });
    },
    [showToast],
  );

  const setSelectedAddressId = useCallback((id: string) => {
    setLocalState((prev) => ({ ...prev, selectedAddressId: id }));
  }, []);

  const placeOrder = useCallback(
    async ({
      items,
      couponId,
      remark,
      payImmediately,
    }: {
      items: CartItem[];
      couponId?: string;
      remark?: string;
      payImmediately: boolean;
    }): Promise<Order | null> => {
      const address =
        DEFAULT_ADDRESSES.find((a) => a.id === localState.selectedAddressId) ??
        DEFAULT_ADDRESSES[0];
      try {
        const res = await storeApi.createOrder({
          items: items.map((i) => ({
            productId: i.productId,
            color: i.color,
            size: i.size,
            quantity: i.quantity,
          })),
          couponId,
          address: {
            name: address.name,
            phone: address.phone,
            region: address.region,
            detail: address.detail,
          },
          remark,
          payImmediately,
        });
        const orderedKeys = new Set(items.map((i) => i.key));
        setLocalState((prev) => ({
          ...prev,
          cart: prev.cart.filter((c) => !orderedKeys.has(c.key)),
        }));
        await refreshStore();
        return res.order;
      } catch (err) {
        showToast(err instanceof Error ? err.message : '下单失败');
        return null;
      }
    },
    [localState.selectedAddressId, refreshStore, showToast],
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus, refundReason?: string) => {
      try {
        await storeApi.updateOrderStatus(orderId, nextStatus, refundReason);
        await refreshStore();
        const messages: Record<OrderStatus, string> = {
          unpaid: '订单已更新',
          to_ship: '模拟微信支付成功，等待商家后台发货',
          to_receive: '商家已发货（顺丰速运）',
          completed: '已确认收货，感谢选购跃浪体育！',
          refund: '已提交退款/售后申请，商家后台将尽快审核',
          cancelled: '订单已取消',
        };
        showToast(messages[nextStatus]);
      } catch (err) {
        showToast(err instanceof Error ? err.message : '操作失败');
      }
    },
    [refreshStore, showToast],
  );

  const resetDemoData = useCallback(() => {
    setLocalState(DEFAULT_LOCAL);
    setViewStack([]);
    setActiveTabState('home');
    setActiveModal({ type: 'none' });
    showToast('已清空本地购物车（如需重置数据库请在管理后台点击重置）');
  }, [showToast]);

  const seedSampleCartAndOrder = useCallback(() => {
    const p1 = products[0];
    const p2 = products[1];
    if (!p1 || !p2) return;
    setLocalState((prev) => ({
      ...prev,
      cart: [
        {
          key: `${p1.id}__${p1.sku.colors[0]}__${p1.sku.sizes[0]}`,
          productId: p1.id,
          color: p1.sku.colors[0],
          size: p1.sku.sizes[0],
          quantity: 1,
          selected: true,
        },
        {
          key: `${p2.id}__${p2.sku.colors[0]}__${p2.sku.sizes[0]}`,
          productId: p2.id,
          color: p2.sku.colors[0],
          size: p2.sku.sizes[0],
          quantity: 1,
          selected: true,
        },
      ],
    }));
    showToast('已往购物车加入 2 件热销商品，可直接体验下单并到后台发货');
  }, [products, showToast]);

  const cartTotalCount = useMemo(
    () => localState.cart.reduce((sum, item) => sum + item.quantity, 0),
    [localState.cart],
  );

  const value: MallContextValue = {
    isBackendConnected,
    dbDialect,
    isLoadingStore,
    brands,
    banners,
    products,
    getProduct,
    refreshStore,
    activeTab,
    setActiveTab,
    subView,
    openList,
    openProductDetail,
    openCheckout,
    openOrders,
    goBack,
    activeModal,
    setActiveModal,
    skuSheetProduct,
    skuSheetMode,
    openSkuSheet,
    closeSkuSheet,
    cart: localState.cart,
    member,
    coupons,
    orders,
    favorites: localState.favorites,
    addresses: DEFAULT_ADDRESSES,
    selectedAddressId: localState.selectedAddressId,
    setSelectedAddressId,
    addToCart,
    updateCartQty,
    toggleCartItem,
    toggleAllCart,
    removeCartItem,
    cartTotalCount,
    activateMember,
    performCheckIn,
    redeemPointsItem,
    applyDistributor,
    submitGroupBuyLead,
    updateNickname,
    toggleFavorite,
    placeOrder,
    updateOrderStatus,
    toastMessage,
    showToast,
    resetDemoData,
    seedSampleCartAndOrder,
  };

  return <MallContext.Provider value={value}>{children}</MallContext.Provider>;
}

export function useMall() {
  const ctx = useContext(MallContext);
  if (!ctx) throw new Error('useMall must be used inside MallProvider');
  return ctx;
}
