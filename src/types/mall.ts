export type MainTab = 'home' | 'category' | 'cart' | 'member';

export type OrderStatus =
  | 'unpaid'
  | 'to_ship'
  | 'to_receive'
  | 'completed'
  | 'refund'
  | 'cancelled';

export type AudienceGroup = 'racing' | 'girls' | 'boys' | 'women' | 'men' | 'gear' | 'pickleball';

export interface BrandItem {
  id: string;
  name: string;
  cnName: string;
  tagline: string;
  accentColor: string;
  logoUrl?: string;
  featured?: boolean;
}

export interface IpCollection {
  id: string;
  name: string;
  subtitle: string;
  bgColor: string;
  accentColor: string;
  tag?: string;
}

export interface ProductSku {
  colors: string[];
  sizes: string[];
}

export interface Product {
  id: string;
  title: string;
  shortTitle: string;
  brandId: string;
  brandName: string;
  categoryGroup: AudienceGroup;
  subCategory: string;
  ipId?: string;
  price: number;
  originalPrice: number;
  memberPrice: number;
  sales: number;
  tag?: '限时购' | '2026新品' | '清仓特惠' | '教练推荐' | '热销IP';
  isNew?: boolean;
  isClearance?: boolean;
  isRecommended?: boolean;
  images: string[];
  sku: ProductSku;
  highlights: string[];
  fabricSpecs: { label: string; value: string }[];
  stock: number;
}

export interface CartItem {
  key: string; // `${productId}__${color}__${size}`
  productId: string;
  color: string;
  size: string;
  quantity: number;
  selected: boolean;
}

export interface Coupon {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  minSpend: number;
  expiresAt: string;
  used: boolean;
}

export interface ShippingAddress {
  id: string;
  name: string;
  phone: string;
  region: string;
  detail: string;
  isDefault?: boolean;
}

export interface OrderItemSnapshot {
  productId: string;
  title: string;
  image: string;
  color: string;
  size: string;
  unitPrice: number;
  quantity: number;
}

export interface Order {
  id: string;
  createdAt: string;
  status: OrderStatus;
  items: OrderItemSnapshot[];
  subtotal: number;
  discount: number;
  couponDiscount: number;
  total: number;
  address: ShippingAddress;
  carrier?: string;
  trackingNo?: string;
  remark?: string;
  refundReason?: string;
  expiresAt?: string;
}

export interface MemberState {
  isActivated: boolean;
  nickname: string;
  phone: string;
  levelName: string;
  discountRate: number; // e.g. 0.95 when activated
  points: number;
  checkedInToday: boolean;
  checkInStreak: number;
  isDistributor: boolean;
}

export interface CatalogFilter {
  title: string;
  keyword?: string;
  brandId?: string;
  categoryGroup?: AudienceGroup;
  subCategory?: string;
  ipId?: string;
  onlyNew?: boolean;
  onlyClearance?: boolean;
}

export type SubView =
  | { type: 'none' }
  | { type: 'list'; filter: CatalogFilter }
  | { type: 'detail'; productId: string }
  | { type: 'checkout'; directItems?: CartItem[] }
  | { type: 'orders'; initialStatus: OrderStatus | 'all' };

export type ActiveModal =
  | { type: 'none' }
  | { type: 'activate' }
  | { type: 'checkin' }
  | { type: 'service' }
  | { type: 'groupbuy' }
  | { type: 'coupons' }
  | { type: 'points_mall' }
  | { type: 'stores' }
  | { type: 'distributor' }
  | { type: 'invite' }
  | { type: 'profile' }
  | { type: 'articles'; tab: 'news' | 'tips' };

export interface StoreLocation {
  id: string;
  name: string;
  city: string;
  address: string;
  hours: string;
  distance: string;
  phone: string;
  services: string[];
}
