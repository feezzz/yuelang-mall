import type { BrandItem, Coupon, MemberState, Order, Product } from '../types/mall';
import type { HeroSlide } from '../data/content';

export interface StoreBootstrapResponse {
  brands: BrandItem[];
  banners: (HeroSlide & { isActive?: boolean; sortOrder?: number })[];
  products: (Product & { isActive?: boolean })[];
  member: MemberState & { id: string };
  coupons: Coupon[];
  orders: Order[];
  dbDialect?: 'sqlite' | 'postgres' | 'mysql';
}

const ADMIN_TOKEN_KEY = 'yuelang_admin_token_v1';

export function getAdminToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  withAdminAuth = false,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (withAdminAuth) {
    const token = getAdminToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `请求失败 (${res.status})`);
  }
  return data as T;
}

// ==================== STOREFRONT API ====================
export const storeApi = {
  bootstrap: () => apiRequest<StoreBootstrapResponse>('/api/store/bootstrap'),
  activateMember: (phone: string, nickname?: string) =>
    apiRequest<{ member: MemberState; alreadyActivated: boolean }>('/api/store/member/activate', {
      method: 'POST',
      body: JSON.stringify({ phone, nickname }),
    }),
  checkIn: () =>
    apiRequest<{ checkedIn: boolean; reward?: number; message?: string; member: MemberState }>(
      '/api/store/member/checkin',
      { method: 'POST' },
    ),
  updateProfile: (nickname: string) =>
    apiRequest<{ member: MemberState }>('/api/store/member/profile', {
      method: 'PATCH',
      body: JSON.stringify({ nickname }),
    }),
  redeemPoints: (item: {
    title: string;
    points: number;
    couponAmount?: number;
    couponMinSpend?: number;
  }) =>
    apiRequest<{ ok: boolean; member: MemberState }>('/api/store/points/redeem', {
      method: 'POST',
      body: JSON.stringify(item),
    }),
  createOrder: (payload: {
    items: { productId: string; color: string; size: string; quantity: number }[];
    couponId?: string;
    address: { name: string; phone: string; region: string; detail: string };
    remark?: string;
    payImmediately: boolean;
  }) =>
    apiRequest<{ order: Order }>('/api/store/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOrderStatus: (orderId: string, status: string, refundReason?: string) =>
    apiRequest<{ order: Order }>(`/api/store/orders/${orderId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status, refundReason }),
    }),
  submitGroupBuy: (payload: { orgName: string; contact: string; quantityRange: string }) =>
    apiRequest<{ ok: boolean; id: string }>('/api/store/groupbuy', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  applyDistributor: (payload: { name: string; phone: string; team: string }) =>
    apiRequest<{ ok: boolean; id: string; status: string }>('/api/store/distributor', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

// ==================== ADMIN API ====================
export interface AdminDashboardData {
  kpis: {
    gmv: number;
    paidOrders: number;
    toShipCount: number;
    refundCount: number;
    activeProducts: number;
    totalProducts: number;
    lowStockCount: number;
    totalMembers: number;
    activatedMembers: number;
    pendingLeads: number;
    pendingDistributors: number;
  };
  statusCounts: Record<string, number>;
  categoryBreakdown: {
    categoryGroup: string;
    productCount: number;
    totalSales: number;
    totalStock: number;
  }[];
  lowStockProducts: (Product & { isActive: boolean })[];
  recentOrders: (Order & { memberId?: string; carrier?: string; refundReason?: string })[];
  dbDialect?: 'sqlite' | 'postgres' | 'mysql';
  dbPath: string;
  orderExpireMinutes?: number;
}

export interface UploadedImageItem {
  filename: string;
  url: string;
  size: number;
  uploadedAt: string;
}

export interface AdminBrand {
  id: string;
  name: string;
  cnName: string;
  tagline: string;
  accentColor: string;
  logoUrl: string;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export interface AuditLogEntry {
  id: number;
  actorUsername: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  detail: string;
  createdAt: string;
}

export interface SystemSettingsData {
  orderExpireMinutes: number;
  storeName: string;
  unpaidOrderCount: number;
  dbDialect?: 'sqlite' | 'postgres' | 'mysql';
  dbPath: string;
  uploadsDir: string;
}

export interface SweepExpiredResult {
  closedCount: number;
  restoredStockTotal: number;
  restoredCoupons: number;
  closedOrderIds: string[];
  checkedAt: string;
}

export interface AdminCoupon {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  minSpend: number;
  expiresAt: string;
  totalQuota: number;
  claimedCount: number;
  isActive: boolean;
  createdAt: string;
}

export interface AdminMember extends MemberState {
  id: string;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

export interface AdminLead {
  id: string;
  orgName: string;
  contact: string;
  quantityRange: string;
  status: 'new' | 'contacted' | 'closed';
  adminNote: string;
  createdAt: string;
}

export interface AdminDistributorApp {
  id: string;
  memberId: string;
  name: string;
  phone: string;
  team: string;
  status: 'pending' | 'approved' | 'rejected';
  commissionRate: number;
  createdAt: string;
}

export const adminApi = {
  login: (username: string, password: string) =>
    apiRequest<{
      token: string;
      admin: { id: string; username: string; displayName: string; role: string };
    }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  me: () =>
    apiRequest<{
      admin: { id: string; username: string; displayName: string; role: string };
      dbPath: string;
    }>('/api/admin/me', {}, true),
  dashboard: () => apiRequest<AdminDashboardData>('/api/admin/dashboard', {}, true),
  getProducts: (q = '') =>
    apiRequest<{ products: (Product & { isActive: boolean; updatedAt?: string })[] }>(
      `/api/admin/products${q ? `?q=${encodeURIComponent(q)}` : ''}`,
      {},
      true,
    ),
  createProduct: (payload: Record<string, unknown>) =>
    apiRequest<{ product: Product & { isActive: boolean } }>(
      '/api/admin/products',
      { method: 'POST', body: JSON.stringify(payload) },
      true,
    ),
  updateProduct: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ product: Product & { isActive: boolean } }>(
      `/api/admin/products/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      true,
    ),
  deleteProduct: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/admin/products/${id}`, { method: 'DELETE' }, true),
  getOrders: (status = 'all') =>
    apiRequest<{
      orders: (Order & { memberId?: string; carrier?: string; refundReason?: string })[];
      orderExpireMinutes?: number;
    }>(`/api/admin/orders?status=${encodeURIComponent(status)}`, {}, true),
  exportOrdersCsv: async (status = 'all') => {
    const token = getAdminToken();
    const res = await fetch(`/api/admin/orders/export?status=${encodeURIComponent(status)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error(`导出失败 (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `yuelang-orders-${status}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
  sweepExpiredOrders: (forceAllUnpaid = false) =>
    apiRequest<SweepExpiredResult>(
      '/api/admin/orders/sweep-expired',
      { method: 'POST', body: JSON.stringify({ forceAllUnpaid }) },
      true,
    ),
  getUploads: () =>
    apiRequest<{ files: UploadedImageItem[]; uploadsDir: string }>('/api/admin/uploads', {}, true),
  uploadImage: (filename: string, dataUrl: string) =>
    apiRequest<{ url: string; filename: string; size: number }>(
      '/api/admin/upload',
      { method: 'POST', body: JSON.stringify({ filename, dataUrl }) },
      true,
    ),
  deleteUpload: (filename: string) =>
    apiRequest<{ ok: boolean }>(
      `/api/admin/uploads/${encodeURIComponent(filename)}`,
      { method: 'DELETE' },
      true,
    ),
  getBrands: () => apiRequest<{ brands: AdminBrand[] }>('/api/admin/brands', {}, true),
  createBrand: (payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; id: string }>(
      '/api/admin/brands',
      { method: 'POST', body: JSON.stringify(payload) },
      true,
    ),
  updateBrand: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean }>(
      `/api/admin/brands/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      true,
    ),
  deleteBrand: (id: string) =>
    apiRequest<{ ok: boolean }>(
      `/api/admin/brands/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true,
    ),
  getSettings: () => apiRequest<SystemSettingsData>('/api/admin/settings', {}, true),
  updateSettings: (payload: { orderExpireMinutes?: number; storeName?: string }) =>
    apiRequest<{ ok: boolean; orderExpireMinutes: number }>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify(payload) },
      true,
    ),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ ok: boolean; message: string }>(
      '/api/admin/password',
      { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) },
      true,
    ),
  getAuditLogs: (targetType = 'all', limit = 100) =>
    apiRequest<{ logs: AuditLogEntry[] }>(
      `/api/admin/audit-logs?targetType=${encodeURIComponent(targetType)}&limit=${limit}`,
      {},
      true,
    ),
  shipOrder: (id: string, carrier: string, trackingNo: string) =>
    apiRequest<{ order: Order }>(
      `/api/admin/orders/${id}/ship`,
      { method: 'POST', body: JSON.stringify({ carrier, trackingNo }) },
      true,
    ),
  decideRefund: (id: string, decision: 'approve' | 'reject') =>
    apiRequest<{ order: Order }>(
      `/api/admin/orders/${id}/refund-decision`,
      { method: 'POST', body: JSON.stringify({ decision }) },
      true,
    ),
  getBanners: () =>
    apiRequest<{ banners: (HeroSlide & { isActive: boolean; sortOrder: number })[] }>(
      '/api/admin/banners',
      {},
      true,
    ),
  createBanner: (payload: Record<string, unknown>) =>
    apiRequest<{ banner: HeroSlide & { isActive: boolean } }>(
      '/api/admin/banners',
      { method: 'POST', body: JSON.stringify(payload) },
      true,
    ),
  updateBanner: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ banner: HeroSlide & { isActive: boolean } }>(
      `/api/admin/banners/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      true,
    ),
  deleteBanner: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/admin/banners/${id}`, { method: 'DELETE' }, true),
  getCoupons: () => apiRequest<{ coupons: AdminCoupon[] }>('/api/admin/coupons', {}, true),
  createCoupon: (payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; id: string }>(
      '/api/admin/coupons',
      { method: 'POST', body: JSON.stringify(payload) },
      true,
    ),
  issueCouponAll: (id: string) =>
    apiRequest<{ ok: boolean; issuedCount: number }>(
      `/api/admin/coupons/${id}/issue-all`,
      { method: 'POST' },
      true,
    ),
  getMembers: () => apiRequest<{ members: AdminMember[] }>('/api/admin/members', {}, true),
  adjustMemberPoints: (id: string, delta: number, reason: string) =>
    apiRequest<{ member: MemberState }>(
      `/api/admin/members/${id}/points`,
      { method: 'POST', body: JSON.stringify({ delta, reason }) },
      true,
    ),
  getLeads: () => apiRequest<{ leads: AdminLead[] }>('/api/admin/leads', {}, true),
  updateLead: (id: string, payload: { status?: string; adminNote?: string }) =>
    apiRequest<{ ok: boolean }>(
      `/api/admin/leads/${id}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      true,
    ),
  getDistributors: () =>
    apiRequest<{ applications: AdminDistributorApp[] }>('/api/admin/distributors', {}, true),
  reviewDistributor: (id: string, status: 'approved' | 'rejected') =>
    apiRequest<{ ok: boolean }>(
      `/api/admin/distributors/${id}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      true,
    ),
  resetDatabase: () =>
    apiRequest<{ ok: boolean; message: string }>('/api/admin/db/reset', { method: 'POST' }, true),
};
