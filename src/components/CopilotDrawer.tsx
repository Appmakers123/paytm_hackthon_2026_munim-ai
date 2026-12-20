import { ArrowUpRight, Loader2, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  CopilotMessage,
  LanguageOption,
  MerchantProfile,
  ViewId,
} from '../types';
import { buildMerchantContext } from '../utils/format';

interface CopilotDrawerProps {
  open: boolean;
  onClose: () => void;
  merchant: MerchantProfile;
  initialPrompt?: string | null;
  onClearInitialPrompt: () => void;
  onNavigate: (view: ViewId) => void;
}

const QUICK_PROMPTS = [
  'Which customer owes me the most overdue udhaar?',
  'Which items will stock out first before weekend?',
  'How much working capital is safe without hurting cashflow?',
];

export default function CopilotDrawer({
  open,
  onClose,
  merchant,
  initialPrompt,
  onClearInitialPrompt,
  onNavigate,
}: CopilotDrawerProps) {
  const [language, setLanguage] = useState<LanguageOption>('Hinglish');
  const [preferredModel, setPreferredModel] = useState<string>('auto');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [messagesByMerchant, setMessagesByMerchant] = useState<
    Record<string, CopilotMessage[]>
  >({});
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const messages = messagesByMerchant[merchant.id] ?? [];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, loading]);

  const sendMessage = async (
    textToSend: string,
    isRetry = false,
    overrideModel?: string,
  ) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError(null);
    setLastFailedPrompt(null);

    const priorMessages = messages;
    const baseMessages =
      isRetry &&
      priorMessages.length > 0 &&
      priorMessages[priorMessages.length - 1].role === 'user' &&
      priorMessages[priorMessages.length - 1].content === trimmed
        ? priorMessages
        : [
            ...priorMessages,
            {
              id: `usr-${Date.now()}`,
              role: 'user' as const,
              content: trimmed,
              timestamp: new Date().toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
              }),
            },
          ];

    setMessagesByMerchant((prev) => ({ ...prev, [merchant.id]: baseMessages }));
    if (!isRetry) setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/munim/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language,
          preferredModel: overrideModel ?? preferredModel,
          merchantContext: buildMerchantContext(merchant),
          history: baseMessages.slice(0, -1).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to reach Munim AI right now.');
      }

      const assistantMsg: CopilotMessage = {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        content: data.reply || 'Here is what I found in your live ledger.',
        keyInsight: data.keyInsight,
        suggestedActions: data.suggestedActions ?? [],
        modelUsed: data.modelUsed,
        fallbackUsed: Boolean(data.fallbackUsed),
        timestamp: new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setMessagesByMerchant((prev) => ({
        ...prev,
        [merchant.id]: [...baseMessages, assistantMsg],
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setLastFailedPrompt(trimmed);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && initialPrompt) {
      void sendMessage(initialPrompt);
      onClearInitialPrompt();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col z-10 shadow-xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#0B2545]">Ask Munim</h2>
            <p className="text-xs text-slate-500 truncate">
              Context: {merchant.shopName} ({merchant.city})
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <select
              value={preferredModel}
              onChange={(e) => setPreferredModel(e.target.value)}
              aria-label="AI model"
              className="px-2 py-1 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:border-[#0070BA]"
            >
              <option value="auto">Auto</option>
              <option value="gemini-helium">Helium</option>
              <option value="gemini-3.5-flash-lite">Flash Lite</option>
              <option value="gemini-4-hydrogen">Hydrogen</option>
            </select>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageOption)}
              aria-label="Reply language"
              className="px-2 py-1 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:border-[#0070BA]"
            >
              <option value="Hinglish">Hinglish</option>
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Marathi">Marathi</option>
            </select>
            <button
              onClick={onClose}
              aria-label="Close copilot"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Ask anything about today’s collections, GST estimate, overdue udhaar, low stock,
                or working capital comfort in English, Hinglish, Hindi, or Marathi.
              </p>
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">Suggested questions</p>
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    onClick={() => void sendMessage(q)}
                    className="w-full text-left px-3.5 py-2.5 text-xs font-medium text-[#0B2545] bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={
                msg.role === 'user'
                  ? 'ml-8 bg-[#0B2545] text-white rounded-xl rounded-br-sm px-4 py-2.5 text-sm'
                  : 'mr-4 space-y-2.5'
              }
            >
              {msg.role === 'user' ? (
                <p className="leading-relaxed">{msg.content}</p>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-xl rounded-bl-sm p-4 space-y-2.5">
                  <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {msg.content}
                  </p>
                  {msg.keyInsight && (
                    <p className="text-xs font-medium text-[#0070BA] border-t border-slate-200 pt-2">
                      Takeaway: {msg.keyInsight}
                    </p>
                  )}
                  {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {msg.suggestedActions.map((act) => (
                        <button
                          key={act.label}
                          onClick={() => {
                            onNavigate(act.targetView);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0B2545] bg-white border border-slate-300 hover:border-[#0070BA] hover:text-[#0070BA] rounded-md transition-colors cursor-pointer"
                          title={act.actionNote}
                        >
                          {act.label}
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}
                  {msg.modelUsed && (
                    <p className="text-[11px] text-slate-400 pt-1">
                      {msg.modelUsed}
                      {msg.fallbackUsed ? ' · auto-backup used' : ''}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="inline-flex items-center gap-2 text-xs text-slate-500 py-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0070BA]" />
              Reading live ledger…
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 space-y-2">
              <p>{error}</p>
              {lastFailedPrompt && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedPrompt, true)}
                    className="px-2.5 py-1 bg-white border border-red-300 hover:bg-red-100 text-red-900 font-medium rounded-md cursor-pointer"
                  >
                    Retry Auto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreferredModel('gemini-3.5-flash-lite');
                      void sendMessage(lastFailedPrompt, true, 'gemini-3.5-flash-lite');
                    }}
                    className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 text-[#0B2545] font-medium rounded-md cursor-pointer"
                  >
                    Try Flash Lite
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask in English, Hinglish, or Hindi…"
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="p-2.5 bg-[#0B2545] hover:bg-[#133663] disabled:opacity-50 text-white rounded-lg transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
