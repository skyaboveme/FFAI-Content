import { COLLECTORS, type CollectorProfile } from '../src/data/collectors';
import {
  AFS_TIERS_2026,
  ANJS_ANDS_TIERS_2026,
  computeExpiryDateIso,
  generateAccessToken,
  generateQuoteNumber,
  isValidEmail,
  isValidPhone,
  normalizePhone,
} from './pricing';
import { syncLeadToMyCase } from './mycase';
import { sendQuoteNotifications } from './notifications';
import type { Env, ExecutionContext, LeadRecord } from './types';

const SITE_URL = 'https://fullmanfirm.ai';
const PHONE_E164 = '+1-877-227-2872';
const ADVERTISING_DISCLAIMER =
  'Attorney Advertising (California Rules of Professional Conduct 7.1–7.5). Informational only; every case is different, no outcome is guaranteed, and all deadlines or program eligibility must be verified by a licensed California attorney.';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version',
};

function publicJson(data: unknown, status = 200, cacheControl = 'no-store'): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
      ...CORS_HEADERS,
    },
  });
}

// ---------------------------------------------------------------------------
// 1. California Court Deadline Engine (CCP § 412.20, § 415.20, § 415.30, § 12a)
// ---------------------------------------------------------------------------

function isoFromUtcDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function nthWeekdayOfMonthUtc(year: number, monthIndex: number, weekday: number, nth: number): Date {
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const offset = (weekday - first.getUTCDay() + 7) % 7;
  return new Date(Date.UTC(year, monthIndex, 1 + offset + (nth - 1) * 7));
}

function lastWeekdayOfMonthUtc(year: number, monthIndex: number, weekday: number): Date {
  const last = new Date(Date.UTC(year, monthIndex + 1, 0));
  const offset = (last.getUTCDay() - weekday + 7) % 7;
  return new Date(Date.UTC(year, monthIndex, last.getUTCDate() - offset));
}

function observedFixedHolidayUtc(year: number, monthIndex: number, day: number): Date {
  const d = new Date(Date.UTC(year, monthIndex, day));
  const dow = d.getUTCDay();
  if (dow === 6) return new Date(Date.UTC(year, monthIndex, day - 1));
  if (dow === 0) return new Date(Date.UTC(year, monthIndex, day + 1));
  return d;
}

function getCaliforniaJudicialHolidays(year: number): Set<string> {
  const holidays = new Set<string>();
  const add = (d: Date) => holidays.add(isoFromUtcDate(d));

  // Fixed holidays (observed Fri/Mon per Cal. Gov. Code § 6701 / CCP § 135)
  add(observedFixedHolidayUtc(year, 0, 1));   // New Year's Day
  add(observedFixedHolidayUtc(year, 1, 12));  // Lincoln's Birthday
  add(observedFixedHolidayUtc(year, 2, 31));  // Cesar Chavez Day
  add(observedFixedHolidayUtc(year, 5, 19));  // Juneteenth
  add(observedFixedHolidayUtc(year, 6, 4));   // Independence Day
  add(observedFixedHolidayUtc(year, 10, 11)); // Veterans Day
  add(observedFixedHolidayUtc(year, 11, 25)); // Christmas Day

  // Floating judicial holidays
  add(nthWeekdayOfMonthUtc(year, 0, 1, 3));  // MLK Jr. Day (3rd Mon Jan)
  add(nthWeekdayOfMonthUtc(year, 1, 1, 3));  // Presidents' Day (3rd Mon Feb)
  add(lastWeekdayOfMonthUtc(year, 4, 1));    // Memorial Day (last Mon May)
  add(nthWeekdayOfMonthUtc(year, 8, 1, 1));  // Labor Day (1st Mon Sep)
  add(nthWeekdayOfMonthUtc(year, 8, 5, 4));  // Native American Day (4th Fri Sep)
  const thanksgiving = nthWeekdayOfMonthUtc(year, 10, 4, 4); // 4th Thu Nov
  add(thanksgiving);
  add(new Date(Date.UTC(year, 10, thanksgiving.getUTCDate() + 1))); // Day After Thanksgiving

  return holidays;
}

function getTodayCaliforniaIso(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export type ServiceMethod = 'personal' | 'substituted' | 'notice_ack';

export interface DeadlineCalculationResult {
  served_date: string;
  service_method: ServiceMethod;
  statutory_days: number;
  deadline_date: string;
  deadline_iso: string;
  days_remaining: number;
  status: 'ACTIVE' | 'URGENT' | 'PAST_DUE';
  applicable_statute: string;
  recommended_form: string;
  rolled_for_weekend_or_holiday: boolean;
  contact_phone: string;
  self_signup_url: string;
  disclaimer: string;
}

export function calculateCaliforniaDeadline(
  servedDateRaw: string,
  methodRaw?: string | null
): { ok: true; data: DeadlineCalculationResult } | { ok: false; error: string } {
  const cleanDate = String(servedDateRaw || '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleanDate);
  if (!match) {
    return {
      ok: false,
      error: 'Invalid or missing served_date. Use YYYY-MM-DD format (example: 2026-10-01).',
    };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const baseDate = new Date(Date.UTC(year, month - 1, day));
  if (
    baseDate.getUTCFullYear() !== year ||
    baseDate.getUTCMonth() !== month - 1 ||
    baseDate.getUTCDate() !== day
  ) {
    return { ok: false, error: `Calendar date ${cleanDate} is not valid.` };
  }

  const rawMethod = String(methodRaw || 'personal').trim().toLowerCase();
  const serviceMethod: ServiceMethod =
    rawMethod === 'substituted' || rawMethod === 'notice_ack' ? rawMethod : 'personal';

  let statutoryDays = 30;
  let statute = 'Cal. Civ. Proc. Code § 412.20';
  if (serviceMethod === 'substituted') {
    statutoryDays = 40;
    statute = 'Cal. Civ. Proc. Code § 415.20(a) (10 days after mailing + 30 calendar days)';
  } else if (serviceMethod === 'notice_ack') {
    statutoryDays = 20;
    statute = 'Cal. Civ. Proc. Code § 415.30(a) (20 days from signing Notice and Acknowledgment)';
  }

  const deadline = new Date(baseDate.getTime());
  deadline.setUTCDate(deadline.getUTCDate() + statutoryDays);

  let rolled = false;
  const holidayCache = new Map<number, Set<string>>();
  const isHoliday = (d: Date) => {
    const y = d.getUTCFullYear();
    if (!holidayCache.has(y)) holidayCache.set(y, getCaliforniaJudicialHolidays(y));
    return holidayCache.get(y)!.has(isoFromUtcDate(d));
  };

  while (deadline.getUTCDay() === 0 || deadline.getUTCDay() === 6 || isHoliday(deadline)) {
    deadline.setUTCDate(deadline.getUTCDate() + 1);
    rolled = true;
  }

  const todayIso = getTodayCaliforniaIso();
  const [ty, tm, td] = todayIso.split('-').map(Number);
  const todayUtc = new Date(Date.UTC(ty, tm - 1, td));
  const daysRemaining = Math.round((deadline.getTime() - todayUtc.getTime()) / (1000 * 60 * 60 * 24));

  const status: 'ACTIVE' | 'URGENT' | 'PAST_DUE' =
    daysRemaining < 0 ? 'PAST_DUE' : daysRemaining <= 7 ? 'URGENT' : 'ACTIVE';

  const deadlineIso = isoFromUtcDate(deadline);
  const deadlineFormatted = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(deadline);

  return {
    ok: true,
    data: {
      served_date: cleanDate,
      service_method: serviceMethod,
      statutory_days: statutoryDays,
      deadline_date: deadlineFormatted,
      deadline_iso: deadlineIso,
      days_remaining: daysRemaining,
      status,
      applicable_statute: rolled ? `${statute}; extended to next court business day under CCP § 12a` : statute,
      recommended_form: 'Judicial Council Form PLD-C-010 (Answer - Contract)',
      rolled_for_weekend_or_holiday: rolled,
      contact_phone: PHONE_E164,
      self_signup_url: `${SITE_URL}/signup`,
      disclaimer: ADVERTISING_DISCLAIMER,
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Collector Directory Public API
// ---------------------------------------------------------------------------

function serializeCollector(c: CollectorProfile) {
  return {
    name: c.name,
    slug: c.slug,
    type: c.type,
    ...(c.parentCompany ? { parent_company: c.parentCompany } : {}),
    headquarters: c.headquarters,
    description: c.description,
    typical_creditors: c.typicalOriginalCreditors,
    california_courts: c.californiaCourts,
    tactics: c.tactics,
    defenses: c.defenses,
    california_statute_violations: c.californiaStatuteViolations,
    dossier_url: `${SITE_URL}/collectors/${c.slug}`,
    markdown_url: `${SITE_URL}/collectors/${c.slug}.md`,
    ...(c.sampleResult
      ? {
          sample_result: {
            original_debt: c.sampleResult.originalDebt,
            resolved_amount: c.sampleResult.resolvedAmount,
            outcome: c.sampleResult.outcome,
          },
        }
      : {}),
  };
}

export function queryCollectorsPublic(opts: { type?: string | null; q?: string | null; slug?: string | null }) {
  const typeFilter = String(opts.type || '').trim().toLowerCase();
  const qFilter = String(opts.q || '').trim().toLowerCase();
  const slugFilter = String(opts.slug || '').trim().toLowerCase();

  let list = COLLECTORS;
  if (slugFilter) {
    list = list.filter(
      (c) => c.slug.toLowerCase() === slugFilter || c.name.toLowerCase() === slugFilter
    );
  }
  if (typeFilter) {
    list = list.filter((c) => c.type.toLowerCase() === typeFilter);
  }
  if (qFilter) {
    list = list.filter((c) => {
      const hay = [
        c.name,
        c.slug,
        c.parentCompany || '',
        c.description,
        ...c.typicalOriginalCreditors,
        ...c.californiaCourts,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(qFilter);
    });
  }

  return list.map(serializeCollector);
}

// ---------------------------------------------------------------------------
// 3. Compliant Fee Schedule Lookup (for MCP get_fee_schedule)
// ---------------------------------------------------------------------------

export function getFeeSchedulePublic(params: {
  case_type?: string;
  debt_amount?: number;
  is_business?: boolean;
}) {
  const rawType = String(params.case_type || 'lawsuit_defense').trim().toLowerCase();
  const amount = typeof params.debt_amount === 'number' && Number.isFinite(params.debt_amount) ? params.debt_amount : null;
  const isBusiness = Boolean(params.is_business) || /business|commercial|llc|corp|mca/.test(rawType);

  // Motion to Vacate — NEVER quote a fee before attorney review
  if (/vacate|m2v|default|no.?notice|sewer/.test(rawType)) {
    return {
      service_code: 'M2V / M2VR',
      service_name: 'Motion to Vacate Default Judgment or Renewal',
      fee_policy:
        'Mandatory attorney screening is required before any fee is confirmed. A licensed California attorney reviews your court docket, proof of service, and discovery timeline first to confirm whether a viable legal basis exists.',
      payment_plans: 'If approved after attorney review, payment plans of up to 5 payments (14 days apart) are available as general policy.',
      savings_bonus: null,
      important_notes: [
        'Filing a Motion to Vacate does not automatically stop an active wage garnishment or bank levy.',
        'Vacating a judgment does not automatically erase the underlying debt.',
      ],
      contact_phone: PHONE_E164,
      self_signup_url: `${SITE_URL}/signup`,
      disclaimer: ADVERTISING_DISCLAIMER,
    };
  }

  // Wage Garnishment / Bank Levy / Property Lien / Existing Judgment
  if (/judgment|garnish|levy|lien|anjs|coe|post.?judgment/.test(rawType)) {
    const isGarnishment = /garnish|coe|paycheck/.test(rawType);
    if (isGarnishment && amount !== null && amount > 0 && amount < 7000 && !isBusiness) {
      return {
        service_code: 'CSD_COE',
        service_name: 'Collection Self-Defense — Claim of Exemption (Consumer Wage Garnishment under $7,000)',
        flat_fee: 299,
        savings_bonus: null,
        payment_options: 'One-time $299 flat fee (LawPay Pay Later available).',
        scope_notes: [
          'Self-represented document preparation program for consumer debt judgments strictly below $7,000.',
          'Attorney hearing appearance is not included.',
          'Does not cover tax (IRS/FTB), child support, or spousal support garnishments.',
          'Submitting a Claim of Exemption does not immediately halt payroll deductions.',
        ],
        contact_phone: PHONE_E164,
        self_signup_url: `${SITE_URL}/signup`,
        disclaimer: ADVERTISING_DISCLAIMER,
      };
    }

    const tiers = ANJS_ANDS_TIERS_2026.map((t) => ({
      balance_from: t.from,
      balance_to: Number.isFinite(t.to) ? t.to : null,
      flat_fee: t.flatfee,
    }));
    const matchedTier =
      amount !== null && amount >= 7000
        ? ANJS_ANDS_TIERS_2026.find((t) => amount >= t.from && amount <= t.to) ?? ANJS_ANDS_TIERS_2026[ANJS_ANDS_TIERS_2026.length - 1]
        : null;

    return {
      service_code: 'ANJS',
      service_name: 'Attorney Negotiated Judgment Settlement (Judgment Defense, Wage Garnishment, Bank Levy, Property Lien)',
      minimum_balance_for_full_representation: 7000,
      ...(matchedTier ? { estimated_flat_fee_for_balance: matchedTier.flatfee } : {}),
      flat_fee_tiers: tiers,
      savings_bonus: {
        below_25000: '15% of the amount saved below the claimed balance',
        above_25000: '9% of the amount saved below the claimed balance',
        at_25000: 'Confirmed by intake staff',
        explanation:
          'Aligned incentive: the Savings Bonus applies only to the actual savings achieved below the claimed balance — never hourly billing.',
      },
      payment_options: 'Up to 2 payments (14 days apart) or LawPay Pay Later.',
      sub_7000_note:
        'For consumer debt wage garnishments strictly under $7,000, our $299 flat-fee Collection Self-Defense Claim of Exemption (COE) self-represented program may apply.',
      important_notes: [
        'Hiring an attorney does not automatically stop an active wage garnishment or bank levy.',
        'If you never knew about the lawsuit before judgment was entered, an attorney screens your case for Motion to Vacate options first.',
      ],
      contact_phone: PHONE_E164,
      self_signup_url: `${SITE_URL}/signup`,
      disclaimer: ADVERTISING_DISCLAIMER,
    };
  }

  // Pre-Litigation Business Debt Settlement (ANDS)
  if (/pre.?lit|ands|negotiate/.test(rawType) && isBusiness) {
    const tiers = ANJS_ANDS_TIERS_2026.map((t) => ({
      balance_from: t.from,
      balance_to: Number.isFinite(t.to) ? t.to : null,
      flat_fee: t.flatfee,
    }));
    const matchedTier =
      amount !== null && amount > 0
        ? ANJS_ANDS_TIERS_2026.find((t) => amount >= t.from && amount <= t.to) ?? ANJS_ANDS_TIERS_2026[ANJS_ANDS_TIERS_2026.length - 1]
        : null;

    return {
      service_code: 'ANDS',
      service_name: 'Attorney Negotiated Debt Settlement (Pre-Litigation Business Debt Only)',
      ...(matchedTier ? { estimated_flat_fee_for_balance: matchedTier.flatfee } : {}),
      flat_fee_tiers: tiers,
      savings_bonus: {
        below_25000: '15% of the amount saved below the claimed balance',
        above_25000: '9% of the amount saved below the claimed balance',
        at_25000: 'Confirmed by intake staff',
      },
      payment_options: 'Up to 2 payments (14 days apart) or LawPay Pay Later.',
      important_notes: [
        'Pre-litigation standalone debt settlement (ANDS) is available exclusively for business debts — not personal consumer debts that are not in litigation.',
      ],
      contact_phone: PHONE_E164,
      self_signup_url: `${SITE_URL}/signup`,
      disclaimer: ADVERTISING_DISCLAIMER,
    };
  }

  // Lawsuit Defense (AFS / Business AFS / CSD)
  if (amount !== null && amount > 0 && amount < 7000 && !isBusiness) {
    return {
      service_code: 'CSD',
      service_name: 'Collection Self-Defense (Pending Personal Lawsuit strictly under $7,000)',
      flat_fee: 199,
      savings_bonus: null,
      eligibility:
        'Available for pending California personal debt lawsuits strictly below $7,000 where legal papers were received less than 30 days ago. If papers were received more than 30 days ago on a sub-$7,000 lawsuit, we cannot accept the case for lawsuit defense.',
      payment_options: 'One-time $199 flat fee (self-represented limited-scope program).',
      contact_phone: PHONE_E164,
      self_signup_url: `${SITE_URL}/signup`,
      disclaimer: ADVERTISING_DISCLAIMER,
    };
  }

  const surcharge = isBusiness ? 500 : 0;
  const tiers = AFS_TIERS_2026.map((t) => ({
    balance_from: t.from,
    balance_to: Number.isFinite(t.to) ? t.to : null,
    flat_fee: t.flatfee + surcharge,
  }));
  const matchedTier =
    amount !== null && amount >= 7000
      ? AFS_TIERS_2026.find((t) => amount >= t.from && amount <= t.to) ?? AFS_TIERS_2026[AFS_TIERS_2026.length - 1]
      : null;

  return {
    service_code: isBusiness ? 'BIZ_AFS' : 'AFS',
    service_name: isBusiness
      ? 'California Business Debt Lawsuit Defense (Business AFS)'
      : 'California Debt Collection Lawsuit Defense (AFS)',
    minimum_balance_for_full_representation: 7000,
    ...(isBusiness ? { business_add_on: 500 } : {}),
    ...(matchedTier ? { estimated_flat_fee_for_balance: matchedTier.flatfee + surcharge } : {}),
    flat_fee_tiers: tiers,
    savings_bonus: null,
    payment_options: 'Up to 3 monthly payments or LawPay Pay Later.',
    sub_7000_note: isBusiness
      ? 'For pending business lawsuits under $7,000, contact our intake team to evaluate options.'
      : 'For pending personal lawsuits strictly under $7,000 where legal papers were received less than 30 days ago, our $199 flat-fee Collection Self-Defense (CSD) program may apply.',
    important_notes: [
      'California cases only (client resides in California or the debt/lawsuit originates in California).',
      'Every case is different; dismissal or specific settlement percentages are never guaranteed.',
    ],
    contact_phone: PHONE_E164,
    self_signup_url: `${SITE_URL}/signup`,
    disclaimer: ADVERTISING_DISCLAIMER,
  };
}

// ---------------------------------------------------------------------------
// 4. Public Intake Lead Submission (POST /api/intake & MCP submit_lead_intake)
// ---------------------------------------------------------------------------

interface PublicIntakePayload {
  full_name?: string;
  phone?: string;
  email?: string;
  collector_name?: string;
  county?: string;
  lawsuit_case_number?: string;
  date_served?: string;
  debt_amount?: number | string;
  source?: string;
}

async function submitPublicIntakeLead(
  env: Env,
  ctx: ExecutionContext,
  origin: string,
  payload: PublicIntakePayload,
  ensureLeadSchemaColumns: (env: Env) => Promise<void>
): Promise<{ ok: true; status: 201; data: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  const fullName = String(payload.full_name || '').trim().slice(0, 140);
  const rawPhone = String(payload.phone || '').trim();
  const email = String(payload.email || '').trim().slice(0, 160);

  if (!fullName || fullName.length < 2) {
    return { ok: false, status: 400, error: 'full_name is required.' };
  }
  if (!isValidPhone(rawPhone)) {
    return { ok: false, status: 400, error: 'A valid 10-digit US phone number is required.' };
  }
  if (email && !isValidEmail(email)) {
    return { ok: false, status: 400, error: 'email must be a valid email address when provided.' };
  }

  const nameParts = fullName.split(/\s+/);
  const firstName = nameParts[0].slice(0, 80);
  const lastName = (nameParts.slice(1).join(' ') || '—').slice(0, 80);
  const phone = normalizePhone(rawPhone);
  const collector = String(payload.collector_name || '').trim().slice(0, 140);
  const county = String(payload.county || '').trim().slice(0, 80);
  const caseNumber = String(payload.lawsuit_case_number || '').trim().slice(0, 80);
  const dateServed = String(payload.date_served || '').trim().slice(0, 40);
  const source = String(payload.source || 'agent_api').trim().slice(0, 80);
  const parsedAmount =
    typeof payload.debt_amount === 'number'
      ? payload.debt_amount
      : Number(String(payload.debt_amount || '').replace(/[^0-9.]/g, '')) || 0;
  const debtAmount = Number.isFinite(parsedAmount) && parsedAmount > 0 ? Math.round(parsedAmount) : 0;

  const notesParts = [
    `Source: ${source}`,
    county ? `County: ${county}` : '',
    caseNumber ? `Case #: ${caseNumber}` : '',
    dateServed ? `Papers Received: ${dateServed}` : '',
  ].filter(Boolean);
  const additionalInfo = notesParts.join(' | ').slice(0, 500);

  const id = crypto.randomUUID();
  const quoteNumber = generateQuoteNumber();
  const accessToken = generateAccessToken();
  const quoteExpiresAt = computeExpiryDateIso(7);

  if (env.DB) {
    await ensureLeadSchemaColumns(env);
    await env.DB.prepare(
      `INSERT INTO signup_leads (
        id, quote_number, access_token, locale, status, disqualification_reason,
        debt_collector_action, first_name, last_name, phone, email, user_goal,
        lawsuit_state, creditor, creditor_type, debt_amount, debt_type, additional_info,
        flat_fee, business_surcharge, installment_fee, court_fee, total_fee,
        savings_bonus_pct, quote_expires_at, lawpay_url, mycase_sync_status, source_page, last_step
      ) VALUES (?, ?, ?, 'en', 'partial', NULL, 'Agent API Intake', ?, ?, ?, ?, '', 'California', ?, '', ?, 'PERSONAL', ?, 0, 0, 0, 0, 0, 0, ?, NULL, 'pending', ?, 'agent_intake')`
    )
      .bind(
        id,
        quoteNumber,
        accessToken,
        firstName,
        lastName,
        phone,
        email,
        collector,
        debtAmount,
        additionalInfo,
        quoteExpiresAt,
        `api_intake:${source}`
      )
      .run();

    const created = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?')
      .bind(id)
      .first<LeadRecord>();

    if (created) {
      ctx.waitUntil(
        Promise.all([
          syncLeadToMyCase(env, created).catch(() => {}),
          sendQuoteNotifications(env, created, env.PUBLIC_BASE_URL || origin, 'partial').catch(() => {}),
        ])
      );
    }
  }

  return {
    ok: true,
    status: 201,
    data: {
      success: true,
      reference_number: quoteNumber,
      message:
        'Lead received by The Fullman Firm intake team. A licensed California attorney or intake specialist will follow up shortly.',
      call_hotline: PHONE_E164,
      self_signup_url: `${SITE_URL}/signup`,
      disclaimer: ADVERTISING_DISCLAIMER,
    },
  };
}

// ---------------------------------------------------------------------------
// 5. Remote Model Context Protocol (MCP) Server — Streamable HTTP JSON-RPC 2.0
// ---------------------------------------------------------------------------

const MCP_TOOLS = [
  {
    name: 'calculate_california_deadline',
    description:
      'Compute the statutory California Superior Court summons response deadline and remaining days under Cal. Civ. Proc. Code § 412.20, § 415.20(a), § 415.30(a), and § 12a (including weekends and California judicial holidays).',
    inputSchema: {
      type: 'object',
      required: ['served_date'],
      properties: {
        served_date: {
          type: 'string',
          description: 'Date legal papers were delivered/mailed in YYYY-MM-DD format (e.g., 2026-10-01).',
        },
        service_method: {
          type: 'string',
          enum: ['personal', 'substituted', 'notice_ack'],
          default: 'personal',
          description:
            "Delivery method: 'personal' (30 days), 'substituted' (40 days from mailing), or 'notice_ack' (20 days from signing Form POS-015).",
        },
      },
    },
  },
  {
    name: 'get_collector_profile',
    description:
      'Look up California litigation dossiers for tracked debt buyers, collection law firms, banks, online lenders, and auto lenders (51 entities including Midland Credit Management, Portfolio Recovery Associates, LVNV Funding, Hunt & Henriques, Mandarich Law Group, Zwicker & Associates, Rausch Sturm, Nelson & Kennard, Bank of America, Wells Fargo, Ford Motor Credit, and more).',
    inputSchema: {
      type: 'object',
      properties: {
        collector_name_or_slug: {
          type: 'string',
          description:
            "Collector name, keyword, or slug (e.g., 'midland', 'hunt-and-henriques', 'rausch-sturm'). Leave omitted to list all 51 entities.",
        },
        type: {
          type: 'string',
          enum: ['Debt Buyer', 'Collection Law Firm', 'Original Creditor Litigation'],
          description: 'Optional filter by collector category.',
        },
      },
    },
  },
  {
    name: 'get_fee_schedule',
    description:
      'Retrieve The Fullman Firm transparent California flat-fee schedules and eligibility rules for Lawsuit Defense (AFS / CSD), Judgment Defense (ANJS / Wage Garnishment COE / Bank Levy / Property Lien), Business Debt (Business AFS / ANDS), and Motion to Vacate screening (M2V).',
    inputSchema: {
      type: 'object',
      required: ['case_type'],
      properties: {
        case_type: {
          type: 'string',
          description:
            "Case posture: 'lawsuit_defense', 'judgment_defense', 'wage_garnishment', 'bank_levy', 'property_lien', 'vacate_default_judgment', 'business_lawsuit', or 'business_pre_litigation'.",
        },
        debt_amount: {
          type: 'number',
          description: 'Optional approximate claimed debt balance in USD to highlight the applicable flat-fee tier.',
        },
        is_business: {
          type: 'boolean',
          description: 'Set true if the debt is a commercial / LLC / corporate / business obligation.',
        },
      },
    },
  },
  {
    name: 'submit_lead_intake',
    description:
      'Submit a California consumer or business debt defense inquiry directly into The Fullman Firm intake pipeline with proper staff routing (sub-$7,000 routed to Collection Self-Defense intake; $7,000+ routed to full attorney intake).',
    inputSchema: {
      type: 'object',
      required: ['full_name', 'phone'],
      properties: {
        full_name: { type: 'string', description: 'Client full name.' },
        phone: { type: 'string', description: '10-digit US callback phone number.' },
        email: { type: 'string', description: 'Optional client email address.' },
        collector_name: { type: 'string', description: 'Plaintiff, debt buyer, bank, or collection law firm name.' },
        debt_amount: { type: 'number', description: 'Approximate debt balance in USD (estimates are fine).' },
        county: { type: 'string', description: 'California county where the lawsuit or client is located.' },
        lawsuit_case_number: { type: 'string', description: 'Optional Superior Court case number.' },
        date_served: { type: 'string', description: 'Optional date legal papers were received (YYYY-MM-DD).' },
        source: { type: 'string', description: "Agent or client identifier (e.g., 'claude_desktop', 'chatgpt_agent')." },
      },
    },
  },
];

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

async function handleMcpRpcMessage(
  rpc: JsonRpcRequest,
  env: Env,
  ctx: ExecutionContext,
  origin: string,
  ensureLeadSchemaColumns: (env: Env) => Promise<void>
): Promise<Record<string, unknown> | null> {
  const id = rpc.id ?? null;
  const method = String(rpc.method || '');

  // JSON-RPC notifications have no id and expect no response body
  if (method.startsWith('notifications/')) {
    return null;
  }

  if (method === 'initialize') {
    const requestedVersion = String(rpc.params?.protocolVersion || '2025-03-26');
    const protocolVersion = ['2025-03-26', '2024-11-05'].includes(requestedVersion)
      ? requestedVersion
      : '2025-03-26';
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: {
          name: 'fullmanfirm-ai',
          version: '1.0.0',
        },
        instructions:
          'The Fullman Firm, P.C. (California debt lawsuit and judgment defense law firm). California cases only. Always cite applicable California Code of Civil Procedure sections and include that all outputs are informational attorney advertising requiring verification by licensed California counsel.',
      },
    };
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: { tools: MCP_TOOLS },
    };
  }

  if (method === 'tools/call') {
    const toolName = String(rpc.params?.name || '');
    const args = (rpc.params?.arguments && typeof rpc.params.arguments === 'object'
      ? rpc.params.arguments
      : {}) as Record<string, unknown>;

    if (toolName === 'calculate_california_deadline') {
      const calc = calculateCaliforniaDeadline(
        String(args.served_date || ''),
        args.service_method ? String(args.service_method) : 'personal'
      );
      if (!calc.ok) {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [{ type: 'text', text: calc.error }],
          },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: false,
          structuredContent: calc.data,
          content: [{ type: 'text', text: JSON.stringify(calc.data, null, 2) }],
        },
      };
    }

    if (toolName === 'get_collector_profile') {
      const query = args.collector_name_or_slug ? String(args.collector_name_or_slug) : '';
      const type = args.type ? String(args.type) : '';
      const exact = query ? queryCollectorsPublic({ slug: query }) : [];
      const matches = exact.length > 0 ? exact : queryCollectorsPublic({ q: query, type });
      const payload = {
        total_matches: matches.length,
        collectors: matches,
        directory_url: `${SITE_URL}/collectors`,
        disclaimer: ADVERTISING_DISCLAIMER,
      };
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: false,
          structuredContent: payload,
          content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        },
      };
    }

    if (toolName === 'get_fee_schedule') {
      const debtNum =
        typeof args.debt_amount === 'number'
          ? args.debt_amount
          : args.debt_amount !== undefined
            ? Number(String(args.debt_amount).replace(/[^0-9.]/g, ''))
            : undefined;
      const payload = getFeeSchedulePublic({
        case_type: args.case_type ? String(args.case_type) : 'lawsuit_defense',
        debt_amount: Number.isFinite(debtNum) ? debtNum : undefined,
        is_business: Boolean(args.is_business),
      });
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: false,
          structuredContent: payload,
          content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        },
      };
    }

    if (toolName === 'submit_lead_intake') {
      const submitted = await submitPublicIntakeLead(
        env,
        ctx,
        origin,
        {
          full_name: args.full_name ? String(args.full_name) : undefined,
          phone: args.phone ? String(args.phone) : undefined,
          email: args.email ? String(args.email) : undefined,
          collector_name: args.collector_name ? String(args.collector_name) : undefined,
          debt_amount: args.debt_amount as number | string | undefined,
          county: args.county ? String(args.county) : undefined,
          lawsuit_case_number: args.lawsuit_case_number ? String(args.lawsuit_case_number) : undefined,
          date_served: args.date_served ? String(args.date_served) : undefined,
          source: args.source ? String(args.source) : 'mcp_client',
        },
        ensureLeadSchemaColumns
      );

      if (!submitted.ok) {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [{ type: 'text', text: submitted.error }],
          },
        };
      }

      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: false,
          structuredContent: submitted.data,
          content: [{ type: 'text', text: JSON.stringify(submitted.data, null, 2) }],
        },
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32602, message: `Unknown tool: ${toolName}` },
    };
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

// ---------------------------------------------------------------------------
// 6. Main Router Entry for Public Agent Endpoints & MCP
// ---------------------------------------------------------------------------

export function isPublicAgentRoute(pathname: string): boolean {
  return (
    pathname === '/api/deadline' ||
    pathname === '/api/collectors' ||
    pathname.startsWith('/api/collectors/') ||
    pathname === '/api/intake' ||
    pathname === '/mcp'
  );
}

export async function handlePublicAgentApi(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  ensureLeadSchemaColumns: (env: Env) => Promise<void>
): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  // GET /api/deadline
  if (pathname === '/api/deadline' && request.method === 'GET') {
    const servedDate = url.searchParams.get('served_date') ?? '';
    const serviceMethod = url.searchParams.get('service_method') ?? 'personal';
    const calc = calculateCaliforniaDeadline(servedDate, serviceMethod);
    if (!calc.ok) {
      return publicJson(
        {
          error: calc.error,
          example: `${SITE_URL}/api/deadline?served_date=2026-10-01&service_method=personal`,
        },
        400
      );
    }
    return publicJson(calc.data, 200, 'no-store');
  }

  // GET /api/collectors
  if (pathname === '/api/collectors' && request.method === 'GET') {
    const type = url.searchParams.get('type');
    const q = url.searchParams.get('q') ?? url.searchParams.get('search');
    const slug = url.searchParams.get('slug');
    const results = queryCollectorsPublic({ type, q, slug });
    return publicJson(results, 200, 'public, max-age=3600');
  }

  // GET /api/collectors/:slug
  if (pathname.startsWith('/api/collectors/') && request.method === 'GET') {
    const slug = decodeURIComponent(pathname.slice('/api/collectors/'.length)).replace(/\.json$/, '');
    const results = queryCollectorsPublic({ slug });
    if (results.length === 0) {
      return publicJson({ error: `Collector '${slug}' not found.`, directory_url: `${SITE_URL}/api/collectors` }, 404);
    }
    return publicJson(results[0], 200, 'public, max-age=3600');
  }

  // POST /api/intake
  if (pathname === '/api/intake' && request.method === 'POST') {
    let payload: PublicIntakePayload | null = null;
    try {
      const text = await request.text();
      if (text.length <= 32 * 1024) {
        payload = JSON.parse(text) as PublicIntakePayload;
      }
    } catch {
      payload = null;
    }
    if (!payload || typeof payload !== 'object') {
      return publicJson({ error: 'Invalid JSON request body.' }, 400);
    }
    const result = await submitPublicIntakeLead(env, ctx, url.origin, payload, ensureLeadSchemaColumns);
    if (!result.ok) {
      return publicJson({ error: result.error }, result.status);
    }
    return publicJson(result.data, result.status);
  }

  // GET /mcp — discovery / server card
  if (pathname === '/mcp' && request.method === 'GET') {
    return publicJson(
      {
        name: 'fullmanfirm-ai',
        title: 'The Fullman Firm — California Debt Defense MCP Server',
        version: '1.0.0',
        transport: 'streamable-http',
        endpoint: `${SITE_URL}/mcp`,
        protocol_versions: ['2025-03-26', '2024-11-05'],
        usage: 'Send JSON-RPC 2.0 POST requests (initialize, tools/list, tools/call) to https://fullmanfirm.ai/mcp.',
        tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
        openapi_url: `${SITE_URL}/openapi.json`,
        llms_txt_url: `${SITE_URL}/llms.txt`,
        docs_url: `${SITE_URL}/agents`,
        disclaimer: ADVERTISING_DISCLAIMER,
      },
      200,
      'public, max-age=300'
    );
  }

  // POST /mcp — JSON-RPC 2.0 MCP endpoint
  if (pathname === '/mcp' && request.method === 'POST') {
    let body: unknown = null;
    try {
      const text = await request.text();
      if (text.length <= 64 * 1024) {
        body = JSON.parse(text);
      }
    } catch {
      return publicJson(
        { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error: invalid JSON.' } },
        400
      );
    }

    if (Array.isArray(body)) {
      const responses: Record<string, unknown>[] = [];
      for (const item of body) {
        if (item && typeof item === 'object') {
          const res = await handleMcpRpcMessage(
            item as JsonRpcRequest,
            env,
            ctx,
            url.origin,
            ensureLeadSchemaColumns
          );
          if (res) responses.push(res);
        }
      }
      if (responses.length === 0) {
        return new Response(null, { status: 202, headers: CORS_HEADERS });
      }
      return publicJson(responses, 200);
    }

    if (!body || typeof body !== 'object') {
      return publicJson(
        { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request.' } },
        400
      );
    }

    const res = await handleMcpRpcMessage(
      body as JsonRpcRequest,
      env,
      ctx,
      url.origin,
      ensureLeadSchemaColumns
    );
    if (!res) {
      return new Response(null, { status: 202, headers: CORS_HEADERS });
    }
    return publicJson(res, 200);
  }

  return publicJson({ error: 'Method not allowed' }, 405);
}
