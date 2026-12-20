import {
  Check,
  CheckCircle2,
  Copy,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import { useState } from 'react';
import { HERO_STOREFRONT_IMAGE } from '../data/merchants';
import DemoVideoPlayer from './DemoVideoPlayer';

const INITIAL_CHECKS = [
  {
    id: 'pitch',
    title: 'Upload Your Pitch (PDF / DOC / DOCX ≤ 2 MB, or JPG / PNG ≤ 12 MB)',
    detail: 'Use "Save Pitch as PDF" below to export the 6-slide landscape deck as a crisp vector PDF (well under 2 MB).',
  },
  {
    id: 'demo',
    title: 'Demo Link (Accessible Google Drive link)',
    detail: 'Record a 90-second screen walkthrough using the script below, upload to Drive, and set sharing to "Anyone with the link can view".',
  },
  {
    id: 'github',
    title: 'GitHub Repo Link',
    detail: 'Push this project (includes a ready README.md and server.ts) to a public GitHub repository and paste the repo URL.',
  },
  {
    id: 'paytm',
    title: 'Paytm Referral & ₹10 UPI Payment Screenshot',
    detail: 'Verify the download link opens the official Paytm app store listing (One97 Communications). If using a personal account, blur sensitive bank account/UPI reference numbers outside the required payment proof.',
  },
];

const DEMO_SCRIPT = `0:00 - 0:15 | Intro & Problem
"Every growing Indian supermarket and modern retail store — like Apna Bazaar — manages multi-lane UPI QR, POS settlements, supplier invoices, and seasonal loans across separate tools. This is Munim AI — an AI business partner for digitally savvy Indian merchants built across all three Paytm Build for India tracks."

0:15 - 0:30 | Multi-Store Overview
Show Apna Bazaar Supermart (Dadar West, Mumbai): today's ₹1.68L collections, 7-day UPI/Soundbox velocity chart, pending B2B credit, and GST estimate. Switch briefly to FreshBasket Daily Market (Bengaluru) or RPM Electronics (Delhi) to prove every KPI and AI prompt adapts live.

0:30 - 0:45 | Multimodal Bill Scan + Live Ledger
Click "Scan Bill", click "Try Sample Invoice", extract structured items & GST with Gemini, and click "Save Entry to Live Ledger" to show live updates.

0:45 - 1:00 | Track 3: Autonomous AI Teammates
Open AI Teammates, switch draft language to Hinglish, click "Run Fresh Agent Scan", edit a drafted WhatsApp udhaar nudge, and click "Approve & Execute".

1:00 - 1:15 | Track 2: AI-Powered Financial Journeys
Open Capital & Cover, drag the Daily UPI Auto-Deduct slider to preview liquid take-home cashflow, then click "Explain My Eligibility" for plain-language credit & shop micro-insurance advice.

1:15 - 1:30 | Track 1: Growth Studio & Ask Munim Copilot
Open Growth Studio to generate a Hinglish/Marathi WhatsApp reactivation offer, then open "Ask Munim" and ask a live question about overdue udhaar.`;

export default function PitchKitView() {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copiedScript, setCopiedScript] = useState(false);

  const toggleCheck = (id: string) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = Object.values(checked).filter(Boolean).length;

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(DEMO_SCRIPT);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      // Clipboard may be blocked in sandboxed iframe
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-8">
      {/* Screen-only Controls Header */}
      <div className="print-hide space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              devSemble Mumbai Submission Kit
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0B2545] mt-1">
              Pitch Deck & Submission Checklist
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Export a clean 6-slide PDF pitch deck (well under the 2 MB limit), follow the
              90-second demo script, and track every required form field.
            </p>
          </div>
          <button
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0B2545] hover:bg-[#133663] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Save Pitch as PDF
          </button>
        </div>

        {/* Interactive 90-Second Animated Demo Video */}
        <DemoVideoPlayer />

        {/* Checklist */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-[#0B2545]">
              Required Form Fields
            </h2>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {completedCount} of {INITIAL_CHECKS.length} ready
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {INITIAL_CHECKS.map((item) => {
              const isDone = Boolean(checked[item.id]);
              return (
                <button
                  key={item.id}
                  onClick={() => toggleCheck(item.id)}
                  className="w-full text-left px-6 py-4 flex items-start gap-3.5 hover:bg-slate-50/70 transition-colors cursor-pointer"
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      isDone
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isDone && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        isDone ? 'text-slate-500 line-through' : 'text-[#0B2545]'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Credibility reminder */}
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-sm text-amber-950">
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs leading-relaxed">
            <p className="font-semibold text-amber-900">
              Before completing the Paytm referral task
            </p>
            <p>
              Double-check that the referral redirects strictly to the official Paytm app by
              One97 Communications on Google Play or the Apple App Store, never share an OTP
              or UPI PIN, and crop or blur sensitive bank details before uploading your ₹10
              payment screenshot.
            </p>
          </div>
        </div>

        {/* 90-second Demo Script */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#0B2545]">
                90-Second Demo Video Script (for Google Drive)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Walk through all three hackathon tracks in one concise screen recording
              </p>
            </div>
            <button
              onClick={handleCopyScript}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0070BA] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              {copiedScript ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedScript ? 'Copied' : 'Copy script'}
            </button>
          </div>
          <pre className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
            {DEMO_SCRIPT}
          </pre>
        </section>

        <div className="pt-2">
          <h2 className="text-base font-semibold text-[#0B2545]">
            Pitch Deck Preview (6 Slides — Exported as PDF)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            In your browser print dialog, choose Destination: Save as PDF, Layout: Landscape,
            and enable Background Graphics.
          </p>
        </div>
      </div>

      {/* Printable 6-Slide Pitch Deck */}
      <div className="space-y-6">
        {/* Slide 1: Cover */}
        <section className="print-slide bg-[#0B2545] text-white rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[420px]">
          <div className="md:col-span-7 p-10 lg:p-14 flex flex-col justify-between">
            <p className="text-xs font-medium text-sky-200">
              Paytm Build for India AI Hackathon · Mumbai Edition
            </p>
            <div className="space-y-4 my-8">
              <h2 className="text-4xl lg:text-5xl font-bold tracking-tight">Munim AI</h2>
              <p className="text-lg text-sky-100 max-w-md leading-relaxed">
                The autonomous AI business partner for India’s modern supermarkets & digital-first retail —
                turning daily UPI inflows into faster collections, smarter restocks, and
                transparent capital.
              </p>
            </div>
            <p className="text-xs text-slate-300">
              Covers Tracks 1, 2 & 3 · Merchant Growth AI · Financial Journeys · Autonomous AI Teammates
            </p>
          </div>
          <div className="md:col-span-5 relative min-h-[240px]">
            <img
              src={HERO_STOREFRONT_IMAGE}
              alt="Modern Indian retail checkout counter"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </section>

        {/* Slide 2: Problem */}
        <section className="print-slide bg-white border border-slate-200 rounded-xl p-10 lg:p-14 flex flex-col justify-between min-h-[420px]">
          <p className="text-xs font-medium text-[#0070BA]">01. The Problem</p>
          <div className="space-y-6 my-6">
            <h2 className="text-3xl font-semibold text-[#0B2545] max-w-3xl">
              Millions of Indian merchants accept instant UPI payments, yet still run the
              business behind the counter manually.
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-200">
              <div>
                <h3 className="text-base font-semibold text-[#0B2545]">Cash locked in khata</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Overdue customer credit goes uncollected for 15–30 days because follow-ups
                  rely on awkward manual calls.
                </p>
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#0B2545]">Stockouts & leakage</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Paper supplier invoices, untracked GST, and unverified duplicate UPI refunds
                  erode thin retail margins.
                </p>
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#0B2545]">Opaque credit jargon</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Merchants hesitate to take working capital or shop cover because repayment
                  impact on daily cashflow feels unclear.
                </p>
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-400">Munim AI · Slide 2 of 6</p>
        </section>

        {/* Slide 3: Solution */}
        <section className="print-slide bg-white border border-slate-200 rounded-xl p-10 lg:p-14 flex flex-col justify-between min-h-[420px]">
          <p className="text-xs font-medium text-[#0070BA]">02. The Solution</p>
          <div className="space-y-6 my-6">
            <h2 className="text-3xl font-semibold text-[#0B2545] max-w-3xl">
              One trusted workspace combining all three Build for India hackathon tracks.
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-200">
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">Track 1 · Growth AI</p>
                <h3 className="text-base font-semibold text-[#0B2545]">Growth Studio</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Hyperlocal WhatsApp & SMS campaigns in Hinglish, Hindi, Marathi, and English
                  built directly from store velocity.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">Track 2 · Financial Journeys</p>
                <h3 className="text-base font-semibold text-[#0B2545]">Capital & Cover</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Daily UPI auto-deduct slider paired with plain-language AI underwriting and
                  right-sized fire/stock micro-insurance.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">Track 3 · Autonomous Teammates</p>
                <h3 className="text-base font-semibold text-[#0B2545]">Action Queue</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  AI audits overdue udhaar, stockout risk, and flagged refunds—drafting
                  ready-to-execute messages for one-click approval.
                </p>
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-400">Munim AI · Slide 3 of 6</p>
        </section>

        {/* Slide 4: Architecture */}
        <section className="print-slide bg-white border border-slate-200 rounded-xl p-10 lg:p-14 flex flex-col justify-between min-h-[420px]">
          <p className="text-xs font-medium text-[#0070BA]">03. Working Architecture</p>
          <div className="space-y-6 my-6">
            <h2 className="text-3xl font-semibold text-[#0B2545]">
              AI is core to every workflow — not a bolted-on chatbot.
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t border-slate-200 text-sm">
              <div className="space-y-3">
                <h3 className="font-semibold text-[#0B2545]">Server-side AI Endpoints</h3>
                <ul className="space-y-2 text-slate-600">
                  <li>• Multilingual Copilot with executable navigation actions</li>
                  <li>• Autonomous operational scanner generating structured task queues</li>
                  <li>• Multimodal bill & receipt OCR extracting line items, GST & INR totals</li>
                  <li>• Plain-language working capital & micro-insurance underwriting</li>
                  <li>• Hyperlocal WhatsApp / SMS offer copy generator</li>
                </ul>
              </div>
              <div className="space-y-3">
                <h3 className="font-semibold text-[#0B2545]">Technical Stack</h3>
                <ul className="space-y-2 text-slate-600">
                  <li>• Frontend: React 19, TypeScript, Vite, Tailwind CSS, Recharts</li>
                  <li>• Backend: Node.js + Express full-stack server with typed JSON schemas</li>
                  <li>• Privacy: Stateless server-side inference with merchant-scoped context</li>
                  <li>• Demo Readiness: 3 pre-seeded Indian SMB profiles across Mumbai, Bengaluru & Delhi</li>
                </ul>
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-400">Munim AI · Slide 4 of 6</p>
        </section>

        {/* Slide 5: Impact & Pilot Plan */}
        <section className="print-slide bg-white border border-slate-200 rounded-xl p-10 lg:p-14 flex flex-col justify-between min-h-[420px]">
          <p className="text-xs font-medium text-[#0070BA]">04. Mumbai Pilot & Measurable Impact</p>
          <div className="space-y-6 my-6">
            <h2 className="text-3xl font-semibold text-[#0B2545]">
              90-day pilot rollout across Dadar, Andheri & Thane merchants
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-200">
              <div>
                <p className="font-mono text-2xl font-bold text-[#0B2545] tabular-nums">
                  Days 1–30
                </p>
                <p className="text-sm font-medium text-slate-800 mt-1">50 Modern Retail & Supermart stores</p>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Enable Soundbox-linked morning digest, multimodal bill scanning, and
                  Hinglish udhaar reminders. Target: 30% faster receivable collection.
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-[#0B2545] tabular-nums">
                  Days 31–60
                </p>
                <p className="text-sm font-medium text-slate-800 mt-1">Autonomous Ops Loop</p>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Activate one-click supplier PO drafts and duplicate-scan anomaly holds.
                  Target: 2+ hours saved daily per owner.
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-[#0B2545] tabular-nums">
                  Days 61–90
                </p>
                <p className="text-sm font-medium text-slate-800 mt-1">Credit & Cover Adoption</p>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Surface plain-language working capital and shop cover offers right when
                  restock alerts occur. Target: higher retention and trust.
                </p>
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-400">Munim AI · Slide 5 of 6</p>
        </section>

        {/* Slide 6: Summary */}
        <section className="print-slide bg-[#F8FAFC] border border-slate-200 rounded-xl p-10 lg:p-14 flex flex-col justify-between min-h-[420px]">
          <p className="text-xs font-medium text-[#0070BA]">05. Closing</p>
          <div className="space-y-4 my-8 max-w-2xl">
            <h2 className="text-3xl font-semibold text-[#0B2545]">
              Moving Paytm merchants from accepting payments to growing with an AI teammate.
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Live prototype tested across Supermarket (Mumbai), Modern Grocery (Bengaluru), and Electronics (Delhi) with multilingual support in English, Hinglish, Hindi, and Marathi.
            </p>
          </div>
          <div className="pt-6 border-t border-slate-200 flex flex-wrap justify-between gap-4 text-xs text-slate-500">
            <span>Munim AI · Paytm Build for India AI Hackathon (Mumbai)</span>
            <span>Repository & Live Demo Links attached in submission form</span>
          </div>
        </section>
      </div>
    </div>
  );
}
