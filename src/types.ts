export type ViewId = 'overview' | 'owner' | 'ledger' | 'teammates' | 'capital' | 'growth' | 'pitch';

export type LanguageOption = 'English' | 'Hinglish' | 'Hindi' | 'Marathi';

export interface DailySeriesPoint {
  day: string;
  upi: number;
  soundbox: number;
  cardCash: number;
  orders: number;
}

export interface TransactionEntry {
  id: string;
  timestamp: string;
  customerOrVendor: string;
  type: 'Sale' | 'Stock Purchase' | 'Expense' | 'Refund';
  mode: 'UPI QR' | 'Soundbox' | 'Card/POS' | 'Cash' | 'Bank Transfer';
  amountInr: number;
  gstInr: number;
  status: 'Settled' | 'Pending' | 'Flagged';
  note?: string;
}

export interface UdhaarAccount {
  id: string;
  customerName: string;
  phone: string;
  amountDueInr: number;
  overdueDays: number;
  lastOrderNote: string;
  reminderSent: boolean;
}

export interface InventoryAlert {
  sku: string;
  name: string;
  stockQty: number;
  reorderAt: number;
  unitCostInr: number;
  dailySellRate: number;
  supplier: string;
}

export interface AgentTask {
  id: string;
  title: string;
  category: 'Collections' | 'Inventory' | 'Risk & Refunds' | 'Retention';
  priority: 'High' | 'Medium';
  recipient: string;
  channel: 'WhatsApp' | 'Supplier PO' | 'UPI Settlement Check';
  rationale: string;
  estimatedImpact: string;
  draftMessage: string;
  status: 'Pending Review' | 'Executed' | 'Dismissed';
  executedAt?: string;
}

export interface CapitalApplication {
  id: string;
  amountInr: number;
  tenureDays: number;
  purpose: string;
  dailyDeductionPercent: number;
  insuranceIncluded: boolean;
  submittedAt: string;
  status: 'Submitted for Instant Review';
}

export interface LaunchedCampaign {
  id: string;
  campaignName: string;
  offerHeadline: string;
  whatsappCopy: string;
  smsCopy: string;
  audience: string;
  language: string;
  expectedOutcome: string;
  launchedAt: string;
}

export interface MerchantProfile {
  id: string;
  shopName: string;
  ownerName: string;
  city: string;
  locality: string;
  category: string;
  avatarUrl: string;
  upiHandle: string;
  gstin: string;
  monthlyUpiVolumeInr: number;
  todayCollectionInr: number;
  yesterdayCollectionInr: number;
  todayOrders: number;
  repeatCustomerPercent: number;
  avgSettlementHours: number;
  nextSettlementInr: number;
  gstPayableEstimateInr: number;
  maxEligibleLoanInr: number;
  activeRefundAlerts: number;
  weeklySeries: DailySeriesPoint[];
  transactions: TransactionEntry[];
  udhaarAccounts: UdhaarAccount[];
  inventoryAlerts: InventoryAlert[];
  agentTasks: AgentTask[];
  capitalApplications: CapitalApplication[];
  launchedCampaigns: LaunchedCampaign[];
  loanDecisions?: LoanDecisionRecord[];
  ownerGoals?: OwnerGoals;
}

export interface CopilotSuggestedAction {
  label: string;
  targetView: ViewId;
  actionNote: string;
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  keyInsight?: string;
  suggestedActions?: CopilotSuggestedAction[];
  modelUsed?: string;
  fallbackUsed?: boolean;
  timestamp: string;
}

export interface ScannedReceiptResult {
  counterparty: string;
  entryType: 'Stock Purchase' | 'Expense' | 'Sale';
  paymentMode: 'UPI' | 'Bank Transfer' | 'Cash' | 'Credit';
  invoiceDate: string;
  subtotalInr: number;
  gstInr: number;
  totalInr: number;
  summary: string;
  items: Array<{ name: string; qty: string; amountInr: number }>;
}

export interface UnderwritingResult {
  verdict: 'Strong Fit' | 'Comfortable with Adjustment' | 'Review Cashflow First';
  headline: string;
  plainLanguageExplanation: string;
  recommendedLimitInr: number;
  suggestedDailyDeductionPercent: number;
  keyStrengths: string[];
  watchouts: string[];
  recommendedInsurance: {
    planName: string;
    coverAmountInr: number;
    monthlyPremiumInr: number;
    whyItFits: string;
  };
}

export interface CampaignDraftResult {
  campaignName: string;
  offerHeadline: string;
  whatsappCopy: string;
  smsCopy: string;
  bestSendWindow: string;
  expectedOutcome: string;
  tipForMerchant: string;
}

export type SeasonalityType =
  | 'Steady Year-Round'
  | 'Seasonal Buyer (Festive / Wedding)'
  | 'Monsoon / Weather Sensitive'
  | 'School / Exam Cycle';

export interface LoanDecisionReason {
  factor: string;
  impact: 'Positive' | 'Caution' | 'Risk';
  explanation: string;
}

export interface LoanDecisionResult {
  decision: 'Approve' | 'Approve with Conditions' | 'Hold / Defer';
  confidencePercent: number;
  buyerProfile: string;
  recommendedAmountInr: number;
  suggestedStructure: string;
  headline: string;
  reasons: LoanDecisionReason[];
  conditionsOrNextSteps: string[];
}

export interface LoanDecisionRecord extends LoanDecisionResult {
  id: string;
  requestedAmountInr: number;
  seasonality: SeasonalityType;
  purpose: string;
  decidedAt: string;
}

export interface OwnerGoals {
  monthlyRevenueTargetInr: number;
  dailyCollectionTargetInr: number;
  estimatedMarginPercent: number;
  monthlyFixedExpenseInr: number;
}
