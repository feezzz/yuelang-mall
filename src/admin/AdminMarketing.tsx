import { useEffect, useState } from 'react';
import { Coins, Plus, Send, Ticket, Users, X } from 'lucide-react';
import { AdminCoupon, AdminMember, adminApi } from '../services/api';

interface AdminMarketingProps {
  onNotify: (msg: string) => void;
}

export function AdminMarketing({ onNotify }: AdminMarketingProps) {
  const [subTab, setSubTab] = useState<'coupons' | 'members'>('coupons');
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [members, setMembers] = useState<AdminMember[]>([]);

  // New coupon modal
  const [showCreateCoupon, setShowCreateCoupon] = useState(false);
  const [title, setTitle] = useState('冬季清仓专属满减券');
  const [subtitle, setSubtitle] = useState('全场泳衣/装备通用');
  const [amount, setAmount] = useState('40');
  const [minSpend, setMinSpend] = useState('299');
  const [expiresAt, setExpiresAt] = useState('2027-06-30');
  const [issueToAll, setIssueToAll] = useState(true);

  // Adjust points modal
  const [pointsMember, setPointsMember] = useState<AdminMember | null>(null);
  const [pointsDelta, setPointsDelta] = useState('100');
  const [pointsReason, setPointsReason] = useState('老客户回馈赠送积分');

  const load = async () => {
    try {
      const [cRes, mRes] = await Promise.all([adminApi.getCoupons(), adminApi.getMembers()]);
      setCoupons(cRes.coupons);
      setMembers(mRes.members);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '加载营销数据失败');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createCoupon({
        title,
        subtitle,
        amount: Number(amount),
        minSpend: Number(minSpend),
        expiresAt,
        issueToAll,
      });
      onNotify(issueToAll ? '优惠券已创建并立即发放至所有会员卡包' : '优惠券模板已创建');
      setShowCreateCoupon(false);
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '创建失败');
    }
  };

  const handleIssueAll = async (c: AdminCoupon) => {
    try {
      const res = await adminApi.issueCouponAll(c.id);
      onNotify(`已向全部 ${res.issuedCount} 位会员发放「${c.title}」，前台卡包立即可用`);
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '发放失败');
    }
  };

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pointsMember) return;
    try {
      await adminApi.adjustMemberPoints(pointsMember.id, Number(pointsDelta), pointsReason);
      onNotify(`已为「${pointsMember.nickname}」调整积分 ${Number(pointsDelta) > 0 ? '+' : ''}${pointsDelta}`);
      setPointsMember(null);
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '调整失败');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-slate-900">卡券营销与会员管理</h1>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            一键向全员派发优惠券、查看会员消费统计并手动调整会员积分
          </p>
        </div>
        {subTab === 'coupons' && (
          <button
            type="button"
            onClick={() => setShowCreateCoupon(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#140B8C] px-4 py-2 text-[13px] font-semibold text-white"
          >
            <Plus size={15} /> 新建优惠券
          </button>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setSubTab('coupons')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12.5px] font-semibold ${
            subTab === 'coupons' ? 'bg-[#140B8C] text-white' : 'text-slate-600'
          }`}
        >
          <Ticket size={14} /> 优惠券管理 ({coupons.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('members')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12.5px] font-semibold ${
            subTab === 'members' ? 'bg-[#140B8C] text-white' : 'text-slate-600'
          }`}
        >
          <Users size={14} /> 会员与积分 ({members.length})
        </button>
      </div>

      {subTab === 'coupons' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs"
            >
              <div className="flex items-center gap-4 p-4">
                <div className="flex h-16 w-20 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-[#E12B38] to-[#B91C1C] text-white">
                  <div className="text-[22px] font-black leading-none">¥{c.amount}</div>
                  <div className="mt-1 text-[10px] text-rose-100">满 {c.minSpend} 可用</div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-bold text-slate-900">{c.title}</div>
                  <div className="mt-0.5 text-[11.5px] text-slate-500">{c.subtitle}</div>
                  <div className="mt-1.5 text-[11px] text-slate-400">
                    有效期至 {c.expiresAt} · 已发 {c.claimedCount} 张
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2.5">
                <span className="text-[11px] font-medium text-emerald-700">生效中</span>
                <button
                  type="button"
                  onClick={() => void handleIssueAll(c)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#140B8C] px-3 py-1 text-[11.5px] font-semibold text-white hover:bg-[#1e12b5]"
                >
                  <Send size={12} /> 一键群发给所有会员
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-[12.5px]">
              <thead className="border-b border-slate-200/80 bg-slate-50 text-[11.5px] text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">会员昵称 / ID</th>
                  <th className="px-3 py-3 font-semibold">手机号</th>
                  <th className="px-3 py-3 font-semibold">等级身份</th>
                  <th className="px-3 py-3 font-semibold">可用积分</th>
                  <th className="px-3 py-3 font-semibold">订单 / 累计消费</th>
                  <th className="px-4 py-3 text-right font-semibold">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {m.nickname}
                        {m.id === 'member-default' && (
                          <span className="ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-[#140B8C]">
                            当前演示访客
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[10.5px] text-slate-400">{m.id}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{m.phone || '未绑定'}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            m.isActivated
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {m.levelName}
                        </span>
                        {m.isDistributor && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            认证分销员
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 font-bold text-slate-900 tabular-nums">
                      {m.points} 分
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      <span className="font-semibold text-slate-800">{m.orderCount} 单</span>
                      <span className="ml-2 text-slate-400">¥{m.totalSpent.toFixed(2)}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setPointsMember(m);
                          setPointsDelta('100');
                          setPointsReason('商家后台活动赠送积分');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Coins size={12} className="text-amber-500" /> 调整积分
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Coupon Modal */}
      {showCreateCoupon && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setShowCreateCoupon(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-[16px] font-bold text-slate-900">新建优惠券</h2>
              <button
                type="button"
                onClick={() => setShowCreateCoupon(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateCoupon} className="mt-4 space-y-3.5 text-[13px]">
              <div>
                <label className="block text-[12px] font-semibold text-slate-700">优惠券名称</label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-slate-700">使用说明</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">面额 (¥)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700">满减门槛 (¥)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={minSpend}
                    onChange={(e) => setMinSpend(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-slate-700">有效期至</label>
                <input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <label className="flex items-center gap-2 text-[12.5px] text-slate-700">
                <input
                  type="checkbox"
                  checked={issueToAll}
                  onChange={(e) => setIssueToAll(e.target.checked)}
                  className="h-4 w-4 accent-[#140B8C]"
                />
                创建后立即发放到全部会员卡包（含当前演示访客）
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateCoupon(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-slate-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#140B8C] px-5 py-2 font-semibold text-white"
                >
                  确认创建
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Member Points Modal */}
      {pointsMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setPointsMember(null)}
        >
          <div
            className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-[16px] font-bold text-slate-900">
              调整会员积分 · {pointsMember.nickname}
            </h2>
            <p className="mt-1 text-[12px] text-slate-500">当前积分：{pointsMember.points} 分</p>
            <form onSubmit={handleAdjustPoints} className="mt-4 space-y-3 text-[13px]">
              <div>
                <label className="block text-[12px] font-semibold text-slate-700">
                  增减积分值（正数增加，负数扣减）
                </label>
                <input
                  required
                  type="number"
                  value={pointsDelta}
                  onChange={(e) => setPointsDelta(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-slate-700">变更备注</label>
                <input
                  type="text"
                  value={pointsReason}
                  onChange={(e) => setPointsReason(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPointsMember(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-slate-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#140B8C] px-5 py-2 font-semibold text-white"
                >
                  确认调整
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
