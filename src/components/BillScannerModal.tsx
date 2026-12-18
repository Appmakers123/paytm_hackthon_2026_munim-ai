import { CheckCircle2, FileText, Loader2, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { ScannedReceiptResult, TransactionEntry } from '../types';
import { formatInr } from '../utils/format';

interface BillScannerModalProps {
  open: boolean;
  onClose: () => void;
  onSaveToLedger: (entry: Omit<TransactionEntry, 'id' | 'timestamp'>) => void;
}

const SAMPLE_BILL_TEXT = `Tax Invoice #SWM-4812
Supplier: Sahyadri Wholesale Mart, APMC Vashi
Date: 18/12/2026
1. Fortune Sunlite Oil 5L Jar x 10 = ₹6,800
2. Aashirvaad Atta 10kg Bag x 8 = ₹3,280
3. Tata Salt 1kg x 20 = ₹520
Subtotal: ₹10,600
CGST (2.5%) + SGST (2.5%): ₹530
Grand Total: ₹11,130
Paid via UPI`;

export default function BillScannerModal({
  open,
  onClose,
  onSaveToLedger,
}: BillScannerModalProps) {
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [rawTextNote, setRawTextNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScannedReceiptResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const resetAndClose = () => {
    setImageBase64(null);
    setMimeType(null);
    setFileName(null);
    setRawTextNote('');
    setResult(null);
    setError(null);
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('Please pick an image smaller than 6 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.split(',')[1] || '';
      setImageBase64(base64);
      setMimeType(file.type || 'image/jpeg');
      setFileName(file.name);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleScan = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await fetch('/api/munim/analyze-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imageBase64 ?? undefined,
          mimeType: mimeType ?? undefined,
          rawTextNote: rawTextNote.trim() || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not scan bill.');
      }
      setResult(data as ScannedReceiptResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse bill right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!result) return;
    const modeMap: Record<ScannedReceiptResult['paymentMode'], TransactionEntry['mode']> = {
      UPI: 'UPI QR',
      'Bank Transfer': 'Bank Transfer',
      Cash: 'Cash',
      Credit: 'Bank Transfer',
    };
    onSaveToLedger({
      customerOrVendor: result.counterparty || 'Supplier Bill',
      type: result.entryType,
      mode: modeMap[result.paymentMode] ?? 'UPI QR',
      amountInr: Math.max(1, Math.round(result.totalInr)),
      gstInr: Math.max(0, Math.round(result.gstInr)),
      status: result.paymentMode === 'Credit' ? 'Pending' : 'Settled',
      note: result.summary,
    });
    resetAndClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={resetAndClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0B2545]">
              Scan Supplier Bill or Khata Note
            </h2>
            <p className="text-xs text-slate-500">
              Upload a photo or paste invoice text to extract GST, line items, and totals.
            </p>
          </div>
          <button
            onClick={resetAndClose}
            aria-label="Close scanner"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {/* Upload Area */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#0B2545] bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 rounded-lg cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#0070BA]" />
              {fileName ? fileName : 'Upload Bill Photo'}
            </button>
            <button
              type="button"
              onClick={() => setRawTextNote(SAMPLE_BILL_TEXT)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-xs font-medium text-[#0070BA] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              Try Sample Invoice
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Or paste bill / WhatsApp invoice text
            </label>
            <textarea
              rows={4}
              value={rawTextNote}
              onChange={(e) => setRawTextNote(e.target.value)}
              placeholder="Paste invoice details, vendor name, items, GST, and total..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0070BA]"
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {error}
            </div>
          )}

          <button
            onClick={handleScan}
            disabled={loading || (!imageBase64 && !rawTextNote.trim())}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0B2545] hover:bg-[#133663] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Extracting Invoice Details…' : 'Extract with Munim AI'}
          </button>

          {result && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">
                    {result.entryType} · {result.paymentMode} · {result.invoiceDate}
                  </p>
                  <h3 className="text-sm font-semibold text-[#0B2545] mt-0.5">
                    {result.counterparty}
                  </h3>
                </div>
                <div className="text-right">
                  <p className="font-mono text-base font-semibold text-[#0B2545] tabular-nums">
                    {formatInr(result.totalInr)}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    GST {formatInr(result.gstInr)}
                  </p>
                </div>
              </div>

              {result.items.length > 0 && (
                <div className="border-t border-slate-200 pt-2.5 space-y-1">
                  {result.items.map((item, idx) => (
                    <div
                      key={`${item.name}-${idx}`}
                      className="flex items-center justify-between text-xs text-slate-700"
                    >
                      <span>
                        {item.name} <span className="text-slate-400">({item.qty})</span>
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatInr(item.amountInr)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={handleSave}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Save Entry to Live Ledger
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
