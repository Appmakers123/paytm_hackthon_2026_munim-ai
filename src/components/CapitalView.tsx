import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  CapitalApplication,
  LoanDecisionRecord,
  MerchantProfile,
  UnderwritingResult,
} from '../types';
import { buildMerchantContext, formatInr } from '../utils/format';
import LoanDecisionPanel from './LoanDecisionPanel';

interface CapitalViewProps {
  merchant: MerchantProfile;
  onSubmitApplication: (app: CapitalApplication) => void;
  onSaveLoanDecision: (record: LoanDecisionRecord) => void;
}

export default function CapitalView({
  merchant,
  onSubmitApplication,
  onSaveLoanDecision,
}: CapitalViewProps) {
  const [subTab, setSubTab] = useState<'decision' | 'cashflow'>('decision');
  const [amount, setAmount] = useState(Math.round(merchant.maxEligibleLoanInr * 0.5));
  const [tenureDays, setTenureDays] = useState(180);
  const [dailyDeductPct, setDailyDeductPct] = useState(10);
  const [purpose, setPurpose] = useState('Festive inventory restock & supplier discount');
  const [includeInsurance, setIncludeInsurance] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [assessment, setAssessment] = useState<UnderwritingResult | null>(null);

  useEffect(() => {
    setAmount(Math.round(merchant.maxEligibleLoanInr * 0.5));
    setAssessment(null);
    setError(null);
  }, [merchant.id, merchant.maxEligibleLoanInr]);

  const dailyAvgUpi = Math.round(merchant.monthlyUpiVolumeInr / 30);
  const dailyRepayment = Math.round((dailyAvgUpi * dailyDeductPct) / 100);
  const interestRateAnnual = 16.5;
  const totalRepayable = Math.round(
    amount * (1 + (interestRateAnnual / 100) * (tenureDays / 365)),
  );
  const estimatedDaysToClear =
    dailyRepayment > 0 ? Math.ceil(totalRepayable / dailyRepayment) : tenureDays;

  const cashflowSeries = [1, 2, 3, 4, 5, 6].map((month) => ({
    month: `M${month}`,
    grossInflow: merchant.monthlyUpiVolumeInr,
    afterDeduction: Math.max(
      0,
      merchant.monthlyUpiVolumeInr -
        (month * 30 <= estimatedDaysToClear ? dailyRepayment * 30 : 0),
    ),
  }));

  const handleAnalyze = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/munim/underwrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantContext: buildMerchantContext(merchant),
          requestedAmountInr: amount,
          purpose,
          tenureDays,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not evaluate working capital eligibility.');
      }
      setAssessment(data as UnderwritingResult);
      if (data.suggestedDailyDeductionPercent) {
        setDailyDeductPct(Math.min(20, Math.max(5, Math.round(data.suggestedDailyDeductionPercent))));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run eligibility check.');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    onSubmitApplication({
      id: `CAP-${Math.floor(1000 + Math.random() * 9000)}`,
      amountInr: amount,
      tenureDays,
      purpose,
      dailyDeductionPercent: dailyDeductPct,
      insuranceIncluded: includeInsurance,
      submittedAt: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'Submitted for Instant Review',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Track 2 · AI-Powered Financial Journeys</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B2545] mt-1">
            Working Capital & Shop Cover
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Run an explainable loan decision (including seasonal buyers) or preview daily UPI
            repayment comfort for {merchant.shopName}.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSubTab('decision')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'decision'
                ? 'bg-white text-[#0B2545] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Loan Decision & Reasons
          </button>
          <button
            type="button"
            onClick={() => setSubTab('cashflow')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'cashflow'
                ? 'bg-white text-[#0B2545] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Cashflow & Shop Cover
          </button>
        </div>
      </div>

      {subTab === 'decision' ? (
        <LoanDecisionPanel merchant={merchant} onSaveDecision={onSaveLoanDecision} />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Configurator */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label className="text-sm font-medium text-slate-800">Amount needed</label>
              <span className="font-mono text-lg font-semibold text-[#0B2545] tabular-nums">
                {formatInr(amount)}
              </span>
            </div>
            <input
              type="range"
              min={50000}
              max={merchant.maxEligibleLoanInr}
              step={25000}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full accent-[#0070BA] cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-500 tabular-nums mt-1">
              <span>₹50,000</span>
              <span>Pre-qualified up to {formatInr(merchant.maxEligibleLoanInr)}</span>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label className="text-sm font-medium text-slate-800">
                Daily UPI auto-deduct comfort
              </label>
              <span className="font-mono text-sm font-semibold text-[#0070BA] tabular-nums">
                {dailyDeductPct}% ({formatInr(dailyRepayment)}/day)
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={20}
              step={1}
              value={dailyDeductPct}
              onChange={(e) => setDailyDeductPct(Number(e.target.value))}
              className="w-full accent-[#0070BA] cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Target tenure
              </label>
              <select
                value={tenureDays}
                onChange={(e) => setTenureDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
              >
                <option value={90}>90 days</option>
                <option value={180}>180 days</option>
                <option value={270}>270 days</option>
                <option value={365}>365 days</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Est. payoff pace
              </label>
              <div className="px-3 py-2 text-sm font-mono font-medium text-[#0B2545] bg-slate-50 border border-slate-200 rounded-lg tabular-nums">
                ~{estimatedDaysToClear} days
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              How will you use these funds?
            </label>
            <input
              type="text"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            />
          </div>

          <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={includeInsurance}
              onChange={(e) => setIncludeInsurance(e.target.checked)}
              className="mt-1 accent-[#0B2545]"
            />
            <span>
              Add Shop & Stock Shield micro-insurance (fire, burglary & water damage)
            </span>
          </label>

          <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between text-xs text-slate-600">
            <span>Est. total repayable (16.5% p.a. indicative)</span>
            <span className="font-mono text-sm font-semibold text-[#0B2545] tabular-nums">
              {formatInr(totalRepayable)}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0B2545] hover:bg-[#133663] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Analyzing Cashflow…' : 'Explain My Eligibility'}
            </button>
            <button
              onClick={handleApply}
              className="px-4 py-2.5 text-sm font-medium text-[#0070BA] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Submit Request
            </button>
          </div>
        </div>

        {/* Right Side: Chart + AI Plain-Language Underwriting */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-[#0B2545]">
              Monthly Take-Home After Daily Auto-Deduct
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-5">
              Projected net cashflow keeping {100 - dailyDeductPct}% of daily UPI inflows liquid
            </p>
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cashflowSeries}>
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
                    tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [formatInr(Number(value ?? 0)), '']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="grossInflow"
                    name="Gross UPI Inflow"
                    stroke="#94A3B8"
                    fill="#F1F5F9"
                    strokeWidth={1.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="afterDeduction"
                    name="Liquid Take-Home"
                    stroke="#0070BA"
                    fill="#E0F2FE"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
              {error}
            </div>
          )}

          {assessment ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[#0070BA]">{assessment.verdict}</p>
                  <h3 className="text-lg font-semibold text-[#0B2545] mt-0.5">
                    {assessment.headline}
                  </h3>
                </div>
                <p className="text-xs text-slate-600 tabular-nums">
                  Suggested comfort limit:{' '}
                  <span className="font-mono font-semibold text-[#0B2545]">
                    {formatInr(assessment.recommendedLimitInr)}
                  </span>
                </p>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {assessment.plainLanguageExplanation}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <p className="text-xs font-medium text-emerald-700 mb-2">Cashflow strengths</p>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {assessment.keyStrengths.map((s) => (
                      <li key={s}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-medium text-amber-700 mb-2">Things to watch</p>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {assessment.watchouts.map((w) => (
                      <li key={w}>• {w}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#0B2545] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#0B2545]">
                      {assessment.recommendedInsurance.planName}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {assessment.recommendedInsurance.whyItFits}
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="font-mono text-sm font-semibold text-[#0B2545] tabular-nums">
                    {formatInr(assessment.recommendedInsurance.monthlyPremiumInr)}/mo
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Cover {formatInr(assessment.recommendedInsurance.coverAmountInr)}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
              Adjust your amount and daily deduction comfort on the left, then click{' '}
              <span className="font-medium text-[#0B2545]">Explain My Eligibility</span> for a
              plain-language breakdown of cashflow safety and recommended shop insurance.
            </div>
          )}

          {merchant.capitalApplications.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#0B2545]">Submitted Requests</h3>
              <div className="divide-y divide-slate-100">
                {merchant.capitalApplications.map((app) => (
                  <div
                    key={app.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-mono font-medium text-slate-800">{app.id}</span>
                      <span className="text-slate-600">
                        {formatInr(app.amountInr)} · {app.tenureDays}d · {app.dailyDeductionPercent}%
                        daily deduct
                      </span>
                    </div>
                    <span className="text-emerald-700 font-medium">
                      {app.status} ({app.submittedAt})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
