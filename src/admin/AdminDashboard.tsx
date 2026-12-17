import {
  AlertTriangle,
  Database,
  Package,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AdminDashboardData } from '../services/api';

interface AdminDashboardProps {
  data: AdminDashboardData | null;
  loading: boolean;
  onRefresh: () => void;
  onJumpTab: (tab: 'orders' | 'products' | 'crm') => void;
  onResetDb: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  racing: '快速泳装',
  girls: '女童专区',
  boys: '男童专区',
  women: '女士专区',
  men: '男士专区',
  gear: '训练装备',
  pickleball: '匹克球',
};

const ORDER_STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  unpaid: { label: '待付款', cls: 'bg-slate-100 text-slate-600' },
  to_ship: { label: '待发货', cls: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  to_receive: { label: '已发货', cls: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200' },
  completed: { label: '已完成', cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  refund: { label: '退款售后', cls: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
  cancelled: { label: '已取消', cls: 'bg-slate-100 text-slate-400' },
};

export function AdminDashboard({
  data,
  loading,
  onRefresh,
  onJumpTab,
  onResetDb,
}: AdminDashboardProps) {
  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-28 animate-pulse rounded-xl bg-white p-5 shadow-2xs" />
        ))}
      </div>
    );
  }

  const { kpis, categoryBreakdown, lowStockProducts, recentOrders, dbDialect, dbPath } = data;
  const engineName =
    dbDialect === 'postgres' ? 'PostgreSQL 16' : dbDialect === 'mysql' ? 'MySQL 8' : 'SQLite';
  const maxSales = Math.max(1, ...categoryBreakdown.map((c) => c.totalSales));

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-slate-900">经营数据概览</h1>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            实时读取 SQLite 生产表统计，前后台库存、订单与会员权益双向同步
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={14} /> 刷新数据
          </button>
          <button
            type="button"
            onClick={onResetDb}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12.5px] font-medium text-rose-700 hover:bg-rose-100"
          >
            重置演示数据库
          </button>
        </div>
      </div>

      {/* 4 Core KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-slate-500">
            <span>累计成交额 (GMV)</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-[#140B8C]">
              <TrendingUp size={16} />
            </span>
          </div>
          <div className="mt-2 text-[26px] font-black tracking-tight text-slate-900 tabular-nums">
            ¥{kpis.gmv.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-1 text-[11.5px] text-slate-500">
            已支付有效订单 <strong className="text-slate-800">{kpis.paidOrders}</strong> 笔
          </div>
        </div>

        <button
          type="button"
          onClick={() => onJumpTab('orders')}
          className="rounded-xl border border-slate-200/80 bg-white p-5 text-left shadow-2xs transition-colors hover:border-[#140B8C]/40"
        >
          <div className="flex items-center justify-between text-[12.5px] font-medium text-slate-500">
            <span>待处理订单</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <ShoppingBag size={16} />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-3">
            <span className="text-[26px] font-black text-amber-600 tabular-nums">
              {kpis.toShipCount}
            </span>
            <span className="text-[12px] text-slate-500">笔待发货</span>
          </div>
          <div className="mt-1 text-[11.5px] text-rose-600">
            退款/售后待审：<strong>{kpis.refundCount}</strong> 笔 →
          </div>
        </button>

        <button
          type="button"
          onClick={() => onJumpTab('products')}
          className="rounded-xl border border-slate-200/80 bg-white p-5 text-left shadow-2xs transition-colors hover:border-[#140B8C]/40"
        >
          <div className="flex items-center justify-between text-[12.5px] font-medium text-slate-500">
            <span>在售商品 / 库存预警</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Package size={16} />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[26px] font-black text-slate-900 tabular-nums">
              {kpis.activeProducts}
            </span>
            <span className="text-[12px] text-slate-400">/ {kpis.totalProducts} 款</span>
          </div>
          <div className="mt-1 text-[11.5px] text-slate-500">
            低库存商品（&lt;40件）：<strong className="text-amber-600">{kpis.lowStockCount}</strong> 款
          </div>
        </button>

        <button
          type="button"
          onClick={() => onJumpTab('crm')}
          className="rounded-xl border border-slate-200/80 bg-white p-5 text-left shadow-2xs transition-colors hover:border-[#140B8C]/40"
        >
          <div className="flex items-center justify-between text-[12.5px] font-medium text-slate-500">
            <span>会员与渠道线索</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <Users size={16} />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[26px] font-black text-slate-900 tabular-nums">
              {kpis.activatedMembers}
            </span>
            <span className="text-[12px] text-slate-400">/ {kpis.totalMembers} 位已激活</span>
          </div>
          <div className="mt-1 text-[11.5px] text-indigo-700">
            新团购线索 {kpis.pendingLeads} · 待审分销 {kpis.pendingDistributors}
          </div>
        </button>
      </div>

      {/* Category Breakdown + Low Stock Alerts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs lg:col-span-2">
          <h2 className="text-[14.5px] font-bold text-slate-900">各品类累计销量分布</h2>
          <div className="mt-4 space-y-3.5">
            {categoryBreakdown.map((c) => {
              const pct = Math.max(6, Math.round((c.totalSales / maxSales) * 100));
              return (
                <div key={c.categoryGroup}>
                  <div className="mb-1 flex items-center justify-between text-[12.5px]">
                    <span className="font-medium text-slate-700">
                      {CATEGORY_LABELS[c.categoryGroup] || c.categoryGroup}
                      <span className="ml-2 text-[11px] text-slate-400">
                        {c.productCount} 款商品 · 余量 {c.totalStock} 件
                      </span>
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {c.totalSales.toLocaleString()} 件
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#140B8C] to-[#3B4CE8]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-[14.5px] font-bold text-slate-900">
              <AlertTriangle size={15} className="text-amber-500" /> 库存预警商品
            </h2>
            <button
              type="button"
              onClick={() => onJumpTab('products')}
              className="text-[11.5px] font-semibold text-[#140B8C] hover:underline"
            >
              去补货
            </button>
          </div>
          <div className="mt-3.5 divide-y divide-slate-100">
            {lowStockProducts.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <img
                    src={p.images[0]}
                    alt={p.shortTitle}
                    className="h-9 w-9 shrink-0 rounded-lg bg-slate-100 object-cover"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-[12px] font-semibold text-slate-800">
                      {p.shortTitle}
                    </div>
                    <div className="text-[10.5px] text-slate-400">¥{p.price}</div>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    p.stock <= 30
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  剩 {p.stock} 件
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders + DB Location Info */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between">
          <h2 className="text-[14.5px] font-bold text-slate-900">最新订单动态</h2>
          <button
            type="button"
            onClick={() => onJumpTab('orders')}
            className="text-[12px] font-semibold text-[#140B8C] hover:underline"
          >
            管理全部订单 →
          </button>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-slate-100 text-[11.5px] text-slate-400">
                <th className="py-2.5 font-medium">订单号</th>
                <th className="py-2.5 font-medium">商品内容</th>
                <th className="py-2.5 font-medium">收货人</th>
                <th className="py-2.5 font-medium">实付金额</th>
                <th className="py-2.5 font-medium">状态</th>
                <th className="py-2.5 font-medium">下单时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.map((o) => {
                const badge = ORDER_STATUS_LABEL[o.status] || {
                  label: o.status,
                  cls: 'bg-slate-100 text-slate-600',
                };
                return (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="py-3 font-mono text-[12px] font-semibold text-slate-800">
                      {o.id}
                    </td>
                    <td className="max-w-[240px] truncate py-3 text-slate-600">
                      {o.items[0]?.title}
                      {o.items.length > 1 ? ` 等 ${o.items.length} 件` : ''}
                    </td>
                    <td className="py-3 text-slate-700">{o.address.name}</td>
                    <td className="py-3 font-bold text-[#E12B38] tabular-nums">
                      ¥{o.total.toFixed(2)}
                    </td>
                    <td className="py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3 text-slate-400 tabular-nums">{o.createdAt}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live SQLite status strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[12px] text-slate-600">
        <div className="flex items-center gap-2">
          <Database size={15} className="text-emerald-600" />
          <span className="font-semibold text-slate-800">{engineName} 持久化数据库运行中</span>
          <code className="rounded bg-white px-2 py-0.5 font-mono text-[11px] text-slate-500 ring-1 ring-slate-200">
            {dbPath}
          </code>
        </div>
        <span className="text-[11px] text-slate-400">
          支持环境变量一键切换 SQLite / MySQL 8 / PostgreSQL 16
        </span>
      </div>
    </div>
  );
}
