import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';
const MODEL_CANDIDATES = ['gemini-helium', 'gemini-3.5-flash-lite', 'gemini-4-hydrogen'] as const;
const ATTEMPT_TIMEOUT_MS = 14000;

type SupportedModel = (typeof MODEL_CANDIDATES)[number];

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please check Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function isAuthOrKeyError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return (
    msg.includes('api_key_invalid') ||
    msg.includes('permission_denied') ||
    msg.includes('not configured') ||
    msg.includes('invalid api key')
  );
}

function isTransientHighDemandError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('temporarily') ||
    msg.includes('504') ||
    msg.includes('deadline') ||
    msg.includes('timed out')
  );
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s.`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function buildModelOrder(preferredModel?: string): SupportedModel[] {
  if (preferredModel && (MODEL_CANDIDATES as readonly string[]).includes(preferredModel)) {
    const preferred = preferredModel as SupportedModel;
    return [preferred, ...MODEL_CANDIDATES.filter((m) => m !== preferred)];
  }
  return [...MODEL_CANDIDATES];
}

async function runInteractionWithFallback(
  ai: GoogleGenAI,
  params: {
    input: unknown;
    system_instruction?: string;
    generation_config?: Record<string, unknown>;
    store?: boolean;
    response_format?: Record<string, unknown>;
  },
  preferredModel?: string,
): Promise<{ output_text?: string; modelUsed: SupportedModel; fallbackUsed: boolean; attemptedModels: SupportedModel[] }> {
  const candidates = buildModelOrder(preferredModel);
  const attemptedModels: SupportedModel[] = [];
  let lastError: unknown;

  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    attemptedModels.push(model);
    try {
      const result = (await withTimeout(
        ai.interactions.create({
          ...params,
          model,
        } as Parameters<typeof ai.interactions.create>[0]),
        ATTEMPT_TIMEOUT_MS,
        model,
      )) as { output_text?: string };

      if (!result?.output_text || !result.output_text.trim()) {
        throw new Error(`${model} returned an empty response.`);
      }

      return {
        output_text: result.output_text,
        modelUsed: model,
        fallbackUsed: i > 0,
        attemptedModels,
      };
    } catch (err) {
      lastError = err;
      // Never hide invalid/missing API key errors behind failover attempts
      if (isAuthOrKeyError(err) || i === candidates.length - 1) {
        throw err;
      }
      // Small backoff before trying the alternative model
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw lastError;
}

const ttsCache = new Map<string, string>();
const TTS_DISK_CACHE_DIR = path.resolve(__dirname, '.tts-cache');
const FREE_FEMALE_VOICE = 'en-IN-NeerjaExpressiveNeural';

function extractApiErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : 'Unexpected server error while calling Gemini.';
  const lower = raw.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('not configured')) {
    return {
      status: 401,
      message: 'Please check your GEMINI_API_KEY in the Settings > Secrets panel.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('rate limit') || lower.includes('429')) {
    const retryMatch = raw.match(/retry in\s+([0-9hms.\s]+)/i);
    const retryNote = retryMatch ? ` Retry in ${retryMatch[1].trim()}.` : '';
    return {
      status: 429,
      message: `Gemini API rate limit reached for your current key.${retryNote} Try again shortly or switch to a billing-enabled API key in Settings > Secrets.`,
    };
  }
  if (isTransientHighDemandError(err)) {
    return {
      status: 503,
      message: 'Munim AI is experiencing temporary high demand. Please retry in a few seconds.',
    };
  }
  return { status: 500, message: raw };
}

function parseJsonSafe<T>(text: string | undefined, fallbackError: string): T {
  if (!text) {
    throw new Error(fallbackError);
  }
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

const app = express();
app.use(express.json({ limit: '15mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, model: MODEL_NAME, fallbackModels: MODEL_CANDIDATES });
});

// 1. Live Multilingual Business Copilot (Track 1 + Track 3)
app.post('/api/munim/chat', async (req: Request, res: Response) => {
  try {
    const {
      message,
      language = 'English',
      merchantContext,
      history = [],
      preferredModel = 'auto',
    } = req.body as {
      message: string;
      language?: string;
      merchantContext: Record<string, unknown>;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
      preferredModel?: string;
    };

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Please enter a question for Munim.' });
      return;
    }

    const ai = getGeminiClient();
    const recentHistory = history
      .slice(-6)
      .map((h) => `${h.role === 'user' ? 'Merchant' : 'Munim'}: ${h.content}`)
      .join('\n');

    const prompt = `Merchant Live Snapshot (JSON):
${JSON.stringify(merchantContext, null, 2)}

Recent Conversation:
${recentHistory || 'None'}

Current Merchant Question: ${message.trim()}
Preferred Reply Language: ${language}`;

    const interaction = await runInteractionWithFallback(
      ai,
      {
        input: prompt,
        system_instruction: `You are Munim, a trusted AI business partner built for digitally savvy Indian supermarkets and modern retail operators (like Apna Bazaar, multi-lane POS, UPI QR, Soundbox, B2B/society credit, GST, settlements, working capital).
Respond strictly in the requested language (${language}): if Hinglish, write natural Roman-script Hindi+English used by modern Indian retail operators; if Hindi, write clear Devanagari Hindi; if Marathi, write clear Marathi; if English, write concise plain business English.
Always reference exact INR (₹) numbers, customer names, or SKUs from the Merchant Live Snapshot when relevant. Keep "reply" concise (2-4 crisp sentences or short bullets, no fluff).
Return structured JSON matching the schema with 1-3 concrete, executable suggestedActions the merchant can trigger in the app.`,
        generation_config: { thinking_level: 'low' },
        store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: {
              type: 'string',
              description: 'Concise, grounded answer referencing the merchant live snapshot numbers.',
            },
            keyInsight: {
              type: 'string',
              description: 'One short takeaway sentence summarizing the highest-leverage insight.',
            },
            suggestedActions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: {
                    type: 'string',
                    description: 'Plain 3-5 word action button label (e.g., Review overdue reminders).',
                  },
                  targetView: {
                    type: 'string',
                    enum: ['overview', 'owner', 'ledger', 'teammates', 'capital', 'growth'],
                  },
                  actionNote: {
                    type: 'string',
                    description: 'Brief note describing what will happen next.',
                  },
                },
                required: ['label', 'targetView', 'actionNote'],
              },
            },
          },
          required: ['reply', 'keyInsight', 'suggestedActions'],
        },
      },
      },
      preferredModel === 'auto' ? undefined : preferredModel,
    );

    const data = parseJsonSafe<Record<string, unknown>>(
      interaction.output_text,
      'Munim returned an empty response.',
    );
    res.json({
      ...data,
      modelUsed: interaction.modelUsed,
      fallbackUsed: interaction.fallbackUsed,
      attemptedModels: interaction.attemptedModels,
    });
  } catch (err) {
    const { status, message } = extractApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 2. Autonomous AI Teammate Scanner (Track 3)
app.post('/api/munim/autonomous-run', async (req: Request, res: Response) => {
  try {
    const { merchantContext, language = 'Hinglish' } = req.body as {
      merchantContext: Record<string, unknown>;
      language?: string;
    };

    const ai = getGeminiClient();
    const interaction = await runInteractionWithFallback(ai, {
      input: `Analyze this Indian merchant's live operational snapshot and propose 3 high-priority autonomous teammate actions that can be executed with one click.

Merchant Snapshot:
${JSON.stringify(merchantContext, null, 2)}

Message Draft Language: ${language}`,
      system_instruction: `You are an autonomous fintech teammate for Indian SMB merchants on the Paytm ecosystem.
Identify real operational issues directly from the JSON snapshot: overdue udhaar accounts, low-stock fast movers, unusual refund/settlement gaps, or lapsed repeat customers.
Produce exactly 3 distinct, immediately executable tasks. Each task must include a realistic draftMessage (ready to send via WhatsApp or email to the customer/supplier in ${language}), an estimatedImpact string with concrete ₹ figures and units, and a category matching the allowed enum.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: {
              type: 'string',
              description: 'One concise sentence summarizing what the agent scan found.',
            },
            tasks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  category: {
                    type: 'string',
                    enum: ['Collections', 'Inventory', 'Risk & Refunds', 'Retention'],
                  },
                  priority: {
                    type: 'string',
                    enum: ['High', 'Medium'],
                  },
                  recipient: { type: 'string' },
                  channel: {
                    type: 'string',
                    enum: ['WhatsApp', 'Supplier PO', 'UPI Settlement Check'],
                  },
                  rationale: { type: 'string' },
                  estimatedImpact: { type: 'string' },
                  draftMessage: { type: 'string' },
                },
                required: [
                  'title',
                  'category',
                  'priority',
                  'recipient',
                  'channel',
                  'rationale',
                  'estimatedImpact',
                  'draftMessage',
                ],
              },
            },
          },
          required: ['summary', 'tasks'],
        },
      },
    });

    const data = parseJsonSafe(interaction.output_text, 'Agent scan returned an empty response.');
    res.json(data);
  } catch (err) {
    const { status, message } = extractApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 3. Multimodal Bill / Receipt / Khata Scanner
app.post('/api/munim/analyze-receipt', async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType, rawTextNote } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      rawTextNote?: string;
    };

    if (!imageBase64 && (!rawTextNote || !rawTextNote.trim())) {
      res.status(400).json({ error: 'Upload a bill photo or paste bill text to scan.' });
      return;
    }

    const ai = getGeminiClient();
    const contentBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    if (imageBase64 && mimeType) {
      contentBlocks.push({
        type: 'image',
        mime_type: mimeType,
        data: imageBase64,
      });
    }

    contentBlocks.push({
      type: 'text',
      text: rawTextNote
        ? `Extract invoice/receipt details from this note (and attached image if present):\n${rawTextNote}`
        : 'Extract all merchant/supplier invoice details, line items, GST breakdown, and total amount in INR from this receipt photo.',
    });

    const interaction = await runInteractionWithFallback(ai, {
      input: contentBlocks,
      system_instruction: `You are a precision Indian accounting OCR engine for Munim AI. Extract vendor/customer name, total amount in INR, GST tax estimate (CGST+SGST or IGST), date, payment mode, category (Expense, Stock Purchase, or Sale), and individual line items. If a value is not visible, estimate cleanly as 0 or "Not specified" rather than failing.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            counterparty: { type: 'string' },
            entryType: {
              type: 'string',
              enum: ['Stock Purchase', 'Expense', 'Sale'],
            },
            paymentMode: {
              type: 'string',
              enum: ['UPI', 'Bank Transfer', 'Cash', 'Credit'],
            },
            invoiceDate: { type: 'string' },
            subtotalInr: { type: 'number' },
            gstInr: { type: 'number' },
            totalInr: { type: 'number' },
            summary: { type: 'string' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  qty: { type: 'string' },
                  amountInr: { type: 'number' },
                },
                required: ['name', 'qty', 'amountInr'],
              },
            },
          },
          required: [
            'counterparty',
            'entryType',
            'paymentMode',
            'invoiceDate',
            'subtotalInr',
            'gstInr',
            'totalInr',
            'summary',
            'items',
          ],
        },
      },
    });

    const data = parseJsonSafe(interaction.output_text, 'Bill scanner returned an empty response.');
    res.json(data);
  } catch (err) {
    const { status, message } = extractApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 4. AI-Powered Financial Journey: Working Capital & Micro-Insurance Underwriting (Track 2)
app.post('/api/munim/underwrite', async (req: Request, res: Response) => {
  try {
    const { merchantContext, requestedAmountInr, purpose, tenureDays } = req.body as {
      merchantContext: Record<string, unknown>;
      requestedAmountInr: number;
      purpose: string;
      tenureDays: number;
    };

    const ai = getGeminiClient();
    const interaction = await runInteractionWithFallback(ai, {
      input: `Evaluate working capital & micro-insurance readiness for this Indian merchant.

Merchant Snapshot:
${JSON.stringify(merchantContext, null, 2)}

Requested Working Capital: ₹${requestedAmountInr}
Stated Purpose: ${purpose}
Preferred Repayment Tenure: ${tenureDays} days (via daily UPI settlement auto-deduct)`,
      system_instruction: `You are an empathetic, transparent fintech underwriting advisor for Indian SMBs (Track 2: AI-Powered Financial Journeys).
Explain loan eligibility, cashflow comfort, and recommended shop protection (fire/burglary/stock cover) in simple human language free of banking jargon.
Base every assessment on the provided UPI consistency, monthly volume, and pending udhaar figures. Never invent hidden credit bureau scores.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            verdict: {
              type: 'string',
              enum: ['Strong Fit', 'Comfortable with Adjustment', 'Review Cashflow First'],
            },
            headline: { type: 'string' },
            plainLanguageExplanation: { type: 'string' },
            recommendedLimitInr: { type: 'number' },
            suggestedDailyDeductionPercent: { type: 'number' },
            keyStrengths: {
              type: 'array',
              items: { type: 'string' },
            },
            watchouts: {
              type: 'array',
              items: { type: 'string' },
            },
            recommendedInsurance: {
              type: 'object',
              properties: {
                planName: { type: 'string' },
                coverAmountInr: { type: 'number' },
                monthlyPremiumInr: { type: 'number' },
                whyItFits: { type: 'string' },
              },
              required: ['planName', 'coverAmountInr', 'monthlyPremiumInr', 'whyItFits'],
            },
          },
          required: [
            'verdict',
            'headline',
            'plainLanguageExplanation',
            'recommendedLimitInr',
            'suggestedDailyDeductionPercent',
            'keyStrengths',
            'watchouts',
            'recommendedInsurance',
          ],
        },
      },
    });

    const data = parseJsonSafe(interaction.output_text, 'Underwriting assessment returned empty.');
    res.json(data);
  } catch (err) {
    const { status, message } = extractApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 5. Growth Studio Campaign Generator (Track 1)
app.post('/api/munim/campaign', async (req: Request, res: Response) => {
  try {
    const { merchantContext, goal, language, audience } = req.body as {
      merchantContext: Record<string, unknown>;
      goal: string;
      language: string;
      audience: string;
    };

    const ai = getGeminiClient();
    const interaction = await runInteractionWithFallback(ai, {
      input: `Create a high-converting hyperlocal merchant WhatsApp & SMS campaign.

Merchant Snapshot:
${JSON.stringify(merchantContext, null, 2)}

Campaign Goal: ${goal}
Target Audience: ${audience}
Language: ${language}`,
      system_instruction: `You are a practical retail growth advisor for digitally savvy, multi-counter Indian supermarkets and modern retail stores (such as Apna Bazaar, regional fresh marts, and organized electronics chains).
Write crisp, warm, spam-free WhatsApp and SMS copy in ${language} that sounds written by a modern store operator with POS, UPI QR, loyalty offers, and home delivery — never corporate fluff. Include a realistic INR offer grounded in the store's category and inventory, best send time, and projected repeat visits / revenue estimate with explicit units.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            campaignName: { type: 'string' },
            offerHeadline: { type: 'string' },
            whatsappCopy: { type: 'string' },
            smsCopy: { type: 'string' },
            bestSendWindow: { type: 'string' },
            expectedOutcome: { type: 'string' },
            tipForMerchant: { type: 'string' },
          },
          required: [
            'campaignName',
            'offerHeadline',
            'whatsappCopy',
            'smsCopy',
            'bestSendWindow',
            'expectedOutcome',
            'tipForMerchant',
          ],
        },
      },
    });

    const data = parseJsonSafe(interaction.output_text, 'Campaign generator returned empty.');
    res.json(data);
  } catch (err) {
    const { status, message } = extractApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 5b. Shopkeeper Loan Decision Engine with Explainable Reasons (e.g. Seasonal Buyer)
app.post('/api/munim/loan-decision', async (req: Request, res: Response) => {
  try {
    const {
      merchantContext,
      requestedAmountInr,
      tenureDays,
      seasonality,
      purpose,
      existingMonthlyEmiInr = 0,
      vintageMonths = 24,
      peakSeasonLiftPercent = 40,
      notes = '',
    } = req.body as {
      merchantContext: Record<string, unknown>;
      requestedAmountInr: number;
      tenureDays: number;
      seasonality: string;
      purpose: string;
      existingMonthlyEmiInr?: number;
      vintageMonths?: number;
      peakSeasonLiftPercent?: number;
      notes?: string;
    };

    if (!requestedAmountInr || requestedAmountInr <= 0) {
      res.status(400).json({ error: 'Please enter a valid requested loan amount in INR.' });
      return;
    }

    const ai = getGeminiClient();
    const interaction = await runInteractionWithFallback(ai, {
      input: `Decide whether to grant a working capital loan to this Indian shopkeeper and explain every key reason clearly.

Merchant Live Snapshot:
${JSON.stringify(merchantContext, null, 2)}

Applicant Loan Request:
- Requested Amount: ₹${requestedAmountInr}
- Tenure: ${tenureDays} days
- Stated Purpose: ${purpose}
- Demand / Seasonality Pattern: ${seasonality}
- Peak Season Sales Lift: +${peakSeasonLiftPercent}%
- Existing Monthly EMI / Obligations: ₹${existingMonthlyEmiInr}
- Shop Vintage: ${vintageMonths} months
- Extra Owner Notes: ${notes || 'None'}`,
      system_instruction: `You are a transparent, practical SMB credit decision engine for digitally mature Indian retail operators and supermarkets (e.g., multi-lane supermarkets like Apna Bazaar, modern grocery chains, and organized electronics retail — Track 2: AI-Powered Financial Journeys).
Make an honest credit decision: "Approve", "Approve with Conditions", or "Hold / Defer".
Specifically analyze buyer & demand seasonality (for example: a "Seasonal Buyer (Festive / Wedding)" may have softer off-peak months yet strong peak-season cashflow spikes that justify step-up/step-down daily UPI/POS auto-deduct repayment rather than flat EMIs).
Reference concrete INR figures from the snapshot (monthly digital/UPI volume, overdue B2B/society receivables, settlement velocity, existing EMI, store vintage, stockout/refund risks).
Return 4-5 sharp, specific reasons labeled Positive, Caution, or Risk, plus 2-3 actionable conditionsOrNextSteps in plain, practical business English.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            decision: {
              type: 'string',
              enum: ['Approve', 'Approve with Conditions', 'Hold / Defer'],
            },
            confidencePercent: {
              type: 'integer',
              description: 'Decision confidence from 55 to 98 based on available cashflow evidence.',
            },
            buyerProfile: {
              type: 'string',
              description: 'Short label like "Seasonal Festive Buyer", "Steady Daily Kirana", or "High-Ticket B2B Trader".',
            },
            recommendedAmountInr: { type: 'number' },
            suggestedStructure: {
              type: 'string',
              description: 'Concrete repayment structure tailored to seasonality (e.g. step-up daily UPI auto-deduct).',
            },
            headline: { type: 'string' },
            reasons: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  factor: { type: 'string' },
                  impact: {
                    type: 'string',
                    enum: ['Positive', 'Caution', 'Risk'],
                  },
                  explanation: { type: 'string' },
                },
                required: ['factor', 'impact', 'explanation'],
              },
            },
            conditionsOrNextSteps: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: [
            'decision',
            'confidencePercent',
            'buyerProfile',
            'recommendedAmountInr',
            'suggestedStructure',
            'headline',
            'reasons',
            'conditionsOrNextSteps',
          ],
        },
      },
    });

    const data = parseJsonSafe(interaction.output_text, 'Loan decision engine returned empty.');
    res.json(data);
  } catch (err) {
    const { status, message } = extractApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 6. Free Studio Indian Female Narration (msedge-tts: en-IN-NeerjaExpressiveNeural + disk cache)
app.post('/api/munim/tts', async (req: Request, res: Response) => {
  try {
    const { text } = req.body as { text?: string };

    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Narration text is required.' });
      return;
    }

    const trimmedText = text.trim().slice(0, 1800);
    const keyHash = crypto
      .createHash('sha256')
      .update(`${FREE_FEMALE_VOICE}:${trimmedText}`)
      .digest('hex');
    const mp3Path = path.join(TTS_DISK_CACHE_DIR, `${keyHash}.mp3`);

    const memCached = ttsCache.get(keyHash);
    if (memCached) {
      res.json({
        audioBase64: memCached,
        mimeType: 'audio/mpeg',
        voice: FREE_FEMALE_VOICE,
        cached: true,
      });
      return;
    }

    if (fs.existsSync(mp3Path)) {
      const base64 = fs.readFileSync(mp3Path).toString('base64');
      ttsCache.set(keyHash, base64);
      res.json({
        audioBase64: base64,
        mimeType: 'audio/mpeg',
        voice: FREE_FEMALE_VOICE,
        cached: true,
      });
      return;
    }

    const tts = new MsEdgeTTS();
    await tts.setMetadata(FREE_FEMALE_VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(trimmedText);
    const chunks: Buffer[] = [];
    audioStream.on('data', (chunk: Buffer) => chunks.push(chunk));
    await new Promise<void>((resolve, reject) => {
      audioStream.on('end', () => resolve());
      audioStream.on('error', reject);
    });
    tts.close();

    const buffer = Buffer.concat(chunks);
    if (buffer.length === 0) {
      throw new Error('Free TTS returned empty audio.');
    }

    if (!fs.existsSync(TTS_DISK_CACHE_DIR)) {
      fs.mkdirSync(TTS_DISK_CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(mp3Path, buffer);
    const base64 = buffer.toString('base64');
    ttsCache.set(keyHash, base64);

    res.json({
      audioBase64: base64,
      mimeType: 'audio/mpeg',
      voice: FREE_FEMALE_VOICE,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to generate free voiceover.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Munim AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
