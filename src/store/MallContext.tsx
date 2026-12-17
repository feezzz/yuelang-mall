import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BRANDS as FALLBACK_BRANDS } from '../data/brands';
import {
  DEFAULT_ADDRESSES,
  HERO_SLIDES as FALLBACK_BANNERS,
  HeroSlide,
  POINTS_MALL_ITEMS as FALLBACK_POINTS_ITEMS,
} from '../data/content';
import { PRODUCTS as FALLBACK_PRODUCTS } from '../data/products';
import { getCustomerToken, setCustomerToken, storeApi } from '../services/api';
import {
  ActiveModal,
  AfterSaleType,
  BrandItem,
  CartItem,
  CatalogFilter,
  Coupon,
  MainTab,
  MemberState,
  Order,
  OrderStatus,
  PointsLog,
  PointsMallItem,
  Product,
  ShippingAddress,
  SubView,
} from '../types/mall';

const CART_STORAGE_KEY = 'yuelang_mall_cart_v2';

interface LocalCartState {
  cart: CartItem[];
  selectedAddressId: string;
}

const DEFAULT_LOCAL: LocalCartState = {
  cart: [],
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

const GUEST_MEMBER: MemberState = {
  isActivated: false,
  nickname: '未登录访客',
  phone: '',
  levelName: '游客',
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
  pointsItems: PointsMallItem[];
  pointsLogs: PointsLog[];
  getProduct: (id: string) => Product | undefined;
  refreshStore: () => Promise<void>;

  // Customer Auth
  isLoggedIn: boolean;
  loginCustomer: (phone: string, password: string) => Promise<boolean>;
  registerCustomer: (phone: string, password: string, nickname?: string) => Promise<boolean>;
  demoLoginCustomer: () => Promise<boolean>;
  logoutCustomer: () => void;
  requireLogin: (actionLabel?: string) => boolean;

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
  selectedCouponId: string | null;
  setSelectedCouponId: (id: string | null) => void;
  useCouponNow: (coupon: Coupon) => void;

  // Cart actions
  addToCart: (product: Product, color: string, size: string, quantity?: number) => void;
  updateCartQty: (key: string, delta: number) => void;
  toggleCartItem: (key: string) => void;
  toggleAllCart: (selected: boolean) => void;
  removeCartItem: (key: string) => void;
  cartTotalCount: number;

  // Protected Member, Favorites & After-Sales actions (Backed by DB API)
  activateMember: (phone: string, nickname?: string) => Promise<void>;
  performCheckIn: () => Promise<boolean>;
  redeemPointsItem: (
    itemId: string,
    address?: ShippingAddress,
  ) => Promise<{ ok: boolean; kind?: 'gift' | 'coupon'; orderId?: string; couponId?: string }>;
  applyDistributor: (name: string, phone: string, team: string) => Promise<void>;
  submitGroupBuyLead: (orgName: string, contact: string, quantityRange: string) => Promise<boolean>;
  updateNickname: (nickname: string) => Promise<void>;
  toggleFavorite: (productId: string) => Promise<void>;

  // Order & After-Sales actions
  placeOrder: (params: {
    items: CartItem[];
    couponId?: string;
    remark?: string;
    payImmediately: boolean;
  }) => Promise<Order | null>;
  updateOrderStatus: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
  createAfterSale: (params: {
    orderId: string;
    type: AfterSaleType;
    reason: string;
    description?: string;
  }) => Promise<boolean>;
  submitReturnShip: (ticketId: string, carrier: string, trackingNo: string) => Promise<boolean>;
  cancelAfterSale: (ticketId: string) => Promise<boolean>;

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
  const [pointsItems, setPointsItems] = useState<PointsMallItem[]>(() =>
    FALLBACK_POINTS_ITEMS.map((i, idx) => ({
      id: i.id,
      title: i.title,
      itemType: i.couponAmount ? 'coupon' : 'gift',
      points: i.points,
      stock: i.stock,
      redeemedCount: 0,
      image: i.image,
      tag: i.tag,
      couponAmount: i.couponAmount ?? 0,
      couponMinSpend: i.couponMinSpend ?? 0,
      sortOrder: idx + 1,
      isActive: true,
    })),
  );
  const [pointsLogs, setPointsLogs] = useState<PointsLog[]>([]);
  const [member, setMember] = useState<MemberState>(GUEST_MEMBER);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => Boolean(getCustomerToken()));
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [selectedCouponId, setSelectedCouponId] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);

  const [activeTab, setActiveTabState] = useState<MainTab>('home');
  const [viewStack, setViewStack] = useState<SubView[]>([]);
  const [activeModal, setActiveModalState] = useState<ActiveModal>({ type: 'none' });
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
      if (Array.isArray(data.pointsItems)) {
        setPointsItems(data.pointsItems);
      }
      if (data.member) {
        setMember(data.member);
        setIsLoggedIn(true);
        setCoupons(data.coupons);
        setOrders(data.orders);
        setFavorites(data.favorites ?? []);
        setPointsLogs(data.pointsLogs ?? []);
      } else {
        setMember(GUEST_MEMBER);
        setIsLoggedIn(false);
        setCoupons([]);
        setOrders([]);
        setFavorites([]);
        setPointsLogs([]);
        if (getCustomerToken()) setCustomerToken(null);
      }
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
    const onFocus = () => {
      void refreshStore();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshStore]);

  const requireLogin = useCallback(
    (actionLabel?: string) => {
      if (isLoggedIn) return true;
      setActiveModalState({ type: 'auth' });
      if (actionLabel) showToast(`请先登录后再${actionLabel}`);
      return false;
    },
    [isLoggedIn, showToast],
  );

  const setActiveModal = useCallback(
    (modal: ActiveModal) => {
      const protectedModals = [
        'activate',
        'checkin',
        'coupons',
        'points_mall',
        'distributor',
        'profile',
        'favorites',
        'logistics',
        'after_sale',
      ];
      if (protectedModals.includes(modal.type) && !isLoggedIn) {
        setActiveModalState({ type: 'auth' });
        showToast('请先登录会员账号');
        return;
      }
      setActiveModalState(modal);
    },
    [isLoggedIn, showToast],
  );

  const loginCustomer = useCallback(
    async (phone: string, password: string) => {
      try {
        const res = await storeApi.login({ phone, password });
        setCustomerToken(res.token);
        setIsLoggedIn(true);
        await refreshStore();
        setActiveModalState({ type: 'none' });
        showToast(`欢迎回来，${res.member.nickname}！`);
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : '登录失败');
        return false;
      }
    },
    [refreshStore, showToast],
  );

  const registerCustomer = useCallback(
    async (phone: string, password: string, nickname?: string) => {
      try {
        const res = await storeApi.register({ phone, password, nickname });
        setCustomerToken(res.token);
        setIsLoggedIn(true);
        await refreshStore();
        setActiveModalState({ type: 'none' });
        showToast('注册成功！已赠送 50 迎新积分与 ¥20 满减券');
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : '注册失败');
        return false;
      }
    },
    [refreshStore, showToast],
  );

  const demoLoginCustomer = useCallback(async () => {
    try {
      const res = await storeApi.demoLogin();
      setCustomerToken(res.token);
      setIsLoggedIn(true);
      await refreshStore();
      setActiveModalState({ type: 'none' });
      showToast(`已一键登录演示账号：${res.member.nickname}`);
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : '演示账号登录失败');
      return false;
    }
  }, [refreshStore, showToast]);

  const logoutCustomer = useCallback(() => {
    setCustomerToken(null);
    setIsLoggedIn(false);
    setMember(GUEST_MEMBER);
    setCoupons([]);
    setSelectedCouponId(null);
    setOrders([]);
    setFavorites([]);
    setPointsLogs([]);
    setViewStack([]);
    setActiveModalState({ type: 'none' });
    showToast('已退出登录');
  }, [showToast]);

  const getProduct = useCallback((id: string) => products.find((p) => p.id === id), [products]);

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

  const openCheckout = useCallback(
    (directItems?: CartItem[]) => {
      if (!requireLogin('结算下单')) return;
      pushView({ type: 'checkout', directItems });
    },
    [pushView, requireLogin],
  );

  const openOrders = useCallback(
    (initialStatus: OrderStatus | 'all' = 'all') => {
      if (!requireLogin('查看订单')) return;
      pushView({ type: 'orders', initialStatus });
    },
    [pushView, requireLogin],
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

  const toggleFavorite = useCallback(
    async (productId: string) => {
      if (!requireLogin('收藏商品')) return;
      try {
        const res = await storeApi.toggleFavorite(productId);
        setFavorites(res.favorites);
        showToast(res.favorited ? '已收藏，可在「会员中心 → 我的收藏」查看' : '已取消收藏');
      } catch (err) {
        showToast(err instanceof Error ? err.message : '收藏操作失败');
      }
    },
    [requireLogin, showToast],
  );

  const activateMember = useCallback(
    async (phone: string, nickname?: string) => {
      if (!requireLogin('激活会员')) return;
      try {
        await storeApi.activateMember(phone, nickname);
        await refreshStore();
        showToast('会员激活成功！已赠送 200 积分与 ¥50 专属券');
      } catch (err) {
        showToast(err instanceof Error ? err.message : '会员激活失败');
      }
    },
    [refreshStore, requireLogin, showToast],
  );

  const performCheckIn = useCallback(async () => {
    if (!requireLogin('每日签到')) return false;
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
  }, [refreshStore, requireLogin, showToast]);

  const redeemPointsItem = useCallback(
    async (itemId: string, address?: ShippingAddress) => {
      if (!requireLogin('积分兑换')) return { ok: false };
      const chosenAddr =
        address ??
        DEFAULT_ADDRESSES.find((a) => a.id === localState.selectedAddressId) ??
        DEFAULT_ADDRESSES[0];
      try {
        const res = await storeApi.redeemPoints({
          itemId,
          address: {
            name: chosenAddr.name,
            phone: chosenAddr.phone,
            region: chosenAddr.region,
            detail: chosenAddr.detail,
          },
        });
        await refreshStore();
        if (res.kind === 'gift') {
          showToast(`兑换成功！已生成待发货礼品单 ${res.orderId ?? ''}`);
        } else {
          showToast('兑换成功！优惠券已存入您的卡包');
        }
        return { ok: true, kind: res.kind, orderId: res.orderId, couponId: res.couponId };
      } catch (err) {
        showToast(err instanceof Error ? err.message : '兑换失败');
        return { ok: false };
      }
    },
    [localState.selectedAddressId, refreshStore, requireLogin, showToast],
  );

  const applyDistributor = useCallback(
    async (name: string, phone: string, team: string) => {
      if (!requireLogin('申请分销员')) return;
      try {
        await storeApi.applyDistributor({ name, phone, team });
        await refreshStore();
        showToast('分销员申请已提交，可在商家后台审核通过');
      } catch (err) {
        showToast(err instanceof Error ? err.message : '提交失败');
      }
    },
    [refreshStore, requireLogin, showToast],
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
      if (!nickname.trim() || !requireLogin('修改昵称')) return;
      try {
        await storeApi.updateProfile(nickname.trim());
        await refreshStore();
        showToast('个人信息已更新');
      } catch (err) {
        showToast(err instanceof Error ? err.message : '更新失败');
      }
    },
    [refreshStore, requireLogin, showToast],
  );

  const setSelectedAddressId = useCallback((id: string) => {
    setLocalState((prev) => ({ ...prev, selectedAddressId: id }));
  }, []);

  const useCouponNow = useCallback(
    (coupon: Coupon) => {
      if (coupon.used) return;
      setSelectedCouponId(coupon.id);
      setActiveModalState({ type: 'none' });

      const selectedCartTotal = Number(
        localState.cart
          .filter((item) => item.selected)
          .reduce((sum, item) => {
            const p = products.find((prod) => prod.id === item.productId);
            return sum + (p ? p.price * item.quantity : 0);
          }, 0)
          .toFixed(2),
      );

      if (localState.cart.length > 0) {
        setActiveTabState('cart');
        setViewStack([]);
        if (selectedCartTotal >= coupon.minSpend) {
          showToast(`已选中「${coupon.title}」，购物车结算立减 ¥${coupon.amount}`);
        } else {
          const diff = Math.max(0.01, Number((coupon.minSpend - selectedCartTotal).toFixed(2)));
          showToast(`已选中满${coupon.minSpend}减¥${coupon.amount}券，再凑 ¥${diff.toFixed(2)} 即可抵扣`);
        }
      } else {
        setActiveTabState('home');
        setViewStack([
          {
            type: 'list',
            filter: { title: `满${coupon.minSpend}减¥${coupon.amount} 可用商品` },
          },
        ]);
        showToast(`已选中「${coupon.title}」，满 ¥${coupon.minSpend} 结算自动减 ¥${coupon.amount}`);
      }
    },
    [localState.cart, products, showToast],
  );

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
      if (!requireLogin('提交订单')) return null;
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
        setSelectedCouponId(null);
        await refreshStore();
        return res.order;
      } catch (err) {
        showToast(err instanceof Error ? err.message : '下单失败');
        return null;
      }
    },
    [localState.selectedAddressId, refreshStore, requireLogin, showToast],
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus) => {
      if (!requireLogin('操作订单')) return;
      try {
        await storeApi.updateOrderStatus(orderId, nextStatus);
        await refreshStore();
        const messages: Record<OrderStatus, string> = {
          unpaid: '订单已更新',
          to_ship: '模拟微信支付成功，等待商家后台发货',
          to_receive: '商家已发货（顺丰速运）',
          completed: '已确认签收，感谢选购跃浪体育！',
          refund: '已提交售后',
          cancelled: '订单已取消，库存与卡券已自动释放',
        };
        showToast(messages[nextStatus]);
      } catch (err) {
        showToast(err instanceof Error ? err.message : '操作失败');
      }
    },
    [refreshStore, requireLogin, showToast],
  );

  const createAfterSale = useCallback(
    async (params: {
      orderId: string;
      type: AfterSaleType;
      reason: string;
      description?: string;
    }) => {
      if (!requireLogin('申请售后')) return false;
      try {
        await storeApi.createAfterSale(params);
        await refreshStore();
        showToast('售后申请已提交，商家后台将尽快审核');
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : '提交售后失败');
        return false;
      }
    },
    [refreshStore, requireLogin, showToast],
  );

  const submitReturnShip = useCallback(
    async (ticketId: string, carrier: string, trackingNo: string) => {
      if (!requireLogin('填写退货单号')) return false;
      try {
        await storeApi.submitReturnShip(ticketId, carrier, trackingNo);
        await refreshStore();
        showToast('退货寄回单号已提交，等待商家验货签收');
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : '提交失败');
        return false;
      }
    },
    [refreshStore, requireLogin, showToast],
  );

  const cancelAfterSale = useCallback(
    async (ticketId: string) => {
      if (!requireLogin('撤销售后')) return false;
      try {
        await storeApi.cancelAfterSale(ticketId);
        await refreshStore();
        showToast('已撤销售后申请，订单状态已恢复');
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : '撤销失败');
        return false;
      }
    },
    [refreshStore, requireLogin, showToast],
  );

  const resetDemoData = useCallback(() => {
    setLocalState(DEFAULT_LOCAL);
    setViewStack([]);
    setActiveTabState('home');
    setActiveModalState({ type: 'none' });
    showToast('已清空本地购物车');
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
    showToast('已往购物车加入 2 件热销商品');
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
    pointsItems,
    pointsLogs,
    getProduct,
    refreshStore,
    isLoggedIn,
    loginCustomer,
    registerCustomer,
    demoLoginCustomer,
    logoutCustomer,
    requireLogin,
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
    favorites,
    addresses: DEFAULT_ADDRESSES,
    selectedAddressId: localState.selectedAddressId,
    setSelectedAddressId,
    selectedCouponId,
    setSelectedCouponId,
    useCouponNow,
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
    createAfterSale,
    submitReturnShip,
    cancelAfterSale,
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
