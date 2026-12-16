import type {
  Env,
  PricingConfig,
  PriorNoticeStatus,
  QuoteBreakdown,
  ServedDaysBucket,
  ServiceCode,
  SignupIntake,
} from './types';

// Official Pricing Cheatsheet UPDATED (05.28.2026) — supplied by partner in Sales Bot Knowledge Base §9-10
export const AFS_TIERS_2026 = [
  { from: 0, to: 10000, flatfee: 1295 },
  { from: 10000.01, to: 15000, flatfee: 1495 },
  { from: 15000.01, to: 20000, flatfee: 1695 },
  { from: 20000.01, to: 25000, flatfee: 1995 },
  { from: 25000.01, to: 35000, flatfee: 2495 },
  { from: 35000.01, to: 45000, flatfee: 2995 },
  { from: 45000.01, to: Number.POSITIVE_INFINITY, flatfee: 3495 },
] as const;

export const ANJS_ANDS_TIERS_2026 = [
  { from: 0, to: 15000, flatfee: 1295 },
  { from: 15000.01, to: 20000, flatfee: 1495 },
  { from: 20000.01, to: 25000, flatfee: 1595 },
  { from: 25000.01, to: 30000, flatfee: 1795 },
  { from: 30000.01, to: 35000, flatfee: 1995 },
  { from: 35000.01, to: 40000, flatfee: 1995 },
  { from: 40000.01, to: 50000, flatfee: 1995 },
  { from: 50000.01, to: Number.POSITIVE_INFINITY, flatfee: 2995 },
] as const;

const FALLBACK_PRICING: PricingConfig = {
  minAmount: 7000,
  businessSurcharge: 500,
  installmentFee: 0,
  afsTiers: [
    { from: 7000, to: 10000, flatfee: 1295, bonus: 0 },
    { from: 10001, to: 15000, flatfee: 1495, bonus: 0 },
    { from: 15001, to: 20000, flatfee: 1695, bonus: 0 },
    { from: 20001, to: 25000, flatfee: 1995, bonus: 0 },
    { from: 25001, to: 35000, flatfee: 2495, bonus: 0 },
    { from: 35001, to: 45000, flatfee: 2995, bonus: 0 },
    { from: 45001, to: 10000000, flatfee: 3495, bonus: 0 },
  ],
  courtFees: [
    { from: 0, to: 10000, fee: 0 },
    { from: 10001, to: 35000, fee: 0 },
    { from: 35001, to: 10000000, fee: 0 },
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
      afsTiers: FALLBACK_PRICING.afsTiers, // Always use verified 05.28.2026 cheatsheet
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

function parseFlexibleCalendarDate(text: string): Date | null {
  const now = new Date();
  const currentYear = now.getUTCFullYear();

  // ISO YYYY-MM-DD
  const isoMatch = text.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return new Date(Date.UTC(y, m - 1, d));
    }
  }

  // US MM/DD/YYYY, MM/DD/YY, or MM/DD
  const usMatch = text.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
  if (usMatch) {
    const m = Number(usMatch[1]);
    const d = Number(usMatch[2]);
    let y = usMatch[3] ? Number(usMatch[3]) : currentYear;
    if (y < 100) y += 2000;
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 2000 && y <= currentYear + 1) {
      const candidate = new Date(Date.UTC(y, m - 1, d));
      // If no year was given and date is more than 14 days in the future, assume prior year
      if (!usMatch[3] && candidate.getTime() - now.getTime() > 14 * 86_400_000) {
        return new Date(Date.UTC(y - 1, m - 1, d));
      }
      return candidate;
    }
  }

  // Month name DD[, YYYY] (English & Spanish)
  const MONTHS: Record<string, number> = {
    jan: 0, january: 0, ene: 0, enero: 0,
    feb: 1, february: 1, febrero: 1,
    mar: 2, march: 2, marzo: 2,
    apr: 3, april: 3, abr: 3, abril: 3,
    may: 4, mayo: 4,
    jun: 5, june: 5, junio: 5,
    jul: 6, july: 6, julio: 6,
    aug: 7, august: 7, ago: 7, agosto: 7,
    sep: 8, sept: 8, september: 8, septiembre: 8,
    oct: 9, october: 9, octubre: 9,
    nov: 10, november: 10, noviembre: 10,
    dec: 11, december: 11, dic: 11, diciembre: 11,
  };
  const monthRegex =
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|ene(?:ro)?|febrero|marzo|abr(?:il)?|mayo|junio|julio|ago(?:sto)?|septiembre|octubre|noviembre|dic(?:iembre)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:[,\s]+(20\d{2}))?\b/i;
  const mMatch = text.match(monthRegex);
  if (mMatch) {
    const monKey = mMatch[1].toLowerCase().replace(/\.$/, '');
    const monIdx = MONTHS[monKey];
    const day = Number(mMatch[2]);
    const year = mMatch[3] ? Number(mMatch[3]) : currentYear;
    if (monIdx !== undefined && day >= 1 && day <= 31) {
      const candidate = new Date(Date.UTC(year, monIdx, day));
      if (!mMatch[3] && candidate.getTime() - now.getTime() > 14 * 86_400_000) {
        return new Date(Date.UTC(year - 1, monIdx, day));
      }
      return candidate;
    }
  }

  // Spanish "DD de <mes> [de YYYY]"
  const esDayMonth = text.match(
    /\b(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?:\s+(?:de\s+)?(20\d{2}))?\b/i
  );
  if (esDayMonth) {
    const day = Number(esDayMonth[1]);
    const monIdx = MONTHS[esDayMonth[2].toLowerCase()];
    const year = esDayMonth[3] ? Number(esDayMonth[3]) : currentYear;
    if (monIdx !== undefined && day >= 1 && day <= 31) {
      const candidate = new Date(Date.UTC(year, monIdx, day));
      if (!esDayMonth[3] && candidate.getTime() - now.getTime() > 14 * 86_400_000) {
        return new Date(Date.UTC(year - 1, monIdx, day));
      }
      return candidate;
    }
  }

  return null;
}

export function inferServedDaysBucket(info?: string, explicit?: ServedDaysBucket): ServedDaysBucket {
  if (explicit && explicit !== 'unknown') return explicit;
  const text = (info || '').toLowerCase();
  if (!text) return 'unknown';

  // Exact 30 days boundary
  if (/\b(exactly\s*30\s*days|(?<!more than |over |under |less than |within )30\s*days\s*ago|about\s*30\s*days|around\s*30\s*days|hace\s*exactamente\s*30\s*d[ií]as|hace\s*30\s*d[ií]as)\b/i.test(text)) {
    return 'exact_30';
  }
  // Over 30 days
  if (
    /\b(more than 30|over 30|past 30|more than a month|over a month|over 1 month|(3[1-9]|[4-9]\d|\d{3,})\s*days?|(5|6|7|8|9|\d{2,})\s*weeks?|(2|3|4|5|6|7|8|9|\d{2,}|couple( of)?|few|several)\s*months?|months\s*ago|last year|a year ago|years?\s*ago|m[aá]s de 30|m[aá]s de un mes|hace\s+(3[1-9]|[4-9]\d|\d{3,})\s*d[ií]as?|hace\s+(5|6|7|8|9|\d{2,})\s*semanas?|hace\s+\d+\s*meses|hace meses|hace un a[ñn]o|el a[ñn]o pasado)\b/i.test(
      text
    )
  ) {
    return 'over_30';
  }
  // Under 30 days
  if (
    /\b(within the last 30|under 30|less than 30|yesterday|today|this week|last week|a week ago|last (monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(1|2|3|one|two|three|a couple( of)?|a few)\s*weeks?|(a\s+)?(few|couple( of)?|several)\s*days?|([1-9]|1\d|2\d|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty)\s*days?|hace menos de 30|hace\s+([1-9]|1\d|2\d)\s*d[ií]as?|hace\s+(1|2|3|una|dos|tres)\s*semanas?|hace una semana|ayer|hoy|esta semana|la semana pasada|semana pasada|hace unos d[ií]as)\b/i.test(
      text
    )
  ) {
    return 'under_30';
  }
  if (/\b(no legal papers|never received|no papers|nothing handed|not handed|haven'?t received|only a letter|just a letter|in the mail only|no me han entregado|nunca recib[ií]|nunca)\b/i.test(text)) {
    return 'none';
  }

  // Flexible calendar date parsing (e.g., "12/02/2026", "Nov 20", "2026-11-28", "5 de diciembre")
  const parsedDate = parseFlexibleCalendarDate(text);
  if (parsedDate) {
    const todayUtc = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
    const diffDays = Math.round((todayUtc - parsedDate.getTime()) / 86_400_000);
    if (diffDays >= 0) {
      if (diffDays < 30) return 'under_30';
      if (diffDays === 30) return 'exact_30';
      return 'over_30';
    }
  }

  return 'unknown';
}

export function inferPriorNotice(info?: string, explicit?: PriorNoticeStatus): PriorNoticeStatus {
  if (explicit && explicit !== 'unknown') return explicit;
  const text = (info || '').toLowerCase();
  if (!text) return 'unknown';
  if (
    /\b(no legal papers|never knew|never received|did not know|didn'?t know|no prior notice|never served|surprise|first time hearing|no me han entregado|nunca supe|nunca recib[ií]|no sab[ií]a)\b/i.test(
      text
    )
  ) {
    return 'no';
  }
  if (/\b(yes|knew about|was served|handed over|received papers|s[ií],|entregaron papeles)\b/i.test(text)) {
    return 'yes';
  }
  return 'unknown';
}

export function isJudgmentAction(action: string): boolean {
  const a = action.toLowerCase();
  return (
    a.includes('wage garnishment') ||
    a.includes('bank levy') ||
    a.includes('abstract of judgment') ||
    a.includes('lien') ||
    a.includes('judgment') ||
    a.includes('vacate')
  );
}

export function isLawsuitAction(action: string): boolean {
  const a = action.toLowerCase();
  return a.includes('summons') || a.includes('new lawsuit');
}

export function isPreLitigationAction(action: string): boolean {
  const a = action.toLowerCase();
  return a.includes('collection phone calls or letters') || a.includes('business debt negotiation') || a.includes('pre-litigation');
}

export function lookupAfsBaseFee(amount: number): number {
  const tier = AFS_TIERS_2026.find((t) => amount >= t.from && amount <= t.to);
  return tier ? tier.flatfee : 3495;
}

export function lookupAnjsAndsFee(amount: number): number {
  const tier = ANJS_ANDS_TIERS_2026.find((t) => amount >= t.from && amount <= t.to);
  return tier ? tier.flatfee : 2995;
}

export function computeSavingsBonusForAnjsAnds(amount: number): {
  pct: number;
  needsConfirm: boolean;
} {
  if (amount === 25000) {
    return { pct: 0, needsConfirm: true };
  }
  if (amount < 25000) {
    return { pct: 15, needsConfirm: false };
  }
  return { pct: 9, needsConfirm: false };
}

export function calculateQuote(
  intake: SignupIntake,
  config: PricingConfig,
  lawpayBaseUrl: string,
  quoteNumber: string
): QuoteBreakdown {
  const quoteExpiresAt = computeExpiryDateIso(7);
  const amount = Number(intake.debtAmount || 0);
  const state = (intake.lawsuitState || 'California').trim().toLowerCase();
  const action = (intake.debtCollectorAction || '').trim();
  const isBusiness = (intake.debtType || 'PERSONAL').trim().toLowerCase() !== 'personal';
  const servedBucket = inferServedDaysBucket(intake.additionalInfo, intake.servedDaysBucket);
  const priorNotice = inferPriorNotice(intake.additionalInfo, intake.priorNotice);

  const urgencyFlag = action.toLowerCase().includes('bank levy')
    ? 'active_bank_levy'
    : action.toLowerCase().includes('wage garnishment')
      ? 'active_wage_garnishment'
      : action.toLowerCase().includes('lien') || action.toLowerCase().includes('abstract')
        ? 'property_lien_or_escrow'
        : null;

  // Rule 1: California-only practice — client must be in California or the debt/lawsuit must originate in California
  if (state !== 'california' && state !== 'ca') {
    return {
      qualified: false,
      disqualificationReason: 'outside_california',
      status: 'declined',
      serviceCode: 'OUTSIDE_CA',
      serviceLabel: 'Outside California — Unable to Assist',
      serviceLabelEs: 'Fuera de California — No Podemos Asistir',
      isSelfRepresented: false,
      reviewFlag: 'outside_california',
      urgencyFlag,
      paymentPlanNote: null,
      savingsBonusApplies: false,
      savingsBonusNeedsConfirm: false,
      declineMessage:
        'We can only work with clients who are in California or whose debt or lawsuit originated in California. Since neither you nor the debt is in California, we are unable to take your case. We recommend contacting a licensed debt defense attorney or County Bar Association in your state.',
      declineMessageEs:
        'Solo podemos trabajar con clientes que se encuentran en California o cuya deuda o demanda se originó en California. Como ni usted ni la deuda están en California, no podemos tomar su caso. Le recomendamos contactar a un abogado de defensa de deudas o al colegio de abogados en su estado.',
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

  // Rule 1b: Unrecognized Plaintiff — stop automated flow and route to intake staff for follow-up
  if (intake.unknownPlaintiff) {
    return {
      qualified: false,
      disqualificationReason: 'unknown_plaintiff',
      status: 'manual_review',
      serviceCode: 'STAFF_REVIEW',
      serviceLabel: 'Unrecognized Plaintiff — Staff Follow-Up Required',
      serviceLabelEs: 'Demandante No Reconocido — Seguimiento del Equipo Requerido',
      isSelfRepresented: false,
      reviewFlag: 'unknown_plaintiff',
      urgencyFlag,
      paymentPlanNote: null,
      savingsBonusApplies: false,
      savingsBonusNeedsConfirm: false,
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

  // Rule 2: Motion to Vacate (M2V / M2VR) — mandatory attorney review before quoting or selling
  const explicitlyWantsVacate = action.toLowerCase().includes('vacate');
  const judgmentWithoutNotice = isJudgmentAction(action) && priorNotice === 'no';
  if (explicitlyWantsVacate || judgmentWithoutNotice) {
    return {
      qualified: false,
      disqualificationReason: 'motion_to_vacate_attorney_review',
      status: 'attorney_review',
      serviceCode: 'M2V_REVIEW',
      serviceLabel: 'Motion to Vacate / Judgment Review (Attorney Screening Required)',
      serviceLabelEs: 'Moción para Anular Sentencia (Requiere Revisión de Abogado)',
      isSelfRepresented: false,
      reviewFlag: 'motion_to_vacate_review',
      urgencyFlag,
      paymentPlanNote: 'Up to 5 payments, 14 days apart (general policy if approved by attorney)',
      savingsBonusApplies: false,
      savingsBonusNeedsConfirm: false,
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

  // Rule 3: Pre-litigation (no lawsuit or judgment yet)
  if (isPreLitigationAction(action)) {
    if (!isBusiness) {
      return {
        qualified: false,
        disqualificationReason: 'prelitigation_consumer_debt',
        status: 'declined',
        serviceCode: 'DECLINED_PRELIT_PERSONAL',
        serviceLabel: 'Outside Scope — Pre-Litigation Personal Debt',
        serviceLabelEs: 'Fuera de Alcance — Deuda Personal Sin Demanda',
        isSelfRepresented: false,
        reviewFlag: null,
        urgencyFlag: null,
        paymentPlanNote: null,
        savingsBonusApplies: false,
        savingsBonusNeedsConfirm: false,
        declineMessage:
          'We focus on consumer debt matters that are already in litigation or have resulted in a judgment. We do offer pre-litigation negotiation for business debts, but standalone pre-litigation consumer debt settlement is not a service we offer.',
        declineMessageEs:
          'Nos enfocamos en asuntos de deudas de consumidor que ya están en demanda judicial o tienen una sentencia. Ofrecemos negociación previa a demanda para deudas comerciales, pero no ofrecemos liquidación independiente de deudas personales sin demanda.',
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

    // ANDS: Attorney Negotiated Debt Settlement (Business Debts) — same fee table & SB as ANJS, NO $500 add-on
    const flatFee = lookupAnjsAndsFee(amount);
    const sb = computeSavingsBonusForAnjsAnds(amount);
    return {
      qualified: true,
      disqualificationReason: null,
      status: 'qualified',
      serviceCode: 'ANDS',
      serviceLabel: 'Attorney Negotiated Business Debt Settlement (ANDS)',
      serviceLabelEs: 'Liquidación de Deuda Comercial Negociada por Abogado (ANDS)',
      isSelfRepresented: false,
      reviewFlag: sb.needsConfirm ? 'confirm_25k_sb' : null,
      urgencyFlag: null,
      paymentPlanNote: 'Up to 2 payments, 14 days apart (plus LawPay Pay Later option)',
      savingsBonusApplies: true,
      savingsBonusNeedsConfirm: sb.needsConfirm,
      flatFee,
      businessSurcharge: 0,
      installmentFee: 0,
      courtFee: 0,
      totalFee: flatFee,
      savingsBonusPct: sb.pct,
      quoteExpiresAt,
      lawpayUrl: buildLawPayUrl(lawpayBaseUrl, flatFee, quoteNumber),
    };
  }

  // Rule 4: Pending Lawsuit (Summons & Complaint, no judgment yet)
  if (isLawsuitAction(action)) {
    // Section 9 mandatory CSD gate for balances strictly below $7,000
    if (amount < config.minAmount) {
      if (isBusiness) {
        return {
          qualified: false,
          disqualificationReason: 'business_csd_staff_confirm',
          status: 'manual_review',
          serviceCode: 'STAFF_REVIEW',
          serviceLabel: 'Low-Balance Business Lawsuit (Staff Confirmation Required)',
          serviceLabelEs: 'Demanda Comercial Menor a $7,000 (Confirmación de Personal)',
          isSelfRepresented: false,
          reviewFlag: 'business_csd_confirm',
          urgencyFlag: 'lawsuit_deadline',
          paymentPlanNote: null,
          savingsBonusApplies: false,
          savingsBonusNeedsConfirm: false,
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

      if (servedBucket === 'over_30') {
        return {
          qualified: false,
          disqualificationReason: 'csd_over_30_days',
          status: 'declined',
          serviceCode: 'DECLINED_CSD_LATE',
          serviceLabel: 'Recommended Route — CollectionDefense.com (Under $7,000)',
          serviceLabelEs: 'Ruta Recomendada — CollectionDefense.com (Menor a $7,000)',
          isSelfRepresented: true,
          reviewFlag: 'collectiondefense_referral',
          urgencyFlag: 'lawsuit_deadline',
          paymentPlanNote: null,
          savingsBonusApplies: false,
          savingsBonusNeedsConfirm: false,
          declineMessage:
            'Because your lawsuit is for less than $7,000 and the papers were delivered more than 30 days ago, the best route for your case is CollectionDefense.com (an affiliated non-lawyer document preparation service for smaller California debt lawsuits). Continue at CollectionDefense.com promptly if you have an upcoming deadline.',
          declineMessageEs:
            'Como su demanda es por menos de $7,000 y los papeles se entregaron hace más de 30 días, la mejor ruta para su caso es CollectionDefense.com (un servicio afiliado de preparación de documentos sin abogado para demandas menores en California). Continúe en CollectionDefense.com pronto si tiene una fecha límite próxima.',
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

      if (servedBucket === 'exact_30' || servedBucket === 'unknown') {
        return {
          qualified: false,
          disqualificationReason: 'csd_service_date_review',
          status: 'manual_review',
          serviceCode: 'CSD_BOUNDARY_30',
          serviceLabel: 'Collection Self-Defense Screening (Staff Confirmation Required)',
          serviceLabelEs: 'Revisión de Collection Self-Defense (Confirmación de Personal)',
          isSelfRepresented: true,
          reviewFlag: servedBucket === 'exact_30' ? 'csd_30_day_boundary' : 'csd_service_date_unknown',
          urgencyFlag: 'lawsuit_deadline',
          paymentPlanNote: null,
          savingsBonusApplies: false,
          savingsBonusNeedsConfirm: false,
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

      // Served strictly < 30 days ago -> $199 Collection Self-Defense (CSD)
      return {
        qualified: true,
        disqualificationReason: null,
        status: 'qualified',
        serviceCode: 'CSD_199',
        serviceLabel: 'Collection Self-Defense (CSD) — Limited-Scope Lawsuit Defense',
        serviceLabelEs: 'Collection Self-Defense (CSD) — Defensa de Demanda de Alcance Limitado',
        isSelfRepresented: true,
        reviewFlag: null,
        urgencyFlag: 'lawsuit_deadline',
        paymentPlanNote: null,
        savingsBonusApplies: false,
        savingsBonusNeedsConfirm: false,
        flatFee: 199,
        businessSurcharge: 0,
        installmentFee: 0,
        courtFee: 0,
        totalFee: 199,
        savingsBonusPct: 0,
        quoteExpiresAt,
        lawpayUrl: buildLawPayUrl(lawpayBaseUrl, 199, quoteNumber),
      };
    }

    // Standard AFS ($7,000+) & Business AFS (+$500)
    const baseFee = lookupAfsBaseFee(amount);
    const businessSurcharge = isBusiness ? config.businessSurcharge : 0;
    const totalFee = baseFee + businessSurcharge;
    const serviceCode: ServiceCode = isBusiness ? 'BIZ_AFS' : 'AFS';

    return {
      qualified: true,
      disqualificationReason: null,
      status: 'qualified',
      serviceCode,
      serviceLabel: isBusiness ? 'Business Lawsuit Defense (Business AFS)' : 'California Lawsuit Defense (AFS)',
      serviceLabelEs: isBusiness
        ? 'Defensa de Demanda Comercial (Business AFS)'
        : 'Defensa de Demanda en California (AFS)',
      isSelfRepresented: false,
      reviewFlag: null,
      urgencyFlag: 'lawsuit_deadline',
      paymentPlanNote: 'Up to 3 monthly payments (plus LawPay Pay Later option)',
      savingsBonusApplies: false,
      savingsBonusNeedsConfirm: false,
      flatFee: totalFee,
      businessSurcharge,
      installmentFee: 0,
      courtFee: 0,
      totalFee,
      savingsBonusPct: 0,
      quoteExpiresAt,
      lawpayUrl: buildLawPayUrl(lawpayBaseUrl, totalFee, quoteNumber),
    };
  }

  // Rule 5: Existing Judgment (Wage Garnishment, Bank Levy, Property Lien)
  const actionLower = action.toLowerCase();
  const isWageGarnishment = actionLower.includes('wage garnishment');
  const isBankLevy = actionLower.includes('bank levy');
  if (amount < config.minAmount && !intake.wantsFullJudgmentSettlement) {
    if (isWageGarnishment || isBankLevy) {
      if (intake.garnishmentSource === 'tax_or_support') {
        return {
          qualified: false,
          disqualificationReason: 'ineligible_garnishment_type',
          status: 'declined',
          serviceCode: 'STAFF_REVIEW',
          serviceLabel: 'Outside Scope — Tax or Support Garnishment',
          serviceLabelEs: 'Fuera de Alcance — Embargo Fiscal o de Manutención',
          isSelfRepresented: false,
          reviewFlag: 'ineligible_garnishment_type',
          urgencyFlag: isBankLevy ? 'active_bank_levy' : 'active_wage_garnishment',
          paymentPlanNote: null,
          savingsBonusApplies: false,
          savingsBonusNeedsConfirm: false,
          declineMessage:
            'Our Claim of Exemption program covers consumer debt judgments and does not cover tax, child support, or spousal support garnishments or levies.',
          declineMessageEs:
            'Nuestro programa de Reclamo de Exención cubre sentencias de deudas de consumidor y no cubre embargos por impuestos ni manutención infantil o conyugal.',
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

      // Section 14: $299 Collection Self-Defense Claim of Exemption (COE) for judgments strictly below $7,000
      return {
        qualified: true,
        disqualificationReason: null,
        status: 'qualified',
        serviceCode: 'CSD_COE_299',
        serviceLabel: isBankLevy
          ? 'Collection Self-Defense — Bank Levy Claim of Exemption (CSD / COE)'
          : 'Collection Self-Defense — Wage Garnishment Claim of Exemption (CSD / COE)',
        serviceLabelEs: isBankLevy
          ? 'Collection Self-Defense — Reclamo de Exención de Embargo Bancario (CSD / COE)'
          : 'Collection Self-Defense — Reclamo de Exención de Embargo de Salario (CSD / COE)',
        isSelfRepresented: true,
        reviewFlag: null,
        urgencyFlag: isBankLevy ? 'active_bank_levy' : 'active_wage_garnishment',
        paymentPlanNote: 'Pay Later financing option available on LawPay',
        savingsBonusApplies: false,
        savingsBonusNeedsConfirm: false,
        flatFee: 299,
        businessSurcharge: 0,
        installmentFee: 0,
        courtFee: 0,
        totalFee: 299,
        savingsBonusPct: 0,
        quoteExpiresAt,
        lawpayUrl: buildLawPayUrl(lawpayBaseUrl, 299, quoteNumber),
      };
    }

    // Other judgments under $7,000 (e.g. property lien / Abstract of Judgment) -> Collection Self-Defense review
    return {
      qualified: false,
      disqualificationReason: 'csd_low_balance_judgment_review',
      status: 'manual_review',
      serviceCode: 'CSD_BOUNDARY_30',
      serviceLabel: 'Collection Self-Defense — Low-Balance Judgment Review (Under $7,000)',
      serviceLabelEs: 'Collection Self-Defense — Revisión de Sentencia Menor a $7,000',
      isSelfRepresented: true,
      reviewFlag: 'csd_low_balance_judgment',
      urgencyFlag,
      paymentPlanNote: null,
      savingsBonusApplies: false,
      savingsBonusNeedsConfirm: false,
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

  // Standard ANJS (Judgment Defense) — Wage Garnishment >= $7k, Bank Levy, Property Lien, or Full Judgment Settlement
  const flatFee = lookupAnjsAndsFee(amount);
  const sb = computeSavingsBonusForAnjsAnds(amount);

  return {
    qualified: true,
    disqualificationReason: null,
    status: 'qualified',
    serviceCode: 'ANJS',
    serviceLabel: 'Judgment Defense & Resolution (ANJS)',
    serviceLabelEs: 'Defensa y Resolución de Sentencia (ANJS)',
    isSelfRepresented: false,
    reviewFlag: sb.needsConfirm ? 'confirm_25k_sb' : null,
    urgencyFlag,
    paymentPlanNote: 'Up to 2 payments, 14 days apart (plus LawPay Pay Later option)',
    savingsBonusApplies: true,
    savingsBonusNeedsConfirm: sb.needsConfirm,
    flatFee,
    businessSurcharge: 0,
    installmentFee: 0,
    courtFee: 0,
    totalFee: flatFee,
    savingsBonusPct: sb.pct,
    quoteExpiresAt,
    lawpayUrl: buildLawPayUrl(lawpayBaseUrl, flatFee, quoteNumber),
  };
}

export function validateCompleteIntake(raw: SignupIntake):
  | {
      ok: true;
      data: Required<
        Omit<
          SignupIntake,
          | 'servedDaysBucket'
          | 'priorNotice'
          | 'garnishmentSource'
          | 'wantsFullJudgmentSettlement'
          | 'paymentPreference'
          | 'californiaConfirmed'
          | 'permissionConfirmed'
          | 'firmIntroShown'
          | 'solutionExplained'
          | 'painPoint'
          | 'feeExplained'
          | 'docUploadPrompted'
          | 'docUploaded'
          | 'unknownPlaintiff'
          | 'servedDateRaw'
          | 'servedDateUnsurePrompted'
        >
      > &
        Pick<
          SignupIntake,
          | 'servedDaysBucket'
          | 'priorNotice'
          | 'garnishmentSource'
          | 'wantsFullJudgmentSettlement'
          | 'paymentPreference'
          | 'docUploaded'
          | 'unknownPlaintiff'
          | 'servedDateRaw'
        >;
    }
  | {
      ok: false;
      errors: Record<string, string>;
    } {
  const errors: Record<string, string> = {};
  const debtCollectorAction = (raw.debtCollectorAction ?? '').trim();
  const firstName = (raw.firstName ?? '').trim();
  const lastName = (raw.lastName ?? '').trim();
  const phone = normalizePhone(raw.phone ?? '');
  const email = (raw.email ?? '').trim();
  const userGoal = (raw.userGoal ?? '').trim() || "I'm not sure yet";
  const lawsuitState = (raw.lawsuitState ?? '').trim() || 'California';
  const creditor = (raw.creditor ?? '').trim() || "Don't know";
  const creditorType =
    (raw.creditorType ?? '').trim() || 'Credit Card Company / Debt Buyer / Payday Loan / "Signature" Loan';
  const debtAmount = Number(raw.debtAmount);
  const debtType = (raw.debtType ?? '').trim() || 'PERSONAL';
  const rawInfo = (raw.additionalInfo ?? '').trim();
  const payPref = (raw.paymentPreference ?? '').trim();
  const baseInfo =
    rawInfo.length >= 4
      ? rawInfo
      : `${debtCollectorAction || 'Debt defense inquiry'} with ${creditor} ($${Number.isFinite(debtAmount) ? debtAmount.toLocaleString('en-US') : '0'}).`;
  const additionalInfo =
    payPref && !baseInfo.toLowerCase().includes('payment preference')
      ? `${baseInfo} Payment preference: ${payPref}.`
      : baseInfo;

  if (!debtCollectorAction) errors.debtCollectorAction = 'Please share what is happening with your debt.';
  if (!firstName) errors.firstName = 'First name is required.';
  if (!isValidPhone(phone)) errors.phone = 'Please enter a valid 10-digit U.S. phone number.';
  if (!isValidEmail(email)) errors.email = 'Please enter a valid email address.';
  if (!Number.isFinite(debtAmount) || debtAmount <= 1) errors.debtAmount = 'Please enter a valid debt amount.';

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
      paymentPreference: payPref || undefined,
      servedDaysBucket: inferServedDaysBucket(raw.servedDateRaw || additionalInfo, raw.servedDaysBucket),
      priorNotice: inferPriorNotice(additionalInfo, raw.priorNotice),
      garnishmentSource: raw.garnishmentSource,
      wantsFullJudgmentSettlement: raw.wantsFullJudgmentSettlement,
      docUploaded: raw.docUploaded,
      unknownPlaintiff: raw.unknownPlaintiff,
      servedDateRaw: raw.servedDateRaw,
    },
  };
}
