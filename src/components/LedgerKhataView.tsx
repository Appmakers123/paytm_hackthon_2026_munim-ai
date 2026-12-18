import { Camera, CheckCircle2, Plus, Search, Send } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { MerchantProfile, TransactionEntry } from '../types';
import { formatInr } from '../utils/format';

interface LedgerKhataViewProps {
  merchant: MerchantProfile;
  onOpenScanner: () => void;
  onAddTransaction: (entry: Omit<TransactionEntry, 'id' | 'timestamp'>) => void;
  onSendUdhaarReminder: (accountId: string) => void;
  onSettleUdhaar: (accountId: string) => void;
}

export default function LedgerKhataView({
  merchant,
  onOpenScanner,
  onAddTransaction,
  onSendUdhaarReminder,
  onSettleUdhaar,
}: LedgerKhataViewProps) {
  const [subTab, setSubTab] = useState<'ledger' | 'khata'>('ledger');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | TransactionEntry['type']>('All');
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  // Quick-add form state
  const [counterparty, setCounterparty] = useState('');
  const [entryType, setEntryType] = useState<TransactionEntry['type']>('Sale');
  const [mode, setMode] = useState<TransactionEntry['mode']>('UPI QR');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return merchant.transactions.filter((t) => {
      if (typeFilter !== 'All' && t.type !== typeFilter) return false;
      if (!q) return true;
      return (
        t.customerOrVendor.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        (t.note ?? '').toLowerCase().includes(q)
      );
    });
  }, [merchant.transactions, search, typeFilter]);

  const totalPendingUdhaar = merchant.udhaarAccounts.reduce(
    (sum, acc) => sum + acc.amountDueInr,
    0,
  );
  const overdueCount = merchant.udhaarAccounts.filter((a) => a.overdueDays > 7).length;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!counterparty.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) return;
    onAddTransaction({
      customerOrVendor: counterparty.trim(),
      type: entryType,
      mode,
      amountInr: Math.round(numericAmount),
      gstInr: mode === 'Cash' ? 0 : Math.round(numericAmount * 0.05),
      status: mode === 'Card/POS' ? 'Pending' : 'Settled',
      note: note.trim() || undefined,
    });
    setCounterparty('');
    setAmount('');
    setNote('');
    setShowQuickAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B2545]">
            Transactions & Digital Khata
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Live payment ledger, GST breakdown, and customer udhaar balances for{' '}
            {merchant.shopName}.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setShowQuickAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#0B2545] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Entry
          </button>
          <button
            onClick={onOpenScanner}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-[#0B2545] hover:bg-[#133663] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            Scan Bill with AI
          </button>
        </div>
      </div>

      {/* Inline Quick Entry Panel */}
      {showQuickAdd && (
        <form
          onSubmit={handleQuickAdd}
          className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Customer or Supplier
            </label>
            <input
              type="text"
              required
              value={counterparty}
              onChange={(e) => setCounterparty(e.target.value)}
              placeholder="e.g., Ramesh Traders"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
            <select
              value={entryType}
              onChange={(e) => setEntryType(e.target.value as TransactionEntry['type'])}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0070BA]"
            >
              <option value="Sale">Sale</option>
              <option value="Stock Purchase">Stock Purchase</option>
              <option value="Expense">Expense</option>
              <option value="Refund">Refund</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as TransactionEntry['mode'])}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0070BA]"
            >
              <option value="UPI QR">UPI QR</option>
              <option value="Soundbox">Soundbox</option>
              <option value="Card/POS">Card/POS</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Amount (₹)</label>
            <input
              type="number"
              required
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="1500"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-[#0070BA]"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-[#0070BA] hover:bg-[#00529B] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setShowQuickAdd(false)}
              className="px-3 py-2 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Segmented Control: Ledger vs Khata */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          <button
            onClick={() => setSubTab('ledger')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'ledger'
                ? 'bg-white text-[#0B2545] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Payment Ledger ({merchant.transactions.length})
          </button>
          <button
            onClick={() => setSubTab('khata')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'khata'
                ? 'bg-white text-[#0B2545] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Digital Udhaar ({merchant.udhaarAccounts.length})
          </button>
        </div>

        {subTab === 'ledger' ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, ID, or note..."
                className="pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-56 focus:outline-none focus:border-[#0070BA]"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as 'All' | TransactionEntry['type'])
              }
              className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            >
              <option value="All">All Types</option>
              <option value="Sale">Sales</option>
              <option value="Stock Purchase">Stock Purchases</option>
              <option value="Expense">Expenses</option>
              <option value="Refund">Refunds</option>
            </select>
          </div>
        ) : (
          <p className="text-xs text-slate-600 tabular-nums">
            Total receivable:{' '}
            <span className="font-semibold text-[#0B2545]">
              {formatInr(totalPendingUdhaar)}
            </span>{' '}
            · {overdueCount} overdue over 7 days
          </p>
        )}
      </div>

      {/* Table Views */}
      {subTab === 'ledger' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Reference & Time</th>
                  <th className="py-3 px-4">Counterparty</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">GST</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500 text-sm">
                      No matching entries found. Clear filters or scan a new bill to log it.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => {
                    const isOutflow =
                      tx.type === 'Stock Purchase' || tx.type === 'Expense' || tx.type === 'Refund';
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-mono text-xs font-medium text-slate-700">
                            {tx.id}
                          </span>
                          <span className="block text-xs text-slate-500 tabular-nums">
                            {tx.timestamp}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">{tx.customerOrVendor}</p>
                          {tx.note && (
                            <p className="text-xs text-slate-500 truncate max-w-xs">
                              {tx.note}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                          {tx.type}
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          {tx.mode}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`text-xs font-medium ${
                              tx.status === 'Settled'
                                ? 'text-emerald-700'
                                : tx.status === 'Flagged'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatInr(tx.gstInr)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                            isOutflow ? 'text-slate-900' : 'text-emerald-700'
                          }`}
                        >
                          {isOutflow ? '-' : '+'}
                          {formatInr(tx.amountInr)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {merchant.udhaarAccounts.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-900">All khata balances settled</p>
              <p className="text-xs text-slate-500 mt-1">
                Zero overdue customer credit accounts right now.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {merchant.udhaarAccounts.map((acc) => {
                const isOverdue = acc.overdueDays > 7;
                return (
                  <div
                    key={acc.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <h3 className="text-sm font-semibold text-slate-900">
                          {acc.customerName}
                        </h3>
                        <span className="text-xs text-slate-500 tabular-nums">
                          {acc.phone}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {acc.lastOrderNote}
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={`font-medium tabular-nums ${
                            isOverdue ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          {acc.overdueDays} days pending
                        </span>
                        {acc.reminderSent && (
                          <>
                            <span className="mx-1.5 text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-emerald-700 font-medium">Reminder sent</span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-base font-semibold text-[#0B2545] tabular-nums mr-1">
                        {formatInr(acc.amountDueInr)}
                      </span>
                      <button
                        onClick={() => onSendUdhaarReminder(acc.id)}
                        disabled={acc.reminderSent}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0070BA] bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {acc.reminderSent ? 'Reminded' : 'WhatsApp Nudge'}
                      </button>
                      <button
                        onClick={() => onSettleUdhaar(acc.id)}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[#0B2545] hover:bg-[#133663] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Mark Settled
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
