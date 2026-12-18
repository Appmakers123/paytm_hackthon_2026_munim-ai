import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Camera,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HERO_STOREFRONT_IMAGE } from '../data/merchants';
import type { MerchantProfile, ViewId } from '../types';
import { formatCompactInr, formatInr } from '../utils/format';

interface OverviewViewProps {
  merchant: MerchantProfile;
  onNavigate: (view: ViewId) => void;
  onOpenCopilot: (prefill?: string) => void;
  onOpenScanner: () => void;
}

export default function OverviewView({
  merchant,
  onNavigate,
  onOpenCopilot,
  onOpenScanner,
}: OverviewViewProps) {
  const growthPct =
    merchant.yesterdayCollectionInr > 0
      ? ((merchant.todayCollectionInr - merchant.yesterdayCollectionInr) /
          merchant.yesterdayCollectionInr) *
        100
      : 0;

  const pendingUdhaar = merchant.udhaarAccounts.reduce(
    (sum, acc) => sum + acc.amountDueInr,
    0,
  );
  const pendingTasks = merchant.agentTasks.filter(
    (t) => t.status === 'Pending Review',
  ).length;
  const lowStockCount = merchant.inventoryAlerts.filter(
    (item) => item.stockQty <= item.reorderAt,
  ).length;

  const weeklyTotals = merchant.weeklySeries.reduce(
    (acc, d) => {
      acc.upi += d.upi;
      acc.soundbox += d.soundbox;
      acc.cardCash += d.cardCash;
      return acc;
    },
    { upi: 0, soundbox: 0, cardCash: 0 },
  );
  const weekSum = weeklyTotals.upi + weeklyTotals.soundbox + weeklyTotals.cardCash;

  const channelBreakdown = [
    {
      label: 'UPI QR Direct',
      amount: weeklyTotals.upi,
      pct: Math.round((weeklyTotals.upi / weekSum) * 100),
      barClass: 'bg-[#0B2545]',
    },
    {
      label: 'Soundbox Alerts',
      amount: weeklyTotals.soundbox,
      pct: Math.round((weeklyTotals.soundbox / weekSum) * 100),
      barClass: 'bg-[#0070BA]',
    },
    {
      label: 'Card, POS & Cash',
      amount: weeklyTotals.cardCash,
      pct: Math.round((weeklyTotals.cardCash / weekSum) * 100),
      barClass: 'bg-[#94A3B8]',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Split Hero Header Row with balanced storefront visual */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-slate-500">
              {merchant.locality}, {merchant.city}
              <span className="mx-2 text-slate-300" aria-hidden="true">
                ·
              </span>
              {merchant.category}
              <span className="mx-2 text-slate-300" aria-hidden="true">
                ·
              </span>
              {merchant.upiHandle}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B2545] leading-tight">
              Good morning, {merchant.ownerName.split(' ')[0]}. Collections are up{' '}
              {growthPct >= 0 ? `+${growthPct.toFixed(1)}%` : `${growthPct.toFixed(1)}%`} today.
            </h1>
            <p className="text-sm text-slate-600 max-w-xl leading-relaxed">
              {pendingTasks} autonomous task{pendingTasks === 1 ? '' : 's'} are ready for your
              one-click approval, and {lowStockCount} fast-moving SKU
              {lowStockCount === 1 ? '' : 's'} need restocking before the weekend rush.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('teammates')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0B2545] hover:bg-[#133663] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              Review {pendingTasks} Agent Actions
            </button>
            <button
              onClick={onOpenScanner}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#0B2545] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Scan Supplier Bill
            </button>
            <button
              onClick={() =>
                onOpenCopilot(
                  'Summarize my cashflow today and tell me the single smartest action to take right now.',
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-[#0070BA] hover:text-[#00529B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ask Munim AI
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-0 bg-slate-100">
          <img
            src={HERO_STOREFRONT_IMAGE}
            alt="Modern Indian retail checkout counter with payment soundbox and smartphone"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B2545]/80 via-[#0B2545]/15 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 text-white">
            <p className="text-xs text-white/80">Next auto-settlement</p>
            <div className="flex items-baseline justify-between gap-4 mt-0.5">
              <p className="text-xl font-semibold tabular-nums">
                {formatInr(merchant.nextSettlementInr)}
              </p>
              <p className="text-xs text-white/85 tabular-nums">
                Est. {merchant.avgSettlementHours}h window
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-Column KPI Strip (single elevation, hairline dividers) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Today’s Collections</p>
          <p className="text-2xl font-semibold text-[#0B2545] tabular-nums">
            {formatInr(merchant.todayCollectionInr)}
          </p>
          <p className="text-xs text-emerald-700 font-medium tabular-nums inline-flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            {growthPct >= 0 ? '+' : ''}
            {growthPct.toFixed(1)}% vs yesterday
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Pending Udhaar (Khata)</p>
          <p className="text-2xl font-semibold text-[#0B2545] tabular-nums">
            {formatInr(pendingUdhaar)}
          </p>
          <p className="text-xs text-amber-700 font-medium tabular-nums">
            {merchant.udhaarAccounts.length} active customer accounts
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Est. Monthly GST Payable</p>
          <p className="text-2xl font-semibold text-[#0B2545] tabular-nums">
            {formatInr(merchant.gstPayableEstimateInr)}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {merchant.todayOrders} orders logged today
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Working Capital Limit</p>
          <p className="text-2xl font-semibold text-[#0B2545] tabular-nums">
            {formatCompactInr(merchant.maxEligibleLoanInr)}
          </p>
          <button
            onClick={() => onNavigate('capital')}
            className="text-xs font-medium text-[#0070BA] hover:text-[#00529B] inline-flex items-center gap-1 cursor-pointer"
          >
            Check repayment plan
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Main Analytics Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 7-Day Collection Velocity Chart */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-6">
            <div>
              <h2 className="text-base font-semibold text-[#0B2545]">
                7-Day Collection Velocity
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily inflows across UPI QR, Soundbox alerts, and card or cash bills
              </p>
            </div>
            <p className="text-sm font-semibold text-[#0B2545] tabular-nums">
              {formatInr(weekSum)} this week
            </p>
          </div>

          <div className="h-[268px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={merchant.weeklySeries} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                  }}
                  formatter={(value: unknown) => [formatInr(Number(value ?? 0)), '']}
                />
                <Bar dataKey="upi" name="UPI QR" stackId="a" fill="#0B2545" radius={[0, 0, 0, 0]} />
                <Bar
                  dataKey="soundbox"
                  name="Soundbox"
                  stackId="a"
                  fill="#0070BA"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="cardCash"
                  name="Card & Cash"
                  stackId="a"
                  fill="#CBD5E1"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center gap-6 mt-4 pt-4 border-t border-slate-100 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0B2545]" />
              UPI QR Direct
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0070BA]" />
              Soundbox Alerts
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#CBD5E1]" />
              Card, POS & Cash
            </span>
          </div>
        </div>

        {/* Channel Mix & Priority Alerts */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-[#0B2545]">Channel Mix</h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-5">
              Share of weekly gross collections
            </p>
            <div className="space-y-4">
              {channelBreakdown.map((ch) => (
                <div key={ch.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{ch.label}</span>
                    <span className="text-slate-500 tabular-nums">
                      {formatCompactInr(ch.amount)} · {ch.pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${ch.barClass} rounded-full transition-all duration-300`}
                      style={{ width: `${ch.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-[#0B2545]">Inventory Watch</h2>
              <button
                onClick={() => onNavigate('teammates')}
                className="text-xs font-medium text-[#0070BA] hover:text-[#00529B] cursor-pointer"
              >
                Draft PO
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {merchant.inventoryAlerts.map((item) => {
                const isLow = item.stockQty <= item.reorderAt;
                const daysLeft = Math.max(0.5, item.stockQty / item.dailySellRate);
                return (
                  <div
                    key={item.sku}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {item.stockQty} left · {item.supplier}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium tabular-nums whitespace-nowrap shrink-0 ${
                        isLow ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {isLow ? `~${daysLeft.toFixed(1)}d left` : 'Healthy'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Hackathon Track Pathways (clean horizontal 3-column grid, unboxed hairline dividers) */}
      <section className="grid grid-cols-1 md:grid-cols-3 bg-white border border-slate-200 rounded-xl divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <button
          onClick={() => onNavigate('growth')}
          className="text-left p-6 hover:bg-slate-50/80 transition-colors cursor-pointer group"
        >
          <p className="text-xs font-medium text-slate-500">01. Merchant Growth AI</p>
          <h3 className="text-base font-semibold text-[#0B2545] mt-1.5 group-hover:text-[#0070BA] transition-colors">
            Launch WhatsApp reactivation
          </h3>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            Turn lapsed regulars into repeat evening buyers with multilingual Hinglish, Marathi,
            or English offers.
          </p>
        </button>

        <button
          onClick={() => onNavigate('capital')}
          className="text-left p-6 hover:bg-slate-50/80 transition-colors cursor-pointer group"
        >
          <p className="text-xs font-medium text-slate-500">02. Financial Journeys</p>
          <h3 className="text-base font-semibold text-[#0B2545] mt-1.5 group-hover:text-[#0070BA] transition-colors">
            Transparent credit & shop cover
          </h3>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            Plain-language eligibility backed by real UPI inflow consistency and daily
            auto-deduct comfort sliders.
          </p>
        </button>

        <button
          onClick={() => onNavigate('teammates')}
          className="text-left p-6 hover:bg-slate-50/80 transition-colors cursor-pointer group"
        >
          <p className="text-xs font-medium text-slate-500">03. Autonomous Teammates</p>
          <h3 className="text-base font-semibold text-[#0B2545] mt-1.5 group-hover:text-[#0070BA] transition-colors">
            Approve ready-to-run actions
          </h3>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            AI scans overdue khata, stockout risks, and duplicate scans so you execute in one
            click instead of chasing bills.
          </p>
        </button>
      </section>
    </div>
  );
}
