import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  LoanDecisionRecord,
  LoanDecisionResult,
  MerchantProfile,
  SeasonalityType,
} from '../types';
import { buildMerchantContext, formatInr } from '../utils/format';

interface LoanDecisionPanelProps {
  merchant: MerchantProfile;
  onSaveDecision: (record: LoanDecisionRecord) => void;
}

const SEASONALITY_OPTIONS: SeasonalityType[] = [
  'Seasonal Buyer (Festive / Wedding)',
  'Steady Year-Round',
  'Monsoon / Weather Sensitive',
  'School / Exam Cycle',
];

const SCENARIO_PRESETS: Array<{
  id: string;
  label: string;
  amountFactor: number;
  tenureDays: number;
  seasonality: SeasonalityType;
  peakLift: number;
  existingEmi: number;
  vintageMonths: number;
  purpose: string;
  notes: string;
}> = [
  {
    id: 'seasonal',
    label: 'Seasonal Buyer (Diwali / Wedding)',
    amountFactor: 0.72,
    tenureDays: 180,
    seasonality: 'Seasonal Buyer (Festive / Wedding)',
    peakLift: 65,
    existingEmi: 8500,
    vintageMonths: 30,
    purpose: 'Bulk festive inventory & dry-fruit hampers ahead of Diwali rush',
    notes: 'Sales dip ~20% in Jul-Aug but surge strongly Oct-Dec during weddings & festivals.',
  },
  {
    id: 'steady',
    label: 'Steady Supermarket Operator',
    amountFactor: 0.5,
    tenureDays: 180,
    seasonality: 'Steady Year-Round',
    peakLift: 15,
    existingEmi: 12000,
    vintageMonths: 42,
    purpose: 'Working capital buffer for multi-lane FMCG & cold-chain replenishment',
    notes: 'Consistent daily POS, QR, and Soundbox inflows across all 4 weeks.',
  },
  {
    id: 'stretched',
    label: 'Stretched Cashflow / High EMI',
    amountFactor: 0.95,
    tenureDays: 90,
    seasonality: 'Monsoon / Weather Sensitive',
    peakLift: 30,
    existingEmi: 38000,
    vintageMonths: 11,
    purpose: 'Urgent expansion stock while existing supplier bills are overdue',
    notes: 'High fixed monthly EMI plus weather-sensitive footfall volatility.',
  },
];

export default function LoanDecisionPanel({
  merchant,
  onSaveDecision,
}: LoanDecisionPanelProps) {
  const [requestedAmount, setRequestedAmount] = useState(
    Math.round(merchant.maxEligibleLoanInr * 0.72),
  );
  const [tenureDays, setTenureDays] = useState(180);
  const [seasonality, setSeasonality] = useState<SeasonalityType>(
    'Seasonal Buyer (Festive / Wedding)',
  );
  const [peakSeasonLiftPercent, setPeakSeasonLiftPercent] = useState(65);
  const [existingMonthlyEmiInr, setExistingMonthlyEmiInr] = useState(8500);
  const [vintageMonths, setVintageMonths] = useState(30);
  const [purpose, setPurpose] = useState(
    'Bulk festive inventory & dry-fruit hampers ahead of Diwali rush',
  );
  const [notes, setNotes] = useState(
    'Sales dip ~20% in Jul-Aug but surge strongly Oct-Dec during weddings & festivals.',
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LoanDecisionResult | null>(null);

  useEffect(() => {
    setRequestedAmount(Math.round(merchant.maxEligibleLoanInr * 0.72));
    setResult(null);
    setError(null);
  }, [merchant.id, merchant.maxEligibleLoanInr]);

  const applyPreset = (presetId: string) => {
    const preset = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setRequestedAmount(Math.round(merchant.maxEligibleLoanInr * preset.amountFactor));
    setTenureDays(preset.tenureDays);
    setSeasonality(preset.seasonality);
    setPeakSeasonLiftPercent(preset.peakLift);
    setExistingMonthlyEmiInr(preset.existingEmi);
    setVintageMonths(preset.vintageMonths);
    setPurpose(preset.purpose);
    setNotes(preset.notes);
    setError(null);
  };

  const handleRunDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/munim/loan-decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantContext: buildMerchantContext(merchant),
          requestedAmountInr: requestedAmount,
          tenureDays,
          seasonality,
          purpose,
          existingMonthlyEmiInr,
          vintageMonths,
          peakSeasonLiftPercent,
          notes,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to generate loan decision right now.');
      }
      const parsed = data as LoanDecisionResult;
      setResult(parsed);
      onSaveDecision({
        ...parsed,
        id: `DEC-${Math.floor(1000 + Math.random() * 9000)}`,
        requestedAmountInr: requestedAmount,
        seasonality,
        purpose,
        decidedAt: new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Decision check failed.');
    } finally {
      setLoading(false);
    }
  };

  const decisionsLog = merchant.loanDecisions ?? [];

  const decisionTone = (decision: LoanDecisionResult['decision']) => {
    if (decision === 'Approve') return 'text-emerald-700';
    if (decision === 'Approve with Conditions') return 'text-amber-700';
    return 'text-red-700';
  };

  return (
    <div className="space-y-6">
      {/* Quick Scenario Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 mr-1">Try scenario:</span>
        {SCENARIO_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset.id)}
            className="px-3 py-1.5 text-xs font-medium text-[#0B2545] bg-white border border-slate-300 hover:border-[#0070BA] hover:text-[#0070BA] rounded-lg transition-colors cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Applicant Profile Form */}
        <form
          onSubmit={handleRunDecision}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-[#0B2545]">Loan Decision Inputs</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Combines live UPI/POS inflows and B2B credit risk with retail seasonality.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Requested amount (₹)
              </label>
              <input
                type="number"
                min={10000}
                step={5000}
                value={requestedAmount}
                onChange={(e) => setRequestedAmount(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tenure (days)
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
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Buyer & demand pattern
            </label>
            <select
              value={seasonality}
              onChange={(e) => setSeasonality(e.target.value as SeasonalityType)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            >
              {SEASONALITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Peak lift (%)
              </label>
              <input
                type="number"
                min={0}
                max={200}
                value={peakSeasonLiftPercent}
                onChange={(e) => setPeakSeasonLiftPercent(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Existing EMI
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={existingMonthlyEmiInr}
                onChange={(e) => setExistingMonthlyEmiInr(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Vintage (mo)
              </label>
              <input
                type="number"
                min={1}
                max={240}
                value={vintageMonths}
                onChange={(e) => setVintageMonths(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Loan purpose
            </label>
            <input
              type="text"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Seasonal / cashflow notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0B2545] hover:bg-[#133663] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Evaluating Decision & Reasons…' : 'Evaluate Loan Decision'}
          </button>
        </form>

        {/* Decision Output & Audit Trail */}
        <div className="lg:col-span-7 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
              {error}
            </div>
          )}

          {result ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-slate-500">
                    {result.buyerProfile} · {result.confidencePercent}% decision confidence
                  </p>
                  <h3 className={`text-xl font-semibold ${decisionTone(result.decision)}`}>
                    {result.decision}
                  </h3>
                  <p className="text-sm font-medium text-[#0B2545]">{result.headline}</p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <p className="text-xs text-slate-500">Recommended sanction</p>
                  <p className="font-mono text-xl font-semibold text-[#0B2545] tabular-nums">
                    {formatInr(result.recommendedAmountInr)}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-xs font-medium text-slate-500">Suggested repayment structure</p>
                <p className="text-sm text-[#0B2545] font-medium mt-1">
                  {result.suggestedStructure}
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-[#0B2545]">Reasons behind this decision</h4>
                <div className="divide-y divide-slate-100">
                  {result.reasons.map((reason, idx) => (
                    <div key={`${reason.factor}-${idx}`} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                      {reason.impact === 'Positive' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : reason.impact === 'Caution' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <p className="text-sm font-medium text-slate-900">{reason.factor}</p>
                          <span
                            className={`text-xs font-medium ${
                              reason.impact === 'Positive'
                                ? 'text-emerald-700'
                                : reason.impact === 'Caution'
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                            }`}
                          >
                            {reason.impact}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                          {reason.explanation}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {result.conditionsOrNextSteps.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <h4 className="text-sm font-semibold text-[#0B2545]">Conditions & next steps</h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {result.conditionsOrNextSteps.map((step) => (
                      <li key={step}>• {step}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600 leading-relaxed">
              Select a scenario preset (such as{' '}
              <span className="font-medium text-[#0B2545]">Seasonal Buyer</span>) or customize the
              store’s EMI and peak-season lift on the left, then click{' '}
              <span className="font-medium text-[#0B2545]">Evaluate Loan Decision</span> to see
              whether to approve, condition, or defer with clear reasons.
            </div>
          )}

          {decisionsLog.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#0B2545]">Recent Decision History</h3>
              <div className="divide-y divide-slate-100">
                {decisionsLog.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-medium text-slate-800 mr-2">{item.id}</span>
                      <span className="text-slate-700">{item.buyerProfile}</span>
                      <span className="text-slate-400 mx-1.5">·</span>
                      <span className="text-slate-600 tabular-nums">
                        {formatInr(item.requestedAmountInr)} → {formatInr(item.recommendedAmountInr)}
                      </span>
                    </div>
                    <span className={`font-medium shrink-0 ${decisionTone(item.decision)}`}>
                      {item.decision} ({item.decidedAt})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
