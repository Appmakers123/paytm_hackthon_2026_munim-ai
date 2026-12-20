# Munim AI — Merchant Growth & Autonomous Teammates

Built for the **Paytm Build for India AI Hackathon – Mumbai Edition** (co-organized by Paytm Community & devSemble).

Munim AI is an AI business partner, autonomous teammate, and transparent financial readiness workspace designed for digitally savvy, multi-counter Indian retail operators (supermarkets like Apna Bazaar, modern grocery chains, and organized electronics retail).

## Alignment with Hackathon Tracks

1. **Track 1 — Merchant Growth AI (`Growth Studio`)**
   - Hyperlocal WhatsApp & SMS offer generator in **Hinglish, Hindi, Marathi, and English**, grounded in each store's live repeat customer ratio, category, and inventory.
2. **Track 2 — AI-Powered Financial Journeys (`Capital & Cover`)**
   - Interactive working capital calculator with a daily UPI auto-deduct comfort slider (`5%–20%`), net cashflow projection chart, plain-language eligibility underwriting, and contextual Shop & Stock Shield micro-insurance recommendations.
3. **Track 3 — Autonomous AI Teammates (`AI Teammates`)**
   - Live operational scanner that audits overdue udhaar (khata) balances, stockout timelines, and duplicate/flagged refunds to prepare editable WhatsApp reminders, supplier purchase orders, and settlement checks for one-click approval.

Additional core workflow:
- **Transactions & Digital Khata**: Searchable live payment ledger, GST estimate tracking, udhaar reminders, one-click settlement, and a **multimodal Bill & Receipt Scanner** that extracts vendor details, line items, GST, and INR totals from uploaded invoice photos or pasted text.
- **Ask Munim Copilot**: Slide-over multilingual assistant reading the active merchant's live ledger snapshot and returning actionable buttons into the right workspace view.
- **Pitch Kit**: Built-in 6-slide exportable PDF pitch deck, 90-second demo script, and submission checklist for the devSemble Mumbai form.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide React
- **Backend**: Node.js + Express (`server.ts`) mounting Vite middleware in dev
- **AI**: `@google/genai` SDK via server-side **Interactions API** (`ai.interactions.create`) with structured JSON outputs (`gemini-4-hydrogen`)
- **Persistence**: Browser `localStorage` for instant multi-merchant demo state across refreshes

## API Routes (`server.ts`)

- `POST /api/munim/chat` — Live multilingual business copilot with suggested actions
- `POST /api/munim/autonomous-run` — Autonomous operational scan returning 3 executable tasks
- `POST /api/munim/analyze-receipt` — Multimodal invoice/receipt OCR to structured ledger entry
- `POST /api/munim/underwrite` — Plain-language working capital & shop insurance assessment
- `POST /api/munim/campaign` — Localized WhatsApp & SMS customer reactivation copy

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Set `GEMINI_API_KEY` in your environment (see `.env.example`).
3. Start the full-stack server on port `3000`:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## License

Apache-2.0
