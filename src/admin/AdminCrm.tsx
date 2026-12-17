import { useEffect, useState } from 'react';
import { Briefcase, Check, Coins, X } from 'lucide-react';
import { AdminDistributorApp, AdminLead, adminApi } from '../services/api';

interface AdminCrmProps {
  onNotify: (msg: string) => void;
}

export function AdminCrm({ onNotify }: AdminCrmProps) {
  const [subTab, setSubTab] = useState<'leads' | 'distributors'>('leads');
  const [leads, setLeads] = useState<AdminLead[]>([]);
  const [apps, setApps] = useState<AdminDistributorApp[]>([]);

  const load = async () => {
    try {
      const [lRes, dRes] = await Promise.all([adminApi.getLeads(), adminApi.getDistributors()]);
      setLeads(lRes.leads);
      setApps(dRes.applications);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '加载渠道线索失败');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateLeadStatus = async (lead: AdminLead, nextStatus: 'new' | 'contacted' | 'closed') => {
    await adminApi.updateLead(lead.id, { status: nextStatus });
    onNotify(`团购线索「${lead.orgName}」状态已更新`);
    await load();
  };

  const reviewDistributor = async (app: AdminDistributorApp, status: 'approved' | 'rejected') => {
    await adminApi.reviewDistributor(app.id, status);
    onNotify(
      status === 'approved'
        ? `已通过「${app.name}」分销员申请，前台会员身份已同步升级`
        : `已驳回「${app.name}」的申请`,
    );
    await load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-bold text-slate-900">团购线索与分销员审核</h1>
        <p className="mt-0.5 text-[12.5px] text-slate-500">
          用户在小程序首页提交的俱乐部团购定制意向及会员中心提交的分销申请都会实时同步到这里
        </p>
      </div>

      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setSubTab('leads')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12.5px] font-semibold ${
            subTab === 'leads' ? 'bg-[#140B8C] text-white' : 'text-slate-600'
          }`}
        >
          <Briefcase size={14} /> 俱乐部团购线索 ({leads.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('distributors')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12.5px] font-semibold ${
            subTab === 'distributors' ? 'bg-[#140B8C] text-white' : 'text-slate-600'
          }`}
        >
          <Coins size={14} /> 分销员申请 ({apps.length})
        </button>
      </div>

      {subTab === 'leads' ? (
        <div className="space-y-3">
          {leads.map((l) => (
            <div
              key={l.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-bold text-slate-900">{l.orgName}</span>
                  <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-[#140B8C]">
                    采购规模：{l.quantityRange}
                  </span>
                </div>
                <div className="mt-1 text-[12px] text-slate-600">
                  联系方式：{l.contact} · 提交时间：{l.createdAt}
                </div>
                {l.adminNote && (
                  <div className="mt-1 text-[11.5px] text-slate-500">跟进记录：{l.adminNote}</div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {(['new', 'contacted', 'closed'] as const).map((st) => {
                  const labels = { new: '待跟进', contacted: '已报价跟进', closed: '已成交归档' };
                  const active = l.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => void updateLeadStatus(l, st)}
                      className={`rounded-lg px-3 py-1.5 text-[11.5px] font-semibold ${
                        active
                          ? 'bg-[#140B8C] text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {labels[st]}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {apps.map((a) => (
            <div
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-bold text-slate-900">{a.name}</span>
                  <span className="text-[12px] text-slate-500">{a.phone}</span>
                  <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                    返佣比例 {Math.round(a.commissionRate * 100)}%
                  </span>
                </div>
                <div className="mt-1 text-[12px] text-slate-500">
                  所属场馆/社群：{a.team || '未填写'} · 申请时间：{a.createdAt}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {a.status === 'pending' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void reviewDistributor(a, 'approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-emerald-700"
                    >
                      <Check size={13} /> 审核通过
                    </button>
                    <button
                      type="button"
                      onClick={() => void reviewDistributor(a, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:bg-slate-50"
                    >
                      <X size={13} /> 驳回
                    </button>
                  </>
                ) : (
                  <span
                    className={`rounded-full px-3 py-1 text-[11.5px] font-bold ${
                      a.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {a.status === 'approved' ? '已审核通过' : '已驳回'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
