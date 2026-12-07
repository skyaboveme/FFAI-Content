import type { Env, PricingConfig, QuoteBreakdown, SignupIntake } from './types';

const FALLBACK_PRICING: PricingConfig = {
  minAmount: 7000,
  businessSurcharge: 500,
  installmentFee: 0,
  afsTiers: [
    { from: 7000, to: 10000, flatfee: 1295, bonus: 15 },
    { from: 10001, to: 15000, flatfee: 1495, bonus: 15 },
    { from: 15001, to: 20000, flatfee: 1695, bonus: 15 },
    { from: 20001, to: 25000, flatfee: 1895, bonus: 15 },
    { from: 25001, to: 30000, flatfee: 2495, bonus: 9 },
    { from: 30000, to: 100001, flatfee: 2995, bonus: 9 },
  ],
  courtFees: [
    { from: 0, to: 10000, fee: 0 },
    { from: 10001, to: 35000, fee: 0 },
    { from: 35001, to: 100001, fee: 0 },
  ],
  creditors: [],
};

interface PricingConfigRow {
  min_amount: number;
  business_surcharge: number;
  installment_fee: number;
  afs_tiers_json: string;
  court_fees_json: string;
  creditors_json: string;
}

export async function loadPricingConfig(env: Env): Promise<PricingConfig> {
  try {
    const row = await env.DB.prepare(
      'SELECT min_amount, business_surcharge, installment_fee, afs_tiers_json, court_fees_json, creditors_json FROM pricing_config WHERE id = 1'
    ).first<PricingConfigRow>();
    if (!row) return FALLBACK_PRICING;
    return {
      minAmount: Number(row.min_amount) || 7000,
      businessSurcharge: Number(row.business_surcharge) || 500,
      installmentFee: Number(row.installment_fee) || 0,
      afsTiers: JSON.parse(row.afs_tiers_json),
      courtFees: JSON.parse(row.court_fees_json),
      creditors: JSON.parse(row.creditors_json),
    };
  } catch (err) {
    console.error(JSON.stringify({ event: 'pricing_config_load_error', error: String(err) }));
    return FALLBACK_PRICING;
  }
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(raw: string): boolean {
  return /^\d{10}$/.test(normalizePhone(raw));
}

export function matchApprovedCreditor(input: string, creditors: string[]): string | null {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return null;
  const exact = creditors.find((c) => c.trim().toLowerCase() === normalized);
  return exact ?? null;
}

export function generateQuoteNumber(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  // 9-digit quote number: 100000000 .. 999999999
  const num = 100_000_000 + (bytes[0] % 900_000_000);
  return String(num);
}

export function generateAccessToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function timingSafeEqualStr(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

export function computeExpiryDateIso(days = 7): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

export function formatDateMMDDYYYY(iso: string): string {
  const d = new Date(iso);
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

export function buildLawPayUrl(baseUrl: string, totalAmount: number, quoteNumber: string): string {
  const url = new URL(baseUrl);
  url.searchParams.set('amount', String(Math.round(totalAmount * 100) / 100));
  url.searchParams.set('reference', quoteNumber);
  return url.toString();
}

export function calculateQuote(
  intake: Required<SignupIntake>,
  config: PricingConfig,
  lawpayBaseUrl: string,
  quoteNumber: string
): QuoteBreakdown {
  const quoteExpiresAt = computeExpiryDateIso(7);
  const amount = Number(intake.debtAmount);
  const state = intake.lawsuitState.trim().toLowerCase();
  const action = intake.debtCollectorAction.trim().toLowerCase();
  const approvedCreditor = matchApprovedCreditor(intake.creditor, config.creditors);

  // Rule 1: California only
  if (state !== 'california' && state !== 'ca') {
    return {
      qualified: false,
      disqualificationReason: 'outside_california',
      status: 'manual_review',
      flatFee: 0,
      businessSurcharge: 0,
      installmentFee: 0,
      courtFee: 0,
      totalFee: 0,
      savingsBonusPct: 0,
      quoteExpiresAt,
      lawpayUrl: null,
    };
  }

  // Rule 2: Minimum debt threshold ($7,000)
  if (!Number.isFinite(amount) || amount < config.minAmount) {
    return {
      qualified: false,
      disqualificationReason: 'under_minimum',
      status: 'under_minimum',
      flatFee: 0,
      businessSurcharge: 0,
      installmentFee: 0,
      courtFee: 0,
      totalFee: 0,
      savingsBonusPct: 0,
      quoteExpiresAt,
      lawpayUrl: null,
    };
  }

  // Rule 3: Instant quote requires Summons + approved creditor (matches existing handleRules)
  const isSummons = action === 'sent me a new lawsuit (summons)';
  if (!isSummons) {
    const isPreLawsuit = action.includes('collection phone calls') || action.includes('letters');
    return {
      qualified: false,
      disqualificationReason: isPreLawsuit ? 'pre_lawsuit_collections' : 'post_judgment_or_enforcement',
      status: 'manual_review',
      flatFee: 0,
      businessSurcharge: 0,
      installmentFee: 0,
      courtFee: 0,
      totalFee: 0,
      savingsBonusPct: 0,
      quoteExpiresAt,
      lawpayUrl: null,
    };
  }

  if (!approvedCreditor) {
    const isUnknown = /^(don'?t know|unknown|not sure|no s[eé])/i.test(intake.creditor.trim());
    return {
      qualified: false,
      disqualificationReason: isUnknown ? 'creditor_unknown' : 'creditor_manual_review',
      status: 'manual_review',
      flatFee: 0,
      businessSurcharge: 0,
      installmentFee: 0,
      courtFee: 0,
      totalFee: 0,
      savingsBonusPct: 0,
      quoteExpiresAt,
      lawpayUrl: null,
    };
  }

  // Match AFS tier (falls back to highest tier above max, exact match to tffssbackend)
  const tier =
    config.afsTiers.find((t) => amount >= t.from && amount <= t.to) ??
    config.afsTiers[config.afsTiers.length - 1];

  const courtTier =
    config.courtFees.find((t) => amount >= t.from && amount <= t.to) ??
    config.courtFees[config.courtFees.length - 1];

  const isBusiness = intake.debtType.trim().toLowerCase() !== 'personal';
  const businessSurcharge = isBusiness ? config.businessSurcharge : 0;
  const baseFlatFee = (tier?.flatfee ?? 2995) + businessSurcharge;
  const installmentFee = config.installmentFee ?? 0;
  const courtFee = courtTier?.fee ?? 0;
  const totalFee = baseFlatFee + installmentFee + courtFee;

  return {
    qualified: true,
    disqualificationReason: null,
    status: 'qualified',
    flatFee: baseFlatFee,
    businessSurcharge,
    installmentFee,
    courtFee,
    totalFee,
    savingsBonusPct: tier?.bonus ?? 9,
    quoteExpiresAt,
    lawpayUrl: buildLawPayUrl(lawpayBaseUrl, totalFee, quoteNumber),
  };
}

export function validateCompleteIntake(raw: SignupIntake): {
  ok: true;
  data: Required<SignupIntake>;
} | {
  ok: false;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  const debtCollectorAction = (raw.debtCollectorAction ?? '').trim();
  const firstName = (raw.firstName ?? '').trim();
  const lastName = (raw.lastName ?? '').trim();
  const phone = normalizePhone(raw.phone ?? '');
  const email = (raw.email ?? '').trim();
  const userGoal = (raw.userGoal ?? '').trim();
  const lawsuitState = (raw.lawsuitState ?? '').trim();
  const creditor = (raw.creditor ?? '').trim();
  const creditorType = (raw.creditorType ?? '').trim();
  const debtAmount = Number(raw.debtAmount);
  const debtType = (raw.debtType ?? '').trim();
  const additionalInfo = (raw.additionalInfo ?? '').trim();

  if (!debtCollectorAction) errors.debtCollectorAction = 'Please select what the debt collector is doing.';
  if (!firstName) errors.firstName = 'First name is required.';
  if (!lastName) errors.lastName = 'Last name is required.';
  if (!isValidPhone(phone)) errors.phone = 'Please enter a valid 10-digit U.S. phone number.';
  if (!isValidEmail(email)) errors.email = 'Please enter a valid email address.';
  if (!userGoal) errors.userGoal = 'Please select your goal.';
  if (!lawsuitState) errors.lawsuitState = 'Please select the state where the lawsuit was filed.';
  if (!creditor) errors.creditor = 'Please enter or select the creditor / plaintiff.';
  if (!creditorType) errors.creditorType = 'Please select the creditor type.';
  if (!Number.isFinite(debtAmount) || debtAmount <= 1) errors.debtAmount = 'Please enter a valid debt amount.';
  if (!debtType) errors.debtType = 'Please select Personal or Business debt.';
  if (additionalInfo.length < 10) errors.additionalInfo = 'Please share a brief summary (at least 10 characters).';

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      debtCollectorAction,
      firstName,
      lastName,
      phone,
      email,
      userGoal,
      lawsuitState,
      creditor,
      creditorType,
      debtAmount,
      debtType,
      additionalInfo,
    },
  };
}
