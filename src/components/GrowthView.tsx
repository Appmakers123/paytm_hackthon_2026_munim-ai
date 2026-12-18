import { Check, Copy, Loader2, Send } from 'lucide-react';
import { useState } from 'react';
import type {
  CampaignDraftResult,
  LanguageOption,
  LaunchedCampaign,
  MerchantProfile,
} from '../types';
import { buildMerchantContext } from '../utils/format';

interface GrowthViewProps {
  merchant: MerchantProfile;
  onLaunchCampaign: (campaign: LaunchedCampaign) => void;
}

const GOAL_PRESETS = [
  'Bring back repeat customers during slow weekday hours',
  'Move excess stock with a crisp weekend bundle offer',
  'Promote monthly subscription / bulk order savings',
];

export default function GrowthView({ merchant, onLaunchCampaign }: GrowthViewProps) {
  const [goal, setGoal] = useState(GOAL_PRESETS[0]);
  const [audience, setAudience] = useState('Repeat UPI customers inactive 14+ days');
  const [language, setLanguage] = useState<LanguageOption>('Hinglish');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<CampaignDraftResult | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setCopied(false);
    try {
      const response = await fetch('/api/munim/campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantContext: buildMerchantContext(merchant),
          goal,
          audience,
          language,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate campaign copy.');
      }
      setDraft(data as CampaignDraftResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate campaign.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft.whatsappCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some iframe contexts
    }
  };

  const handleLaunch = () => {
    if (!draft) return;
    onLaunchCampaign({
      id: `CMP-${Math.floor(100 + Math.random() * 900)}`,
      campaignName: draft.campaignName,
      offerHeadline: draft.offerHeadline,
      whatsappCopy: draft.whatsappCopy,
      smsCopy: draft.smsCopy,
      audience,
      language,
      expectedOutcome: draft.expectedOutcome,
      launchedAt: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">Track 1 · Merchant Growth AI</p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0B2545] mt-1">
          Customer Growth Studio
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Write warm, spam-free WhatsApp and SMS campaigns grounded in {merchant.shopName}’s
          local customer base and inventory levels.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Campaign goal
            </label>
            <textarea
              rows={3}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {GOAL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGoal(preset)}
                  className="text-xs text-[#0070BA] hover:text-[#00529B] hover:underline cursor-pointer text-left"
                >
                  Use: {preset.slice(0, 32)}…
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Target customer group
            </label>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            >
              <option>Repeat UPI customers inactive 14+ days</option>
              <option>Top 50 monthly spenders</option>
              <option>Walk-in customers within 1 km</option>
              <option>B2B / office accounts</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageOption)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            >
              <option value="Hinglish">Hinglish (Roman script)</option>
              <option value="English">English</option>
              <option value="Hindi">Hindi (Devanagari)</option>
              <option value="Marathi">Marathi</option>
            </select>
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0B2545] hover:bg-[#133663] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Drafting Campaign…' : 'Generate Offer Copy'}
          </button>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
              {error}
            </div>
          )}

          {draft ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Best send window: {draft.bestSendWindow}
                  <span className="mx-1.5 text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  {draft.expectedOutcome}
                </p>
                <h2 className="text-lg font-semibold text-[#0B2545] mt-1">
                  {draft.campaignName}
                </h2>
                <p className="text-sm font-medium text-[#0070BA] mt-0.5">
                  {draft.offerHeadline}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-slate-600">WhatsApp message</p>
                  <button
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0070BA] hover:text-[#00529B] cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy text'}
                  </button>
                </div>
                <div className="p-4 bg-[#ECFDF5] border border-emerald-200 rounded-xl text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {draft.whatsappCopy}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-600">Compact SMS version</p>
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
                  {draft.smsCopy}
                </div>
              </div>

              <p className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Tip:</span>{' '}
                {draft.tipForMerchant}
              </p>

              <div className="pt-2 border-t border-slate-100 flex items-center gap-3">
                <button
                  onClick={handleLaunch}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0B2545] hover:bg-[#133663] rounded-lg transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Queue Campaign Send
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
              Choose a campaign goal and language on the left to generate localized WhatsApp and
              SMS messages tailored for <span className="font-medium">{merchant.shopName}</span>.
            </div>
          )}

          {merchant.launchedCampaigns.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#0B2545]">Queued Campaigns</h3>
              <div className="divide-y divide-slate-100">
                {merchant.launchedCampaigns.map((c) => (
                  <div
                    key={c.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">{c.campaignName}</p>
                      <p className="text-xs text-slate-500">
                        {c.audience} · {c.language} · {c.expectedOutcome}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">
                      Queued at {c.launchedAt}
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
