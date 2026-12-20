import {
  Bot,
  Camera,
  CheckCircle2,
  Landmark,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquareText,
  Presentation,
  ReceiptText,
  Store,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import BillScannerModal from './components/BillScannerModal';
import CapitalView from './components/CapitalView';
import CopilotDrawer from './components/CopilotDrawer';
import GrowthView from './components/GrowthView';
import LedgerKhataView from './components/LedgerKhataView';
import OverviewView from './components/OverviewView';
import OwnerDashboardView from './components/OwnerDashboardView';
import PitchKitView from './components/PitchKitView';
import TeammatesView from './components/TeammatesView';
import { INITIAL_MERCHANTS } from './data/merchants';
import type {
  AgentTask,
  CapitalApplication,
  LaunchedCampaign,
  LoanDecisionRecord,
  MerchantProfile,
  OwnerGoals,
  TransactionEntry,
  ViewId,
} from './types';

const STORAGE_KEY = 'munim_ai_merchants_v1';

const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'owner', label: 'Owner Dashboard', icon: Store },
  { id: 'ledger', label: 'Ledger & Khata', icon: ReceiptText },
  { id: 'teammates', label: 'AI Teammates', icon: Bot },
  { id: 'capital', label: 'Capital & Cover', icon: Landmark },
  { id: 'growth', label: 'Growth Studio', icon: Megaphone },
  { id: 'pitch', label: 'Pitch Kit', icon: Presentation },
];

export default function App() {
  const [merchants, setMerchants] = useState<MerchantProfile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as MerchantProfile[];
        if (Array.isArray(parsed) && parsed.length === INITIAL_MERCHANTS.length) {
          return parsed;
        }
      }
    } catch {
      // Fallback to initial seeded profiles
    }
    return INITIAL_MERCHANTS;
  });

  const [activeMerchantId, setActiveMerchantId] = useState<string>(INITIAL_MERCHANTS[0].id);
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotPrefill, setCopilotPrefill] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merchants));
    } catch {
      // Ignore storage quota errors
    }
  }, [merchants]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((current) => (current === msg ? null : current));
    }, 3400);
  };

  const activeMerchant =
    merchants.find((m) => m.id === activeMerchantId) ?? merchants[0];

  const updateActiveMerchant = (updater: (m: MerchantProfile) => MerchantProfile) => {
    setMerchants((prev) =>
      prev.map((m) => (m.id === activeMerchant.id ? updater(m) : m)),
    );
  };

  const handleAddTransaction = (entry: Omit<TransactionEntry, 'id' | 'timestamp'>) => {
    const newTx: TransactionEntry = {
      ...entry,
      id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    updateActiveMerchant((m) => ({
      ...m,
      transactions: [newTx, ...m.transactions],
      todayCollectionInr:
        entry.type === 'Sale' ? m.todayCollectionInr + entry.amountInr : m.todayCollectionInr,
      todayOrders: entry.type === 'Sale' ? m.todayOrders + 1 : m.todayOrders,
      gstPayableEstimateInr:
        entry.type === 'Sale'
          ? m.gstPayableEstimateInr + entry.gstInr
          : Math.max(0, m.gstPayableEstimateInr - entry.gstInr),
    }));
    showNotice(`Logged ${entry.type}: ${entry.customerOrVendor}`);
  };

  const handleSendUdhaarReminder = (accountId: string) => {
    updateActiveMerchant((m) => ({
      ...m,
      udhaarAccounts: m.udhaarAccounts.map((u) =>
        u.id === accountId ? { ...u, reminderSent: true } : u,
      ),
    }));
    showNotice('WhatsApp UPI payment reminder queued.');
  };

  const handleSettleUdhaar = (accountId: string) => {
    const account = activeMerchant.udhaarAccounts.find((u) => u.id === accountId);
    if (!account) return;
    updateActiveMerchant((m) => ({
      ...m,
      udhaarAccounts: m.udhaarAccounts.filter((u) => u.id !== accountId),
      todayCollectionInr: m.todayCollectionInr + account.amountDueInr,
      transactions: [
        {
          id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
          timestamp: new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          customerOrVendor: account.customerName,
          type: 'Sale',
          mode: 'UPI QR',
          amountInr: account.amountDueInr,
          gstInr: 0,
          status: 'Settled',
          note: 'Khata balance settled via UPI link',
        },
        ...m.transactions,
      ],
    }));
    showNotice(`Settled ₹${account.amountDueInr.toLocaleString('en-IN')} from ${account.customerName}`);
  };

  const handleReplaceAgentTasks = (tasks: AgentTask[]) => {
    updateActiveMerchant((m) => ({ ...m, agentTasks: tasks }));
  };

  const handleUpdateTaskStatus = (
    taskId: string,
    status: AgentTask['status'],
    editedMessage?: string,
  ) => {
    const timeStr = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    updateActiveMerchant((m) => ({
      ...m,
      agentTasks: m.agentTasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status,
              draftMessage: editedMessage ?? t.draftMessage,
              executedAt: status === 'Executed' ? timeStr : t.executedAt,
            }
          : t,
      ),
    }));
    showNotice(status === 'Executed' ? 'Action approved and executed.' : 'Action dismissed.');
  };

  const handleSubmitCapital = (app: CapitalApplication) => {
    updateActiveMerchant((m) => ({
      ...m,
      capitalApplications: [app, ...m.capitalApplications],
    }));
    showNotice(`Working capital request ${app.id} submitted.`);
  };

  const handleSaveLoanDecision = (record: LoanDecisionRecord) => {
    updateActiveMerchant((m) => ({
      ...m,
      loanDecisions: [record, ...(m.loanDecisions ?? [])].slice(0, 20),
    }));
    showNotice(`Loan decision logged: ${record.decision}`);
  };

  const handleUpdateOwnerGoals = (goals: OwnerGoals) => {
    updateActiveMerchant((m) => ({ ...m, ownerGoals: goals }));
    showNotice('Owner targets saved.');
  };

  const handleLaunchCampaign = (campaign: LaunchedCampaign) => {
    updateActiveMerchant((m) => ({
      ...m,
      launchedCampaigns: [campaign, ...m.launchedCampaigns],
    }));
    showNotice(`Campaign "${campaign.campaignName}" queued for WhatsApp delivery.`);
  };

  const openCopilotWithPrompt = (prefill?: string) => {
    if (prefill) setCopilotPrefill(prefill);
    setCopilotOpen(true);
  };

  const currentNavLabel = NAV_ITEMS.find((n) => n.id === activeView)?.label ?? 'Overview';
  const pendingAgentCount = activeMerchant.agentTasks.filter(
    (t) => t.status === 'Pending Review',
  ).length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200 shrink-0">
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            setActiveView('overview');
            setMobileMenuOpen(false);
          }}
          className="text-xl font-bold tracking-tight text-[#0B2545] whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Munim
        </a>
        <button
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveView(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0B2545] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'teammates' && pendingAgentCount > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    active ? 'text-sky-200' : 'text-[#0070BA]'
                  }`}
                >
                  {pendingAgentCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Merchant Switcher Footer */}
      <div className="p-4 border-t border-slate-200 space-y-3 shrink-0">
        <label className="block text-xs font-medium text-slate-500">
          Switch demo merchant
        </label>
        <div className="flex items-center gap-3">
          <img
            src={activeMerchant.avatarUrl}
            alt={activeMerchant.ownerName}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover bg-slate-100 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <select
              value={activeMerchant.id}
              onChange={(e) => setActiveMerchantId(e.target.value)}
              aria-label="Select merchant store"
              className="w-full text-sm font-semibold text-[#0B2545] bg-transparent focus:outline-none cursor-pointer truncate"
            >
              {merchants.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.shopName}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 truncate">
              {activeMerchant.ownerName} · {activeMerchant.city}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="print-hide hidden lg:block w-[252px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="print-hide fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[268px] max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, max 2 clean actions on right */}
        <header className="print-hide h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate whitespace-nowrap">
              <span>{activeMerchant.shopName}</span>
              <span className="mx-2 text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#0B2545]">{currentNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setScannerOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#0B2545] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Scan Bill
            </button>
            <button
              onClick={() => openCopilotWithPrompt()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0070BA] hover:bg-[#00529B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquareText className="w-4 h-4" />
              Ask Munim
            </button>
          </div>
        </header>

        {/* Action Feedback Banner */}
        {notice && (
          <div className="print-hide fixed bottom-5 right-5 z-40 flex items-center gap-2 px-4 py-2.5 bg-[#0B2545] text-white text-sm rounded-lg shadow-lg">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* Active Workspace View */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-6 lg:py-8 print:p-0 print:max-w-none">
          {activeView === 'overview' && (
            <OverviewView
              merchant={activeMerchant}
              onNavigate={setActiveView}
              onOpenCopilot={openCopilotWithPrompt}
              onOpenScanner={() => setScannerOpen(true)}
            />
          )}
          {activeView === 'owner' && (
            <OwnerDashboardView
              merchant={activeMerchant}
              allMerchants={merchants}
              onSwitchMerchant={setActiveMerchantId}
              onUpdateGoals={handleUpdateOwnerGoals}
              onNavigate={setActiveView}
            />
          )}
          {activeView === 'ledger' && (
            <LedgerKhataView
              merchant={activeMerchant}
              onOpenScanner={() => setScannerOpen(true)}
              onAddTransaction={handleAddTransaction}
              onSendUdhaarReminder={handleSendUdhaarReminder}
              onSettleUdhaar={handleSettleUdhaar}
            />
          )}
          {activeView === 'teammates' && (
            <TeammatesView
              merchant={activeMerchant}
              onReplaceAgentTasks={handleReplaceAgentTasks}
              onUpdateTaskStatus={handleUpdateTaskStatus}
            />
          )}
          {activeView === 'capital' && (
            <CapitalView
              merchant={activeMerchant}
              onSubmitApplication={handleSubmitCapital}
              onSaveLoanDecision={handleSaveLoanDecision}
            />
          )}
          {activeView === 'growth' && (
            <GrowthView
              merchant={activeMerchant}
              onLaunchCampaign={handleLaunchCampaign}
            />
          )}
          {activeView === 'pitch' && <PitchKitView />}
        </main>
      </div>

      <CopilotDrawer
        open={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        merchant={activeMerchant}
        initialPrompt={copilotPrefill}
        onClearInitialPrompt={() => setCopilotPrefill(null)}
        onNavigate={setActiveView}
      />

      <BillScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onSaveToLedger={handleAddTransaction}
      />
    </div>
  );
}
