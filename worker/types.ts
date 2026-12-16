// Self-contained Cloudflare Workers runtime & application types.

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>;
  run(): Promise<{ success: boolean; meta?: Record<string, unknown> }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch?(statements: D1PreparedStatement[]): Promise<unknown[]>;
}

export interface VectorizeMatch {
  id: string;
  score: number;
  metadata?: Record<string, unknown>;
}

export interface VectorizeIndex {
  query(
    vector: number[],
    options?: { topK?: number; returnValues?: boolean; returnMetadata?: boolean | 'all' | 'indexed' | 'none' }
  ): Promise<{ matches: VectorizeMatch[]; count?: number }>;
  upsert(
    vectors: Array<{ id: string; values: number[]; metadata?: Record<string, string | number | boolean> }>
  ): Promise<unknown>;
  deleteByIds?(ids: string[]): Promise<unknown>;
}

export interface WorkersAI {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface AssetsFetcher {
  fetch(input: Request | URL | string, init?: RequestInit): Promise<Response>;
}

export interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export interface ScheduledEvent {
  scheduledTime: number;
  cron: string;
}

export interface Env {
  ASSETS: AssetsFetcher;
  AI: WorkersAI;
  DB: D1Database;
  VECTORIZE?: VectorizeIndex;
  PUBLIC_BASE_URL: string;
  FIRM_NOTIFY_EMAIL?: string;
  LAWPAY_OPERATING_URL: string;
  MYCASE_AUTH_URL: string;
  MYCASE_TOKEN_URL: string;
  MYCASE_API_BASE: string;
  // Optional Cloudflare Secrets (set via `wrangler secret put`)
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  MYCASE_CLIENT_ID?: string;
  MYCASE_CLIENT_SECRET?: string;
  MYCASE_REDIRECT_URI?: string;
  ADMIN_TOKEN?: string;
  LAWPAY_WEBHOOK_SECRET?: string;
  NOTIFY_WEBHOOK_URL?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  // Sinch Conversation API (Primary SMS + Inbound Webhook)
  SINCH_PROJECT_ID?: string;
  SINCH_KEY_ID?: string;
  SINCH_KEY_SECRET?: string;
  SINCH_APP_ID?: string;
  SINCH_REGION?: string; // 'us' | 'eu' | 'br' (default 'us')
  SINCH_SMS_SENDER_ID?: string; // 10DLC / toll-free / short code E.164 sender
  SINCH_WEBHOOK_SECRET?: string; // HMAC-SHA256 webhook verification secret
  PLIVO_AUTH_ID?: string;
  PLIVO_AUTH_TOKEN?: string;
  PLIVO_FROM_NUMBER?: string;
  TWILIO_ACCOUNT_SID?: string;
  TWILIO_AUTH_TOKEN?: string;
  TWILIO_FROM_NUMBER?: string;
}

export type Locale = 'en' | 'es';

export type DebtCollectorAction =
  | 'Sent me a new lawsuit (Summons)'
  | 'Receiving collection phone calls or letters'
  | 'Put a lien on my property (Abstract of Judgment)'
  | 'Garnishing my paycheck (Wage Garnishment)'
  | 'Taking money from my bank account (Bank Levy)'
  | 'Vacate a default judgment (Motion to Vacate)'
  | 'Business debt negotiation (Pre-Litigation)';

export type UserGoal =
  | 'I need help to Negotiate my debt & settle'
  | 'I need help to fight this case'
  | "I'm not sure yet";

export type CreditorType =
  | 'Individual (not landlord)'
  | 'Landlord'
  | 'Credit Card Company / Debt Buyer / Payday Loan / "Signature" Loan'
  | 'Others';

export type DebtType = 'PERSONAL' | 'Business (LLC, Corp, Trust)';

export type ServiceCode =
  | 'AFS'
  | 'BIZ_AFS'
  | 'CSD_199'
  | 'CSD_COE_299'
  | 'ANJS'
  | 'ANDS'
  | 'M2V_REVIEW'
  | 'CSD_BOUNDARY_30'
  | 'DECLINED_CSD_LATE'
  | 'DECLINED_PRELIT_PERSONAL'
  | 'OUTSIDE_CA'
  | 'STAFF_REVIEW';

export type ServedDaysBucket = 'under_30' | 'exact_30' | 'over_30' | 'none' | 'unknown';
export type PriorNoticeStatus = 'yes' | 'no' | 'unknown';

export interface AfsTier {
  from: number;
  to: number;
  flatfee: number;
  bonus: number;
}

export interface CourtFeeTier {
  from: number;
  to: number;
  fee: number;
}

export interface PricingConfig {
  minAmount: number;
  businessSurcharge: number;
  installmentFee: number;
  afsTiers: AfsTier[];
  courtFees: CourtFeeTier[];
  creditors: string[];
}

export interface SignupIntake {
  debtCollectorAction?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  userGoal?: string;
  lawsuitState?: string;
  creditor?: string;
  creditorType?: string;
  debtAmount?: number;
  debtType?: string;
  paymentPreference?: string;
  additionalInfo?: string;
  servedDaysBucket?: ServedDaysBucket;
  priorNotice?: PriorNoticeStatus;
  garnishmentSource?: 'consumer' | 'tax_or_support' | 'unknown';
  wantsFullJudgmentSettlement?: boolean;
  californiaConfirmed?: boolean;
  permissionConfirmed?: boolean;
  firmIntroShown?: boolean;
  solutionExplained?: boolean;
  painPoint?: string;
  feeExplained?: boolean;
  docUploadPrompted?: boolean;
  docUploaded?: boolean;
  unknownPlaintiff?: boolean;
  servedDateRaw?: string;
  servedDateUnsurePrompted?: boolean;
}

export interface QuoteBreakdown {
  qualified: boolean;
  disqualificationReason: string | null;
  status: 'qualified' | 'manual_review' | 'under_minimum' | 'attorney_review' | 'declined';
  serviceCode: ServiceCode;
  serviceLabel: string;
  serviceLabelEs: string;
  isSelfRepresented: boolean;
  reviewFlag: string | null;
  urgencyFlag: string | null;
  paymentPlanNote: string | null;
  savingsBonusApplies: boolean;
  savingsBonusNeedsConfirm: boolean;
  declineMessage?: string | null;
  declineMessageEs?: string | null;
  flatFee: number;
  businessSurcharge: number;
  installmentFee: number;
  courtFee: number;
  totalFee: number;
  savingsBonusPct: number;
  quoteExpiresAt: string;
  lawpayUrl: string | null;
}

export interface LeadRecord {
  id: string;
  quote_number: string;
  access_token: string;
  locale: Locale;
  status: string;
  disqualification_reason: string | null;
  service_code?: string | null;
  review_flag?: string | null;
  served_days_bucket?: string | null;
  prior_notice?: string | null;
  debt_collector_action: string;
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  user_goal: string;
  lawsuit_state: string;
  creditor: string;
  creditor_type: string;
  debt_amount: number;
  debt_type: string;
  additional_info: string;
  flat_fee: number;
  business_surcharge: number;
  installment_fee: number;
  court_fee: number;
  total_fee: number;
  savings_bonus_pct: number;
  quote_expires_at: string;
  accepted_name: string | null;
  accepted_at: string | null;
  accepted_ip: string | null;
  accepted_user_agent: string | null;
  lawpay_url: string | null;
  mycase_lead_id: string | null;
  mycase_sync_status: string;
  mycase_sync_error: string | null;
  source_page: string | null;
  last_step?: string;
  email_sent_at?: string | null;
  sms_sent_at?: string | null;
  firm_notified_at?: string | null;
  followup_24h_sent_at?: string | null;
  lawpay_paid_at?: string | null;
  lawpay_transaction_id?: string | null;
  contacted_at?: string | null;
  admin_notes?: string | null;
  created_at: string;
  updated_at: string;
}
