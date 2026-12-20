import {
  ArrowUpRight,
  Check,
  Edit3,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MerchantProfile, OwnerGoals, ViewId } from '../types';
import { formatCompactInr, formatInr } from '../utils/format';

interface OwnerDashboardViewProps {
  merchant: MerchantProfile;
  allMerchants: MerchantProfile[];
  onSwitchMerchant: (merchantId: string) => void;
  onUpdateGoals: (goals: OwnerGoals) => void;
  onNavigate: (view: ViewId) => void;
}

const DEFAULT_MARGIN_BY_CATEGORY = (category: string) => {
  if (category.toLowerCase().includes('chai') || category.toLowerCase().includes('qsr')) return 28;
  if (category.toLowerCase().includes('electronics')) return 14;
  return 16;
};

const DEFAULT_EXPENSE_BY_VOLUME = (monthlyVolume: number) =>
  Math.round(monthlyVolume * 0.065);

interface ChecklistItem {
  id: string;
  label: string;
  detail: string;
  targetView: ViewId;
}

export default function OwnerDashboardView({
  merchant,
  allMerchants,
  onSwitchMerchant,
  onUpdateGoals,
  onNavigate,
}: OwnerDashboardViewProps) {
  const defaultGoals: OwnerGoals = merchant.ownerGoals ?? {
    monthlyRevenueTargetInr: Math.round(merchant.monthlyUpiVolumeInr * 1.15),
    dailyCollectionTargetInr: Math.round((merchant.monthlyUpiVolumeInr * 1.15) / 30),
    estimatedMarginPercent: DEFAULT_MARGIN_BY_CATEGORY(merchant.category),
    monthlyFixedExpenseInr: DEFAULT_EXPENSE_BY_VOLUME(merchant.monthlyUpiVolumeInr),
  };

  const [editingGoals, setEditingGoals] = useState(false);
  const [draftGoals, setDraftGoals] = useState<OwnerGoals>(defaultGoals);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  const checklistStorageKey = `munim_owner_checklist_${merchant.id}`;

  useEffect(() => {
    setDraftGoals(defaultGoals);
    setEditingGoals(false);
    try {
      const saved = localStorage.getItem(checklistStorageKey);
      setCheckedIds(saved ? (JSON.parse(saved) as Record<string, boolean>) : {});
    } catch {
      setCheckedIds({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [merchant.id]);

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(checklistStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const saveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateGoals({
      monthlyRevenueTargetInr: Math.max(10000, draftGoals.monthlyRevenueTargetInr),
      dailyCollectionTargetInr: Math.max(1000, draftGoals.dailyCollectionTargetInr),
      estimatedMarginPercent: Math.min(80, Math.max(1, draftGoals.estimatedMarginPercent)),
      monthlyFixedExpenseInr: Math.max(0, draftGoals.monthlyFixedExpenseInr),
    });
    setEditingGoals(false);
  };

  const grossMarginInr = Math.round(
    (merchant.monthlyUpiVolumeInr * defaultGoals.estimatedMarginPercent) / 100,
  );
  const estNetTakeHomeInr = Math.max(
    0,
    grossMarginInr - defaultGoals.monthlyFixedExpenseInr - merchant.gstPayableEstimateInr * 0.25,
  );
  const dailyProgressPct = Math.min(
    100,
    Math.round((merchant.todayCollectionInr / defaultGoals.dailyCollectionTargetInr) * 100),
  );
  const pendingUdhaarTotal = merchant.udhaarAccounts.reduce(
    (sum, acc) => sum + acc.amountDueInr,
    0,
  );
  const overdueAccounts = merchant.udhaarAccounts.filter((acc) => acc.overdueDays > 7);
  const pendingTasksCount = merchant.agentTasks.filter(
    (t) => t.status === 'Pending Review',
  ).length;
  const latestDecision = merchant.loanDecisions?.[0] ?? null;

  // Monthly 6-month owner profit & seasonality trend derived cleanly from live monthly volume
  const seasonalMultipliers = [
    { month: 'Jul', mult: 0.84, label: 'Monsoon Dip' },
    { month: 'Aug', mult: 0.88, label: 'Off-Peak' },
    { month: 'Sep', mult: 0.96, label: 'Pre-Festive' },
    { month: 'Oct', mult: 1.24, label: 'Festive Peak' },
    { month: 'Nov', mult: 1.32, label: 'Diwali / Wedding' },
    { month: 'Dec', mult: 1.08, label: 'Current Month' },
  ];

  const profitSeries = seasonalMultipliers.map((m) => {
    const inflow = Math.round(merchant.monthlyUpiVolumeInr * m.mult);
    const gross = Math.round((inflow * defaultGoals.estimatedMarginPercent) / 100);
    const netProfit = Math.max(0, gross - defaultGoals.monthlyFixedExpenseInr);
    return {
      month: m.month,
      season: m.label,
      inflow,
      netProfit,
    };
  });

  const bestDay = [...merchant.weeklySeries].sort(
    (a, b) => b.upi + b.soundbox + b.cardCash - (a.upi + a.soundbox + a.cardCash),
  )[0];
  const bestDayTotal = bestDay.upi + bestDay.soundbox + bestDay.cardCash;

  const ownerChecklist: ChecklistItem[] = [
    {
      id: 'udhaar',
      label: `Follow up on ${overdueAccounts.length} overdue khata account${overdueAccounts.length === 1 ? '' : 's'}`,
      detail: `${formatInr(
        overdueAccounts.reduce((s, a) => s + a.amountDueInr, 0),
      )} overdue past 7 days`,
      targetView: 'ledger',
    },
    {
      id: 'agents',
      label: `Review ${pendingTasksCount} waiting AI teammate task${pendingTasksCount === 1 ? '' : 's'}`,
      detail: 'One-click WhatsApp nudges, restock POs & refund checks',
      targetView: 'teammates',
    },
    {
      id: 'loan',
      label: 'Check seasonal loan decision & repayment buffer',
      detail: latestDecision
        ? `Last decision: ${latestDecision.decision} (${latestDecision.buyerProfile})`
        : 'Run loan approval + reason check before peak restock',
      targetView: 'capital',
    },
    {
      id: 'growth',
      label: 'Send a local offer for slower mid-week slots',
      detail: 'Boost repeat buyers between Tuesday and Thursday',
      targetView: 'growth',
    },
  ];

  const completedChecklist = ownerChecklist.filter((item) => checkedIds[item.id]).length;

  return (
    <div className="space-y-6">
      {/* Owner Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <img
            src={merchant.avatarUrl}
            alt={merchant.ownerName}
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-full object-cover bg-slate-100 border border-slate-200 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              Owner Dashboard · {merchant.locality}, {merchant.city}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0B2545] truncate">
              {merchant.ownerName}’s Personal View
            </h1>
            <p className="text-xs text-slate-600 mt-0.5 truncate">
              Private profit targets, cash locked in khata, and capital readiness for{' '}
              {merchant.shopName}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            value={merchant.id}
            onChange={(e) => onSwitchMerchant(e.target.value)}
            aria-label="Switch store owner profile"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA] cursor-pointer"
          >
            {allMerchants.map((m) => (
              <option key={m.id} value={m.id}>
                {m.ownerName} — {m.shopName}
              </option>
            ))}
          </select>
          <button
            onClick={() => setEditingGoals((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0B2545] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            {editingGoals ? 'Close Targets' : 'Edit Targets'}
          </button>
        </div>
      </div>

      {/* Inline Editable Owner Targets */}
      {editingGoals && (
        <form
          onSubmit={saveGoals}
          className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Monthly sales target (₹)
            </label>
            <input
              type="number"
              min={10000}
              step={10000}
              value={draftGoals.monthlyRevenueTargetInr}
              onChange={(e) =>
                setDraftGoals({
                  ...draftGoals,
                  monthlyRevenueTargetInr: Number(e.target.value) || 0,
                })
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Daily collection goal (₹)
            </label>
            <input
              type="number"
              min={1000}
              step={1000}
              value={draftGoals.dailyCollectionTargetInr}
              onChange={(e) =>
                setDraftGoals({
                  ...draftGoals,
                  dailyCollectionTargetInr: Number(e.target.value) || 0,
                })
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Gross margin (%)
            </label>
            <input
              type="number"
              min={1}
              max={80}
              value={draftGoals.estimatedMarginPercent}
              onChange={(e) =>
                setDraftGoals({
                  ...draftGoals,
                  estimatedMarginPercent: Number(e.target.value) || 1,
                })
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Monthly fixed cost (₹)
            </label>
            <input
              type="number"
              min={0}
              step={2000}
              value={draftGoals.monthlyFixedExpenseInr}
              onChange={(e) =>
                setDraftGoals({
                  ...draftGoals,
                  monthlyFixedExpenseInr: Number(e.target.value) || 0,
                })
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-[#0B2545] hover:bg-[#133663] rounded-lg transition-colors cursor-pointer"
          >
            Save Targets
          </button>
        </form>
      )}

      {/* 4-Column Owner Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Est. Monthly Take-Home</p>
          <p className="text-2xl font-semibold text-[#0B2545] tabular-nums">
            {formatInr(estNetTakeHomeInr)}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            At {defaultGoals.estimatedMarginPercent}% margin after rent & staff
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Today vs Daily Goal</p>
          <p className="text-2xl font-semibold text-[#0B2545] tabular-nums">
            {dailyProgressPct}%
          </p>
          <div className="space-y-1">
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0070BA] rounded-full transition-all duration-300"
                style={{ width: `${dailyProgressPct}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              {formatInr(merchant.todayCollectionInr)} /{' '}
              {formatInr(defaultGoals.dailyCollectionTargetInr)}
            </p>
          </div>
        </div>

        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Cash Locked in Udhaar</p>
          <p className="text-2xl font-semibold text-[#0B2545] tabular-nums">
            {formatInr(pendingUdhaarTotal)}
          </p>
          <p className="text-xs text-amber-700 font-medium tabular-nums">
            {overdueAccounts.length} overdue account{overdueAccounts.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Loan Decision Status</p>
          <p className="text-lg font-semibold text-[#0B2545] leading-tight">
            {latestDecision ? latestDecision.decision : 'Ready to Evaluate'}
          </p>
          <button
            onClick={() => onNavigate('capital')}
            className="text-xs font-medium text-[#0070BA] hover:text-[#00529B] inline-flex items-center gap-1 cursor-pointer"
          >
            {latestDecision ? latestDecision.buyerProfile : 'Run seasonal decision check'}
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Main Analytics Split: Seasonal Profit Trend + Owner Checklist */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#0B2545]">
                6-Month Sales & Estimated Owner Profit
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Highlights seasonal peak months (Oct–Nov festive surge vs Jul–Aug dip)
              </p>
            </div>
            <p className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1 tabular-nums">
              <TrendingUp className="w-3.5 h-3.5" />
              Peak month +{Math.round((1.32 - 0.84) * 100)}% vs off-peak
            </p>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profitSeries} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  tickFormatter={(v) => formatCompactInr(Number(v))}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  formatter={(value: unknown, name: unknown) => [
                    formatInr(Number(value ?? 0)),
                    name === 'inflow' ? 'Monthly Sales' : 'Est. Net Profit',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="inflow" name="inflow" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="netProfit" name="netProfit" fill="#0B2545" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-slate-100 text-xs text-slate-600">
            <div className="flex items-center gap-5">
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#CBD5E1]" />
                Monthly Sales
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0B2545]" />
                Est. Owner Profit
              </span>
            </div>
            <span className="tabular-nums">
              Best day this week: <strong className="text-[#0B2545]">{bestDay.day}</strong> (
              {formatInr(bestDayTotal)})
            </span>
          </div>
        </div>

        {/* Owner Action Checklist */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0B2545]">Today’s Owner Checklist</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Track your own daily store priorities
              </p>
            </div>
            <span className="font-mono text-xs font-medium text-[#0070BA] tabular-nums">
              {completedChecklist}/{ownerChecklist.length} done
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {ownerChecklist.map((item) => {
              const done = Boolean(checkedIds[item.id]);
              return (
                <div
                  key={item.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleCheck(item.id)}
                    className="flex items-start gap-3 text-left min-w-0 cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        done
                          ? 'bg-[#0B2545] border-[#0B2545] text-white'
                          : 'bg-white border-slate-300'
                      }`}
                    >
                      {done && <Check className="w-3 h-3" />}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-sm font-medium ${
                          done ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      >
                        {item.label}
                      </span>
                      <span className="block text-xs text-slate-500 mt-0.5">{item.detail}</span>
                    </span>
                  </button>
                  <button
                    onClick={() => onNavigate(item.targetView)}
                    className="text-xs font-medium text-[#0070BA] hover:text-[#00529B] whitespace-nowrap shrink-0 cursor-pointer mt-0.5"
                  >
                    Open
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Summary: Store Health & Recent Decisions */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#0B2545]">Business Health Snapshot</h2>
          <div className="grid grid-cols-2 gap-y-4 gap-x-6 pt-1 text-xs">
            <div>
              <p className="text-slate-500">Repeat Customer Share</p>
              <p className="font-mono text-base font-semibold text-[#0B2545] tabular-nums mt-0.5">
                {merchant.repeatCustomerPercent}%
              </p>
            </div>
            <div>
              <p className="text-slate-500">Avg. Settlement Speed</p>
              <p className="font-mono text-base font-semibold text-[#0B2545] tabular-nums mt-0.5">
                {merchant.avgSettlementHours} hrs
              </p>
            </div>
            <div>
              <p className="text-slate-500">Monthly Revenue Target</p>
              <p className="font-mono text-base font-semibold text-[#0B2545] tabular-nums mt-0.5">
                {formatCompactInr(defaultGoals.monthlyRevenueTargetInr)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Next Auto-Settlement</p>
              <p className="font-mono text-base font-semibold text-[#0B2545] tabular-nums mt-0.5">
                {formatInr(merchant.nextSettlementInr)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#0B2545]">Saved Loan Decisions</h2>
            <button
              onClick={() => onNavigate('capital')}
              className="text-xs font-medium text-[#0070BA] hover:text-[#00529B] cursor-pointer"
            >
              Evaluate new
            </button>
          </div>
          {merchant.loanDecisions && merchant.loanDecisions.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {merchant.loanDecisions.slice(0, 3).map((dec) => (
                <div
                  key={dec.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{dec.buyerProfile}</p>
                    <p className="text-slate-500 truncate">{dec.headline}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-semibold ${
                        dec.decision === 'Approve'
                          ? 'text-emerald-700'
                          : dec.decision === 'Approve with Conditions'
                            ? 'text-amber-700'
                            : 'text-red-700'
                      }`}
                    >
                      {dec.decision}
                    </p>
                    <p className="font-mono text-slate-500 tabular-nums">
                      {formatInr(dec.recommendedAmountInr)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-600 leading-relaxed pt-1">
              No loan decisions evaluated yet for {merchant.shopName}. Open Capital & Cover to run
              an explainable decision check (including Seasonal Buyer scenarios) with clear reasons.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
