import { CheckCircle2, Loader2, RefreshCw, Sparkles, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { AgentTask, LanguageOption, MerchantProfile } from '../types';
import { buildMerchantContext } from '../utils/format';

interface TeammatesViewProps {
  merchant: MerchantProfile;
  onReplaceAgentTasks: (tasks: AgentTask[]) => void;
  onUpdateTaskStatus: (taskId: string, status: AgentTask['status'], editedMessage?: string) => void;
}

export default function TeammatesView({
  merchant,
  onReplaceAgentTasks,
  onUpdateTaskStatus,
}: TeammatesViewProps) {
  const [filter, setFilter] = useState<'Pending Review' | 'Executed' | 'All'>('Pending Review');
  const [language, setLanguage] = useState<LanguageOption>('Hinglish');
  const [scanning, setScanning] = useState(false);
  const [scanSummary, setScanSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({});

  const visibleTasks = merchant.agentTasks.filter((t) => {
    if (filter === 'All') return true;
    return t.status === filter;
  });

  const pendingCount = merchant.agentTasks.filter((t) => t.status === 'Pending Review').length;
  const executedCount = merchant.agentTasks.filter((t) => t.status === 'Executed').length;

  const handleRunScan = async () => {
    setScanning(true);
    setError(null);
    setScanSummary(null);
    try {
      const response = await fetch('/api/munim/autonomous-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantContext: buildMerchantContext(merchant),
          language,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not complete autonomous scan.');
      }
      const newTasks: AgentTask[] = (data.tasks ?? []).map(
        (t: Omit<AgentTask, 'id' | 'status'>, idx: number) => ({
          ...t,
          id: `AGT-${Date.now()}-${idx}`,
          status: 'Pending Review' as const,
        }),
      );
      if (newTasks.length > 0) {
        onReplaceAgentTasks([
          ...newTasks,
          ...merchant.agentTasks.filter((existing) => existing.status === 'Executed'),
        ]);
        setScanSummary(data.summary || `Found ${newTasks.length} new priority actions.`);
        setFilter('Pending Review');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run agent scan right now.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Track 3 · Autonomous AI Teammates</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B2545] mt-1">
            Action Queue
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Munim scans overdue khata, stockout timelines, and flagged refunds to prepare
            ready-to-send WhatsApp messages and supplier orders you can approve in one click.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageOption)}
            aria-label="Draft message language"
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
          >
            <option value="Hinglish">Drafts in Hinglish</option>
            <option value="English">Drafts in English</option>
            <option value="Hindi">Drafts in Hindi</option>
            <option value="Marathi">Drafts in Marathi</option>
          </select>
          <button
            onClick={handleRunScan}
            disabled={scanning}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0B2545] hover:bg-[#133663] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {scanning ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            {scanning ? 'Scanning Live Ledger…' : 'Run Fresh Agent Scan'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
          {error}
        </div>
      )}

      {scanSummary && (
        <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl text-sm text-[#0B2545] flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-[#0070BA] mt-0.5 shrink-0" />
          <span>{scanSummary}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
        {(['Pending Review', 'Executed', 'All'] as const).map((tab) => {
          const count =
            tab === 'Pending Review'
              ? pendingCount
              : tab === 'Executed'
                ? executedCount
                : merchant.agentTasks.length;
          return (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab
                  ? 'bg-white text-[#0B2545] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      {/* Task Cards */}
      {visibleTasks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-12 px-6 text-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-900">
            {filter === 'Pending Review'
              ? 'All caught up — zero pending actions.'
              : 'No tasks in this view yet.'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Run a fresh agent scan to let Munim inspect the latest store activity.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleTasks.map((task) => {
            const draftValue = draftEdits[task.id] ?? task.draftMessage;
            const isPending = task.status === 'Pending Review';
            return (
              <article
                key={task.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-500">
                      {task.category}
                      <span className="mx-1.5 text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      {task.channel}
                      <span className="mx-1.5 text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={
                          task.priority === 'High' ? 'text-red-700 font-semibold' : 'text-amber-700'
                        }
                      >
                        {task.priority} priority
                      </span>
                    </p>
                    <h2 className="text-base font-semibold text-[#0B2545]">{task.title}</h2>
                    <p className="text-xs text-slate-600">
                      To: <span className="font-medium text-slate-800">{task.recipient}</span>
                      <span className="mx-1.5 text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      Est. impact:{' '}
                      <span className="font-medium text-emerald-700 tabular-nums">
                        {task.estimatedImpact}
                      </span>
                    </p>
                  </div>

                  <span
                    className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                      task.status === 'Executed'
                        ? 'text-emerald-700'
                        : task.status === 'Dismissed'
                          ? 'text-slate-500'
                          : 'text-[#0070BA]'
                    }`}
                  >
                    {task.status === 'Executed' && task.executedAt
                      ? `Executed · ${task.executedAt}`
                      : task.status}
                  </span>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">{task.rationale}</p>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-500">
                    Prepared message (editable before sending)
                  </label>
                  <textarea
                    rows={3}
                    disabled={!isPending}
                    value={draftValue}
                    onChange={(e) =>
                      setDraftEdits((prev) => ({ ...prev, [task.id]: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#0070BA] disabled:opacity-80"
                  />
                </div>

                {isPending && (
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      onClick={() => onUpdateTaskStatus(task.id, 'Executed', draftValue)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0B2545] hover:bg-[#133663] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Approve & Execute
                    </button>
                    <button
                      onClick={() => onUpdateTaskStatus(task.id, 'Dismissed')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <XCircle className="w-4 h-4" />
                      Dismiss
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
