import type { Env, Locale, SignupIntake } from './types';
import { isValidEmail, isValidPhone, normalizePhone } from './pricing';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface QuickReplyChip {
  label: string;
  value: string;
  patch?: Partial<SignupIntake>;
}

export type ConversationStage =
  | 'issue'
  | 'debtAndCreditor'
  | 'underMinimum'
  | 'outsideCalifornia'
  | 'caseDetails'
  | 'contactInfo'
  | 'readyForQuote';

export interface ChatAiResult {
  reply: string;
  extracted: Partial<SignupIntake>;
  stage: ConversationStage;
  nextStep: string;
  readyForQuote: boolean;
  underMinimum: boolean;
  outsideCalifornia: boolean;
  isDebtBuyer: boolean;
  quickReplies: QuickReplyChip[];
  showCreditorHelper: boolean;
  modelUsed: string;
}

const DEBT_BUYER_KEYWORDS = [
  'midland',
  'portfolio recovery',
  'lvnv',
  'resurgent',
  'cavalry',
  'jefferson capital',
  'crown asset',
  'velocity investments',
  'unifund',
  'jh portfolio',
  'palisades',
  'absolute resolutions',
  'bureaus investment',
  'cach',
  'national collegiate',
  'encore capital',
  'sherman',
  'credit corp',
  'asset acceptance',
  'second round',
  'autovest',
  'cascade capital',
  'galaxy international',
  'oliphant',
  'persolve',
  'accelerated inventory',
  'first portfolio',
  'granite state',
  'investment retrievers',
  'mcm',
  'midland funding',
  'national credit adjusters',
  'northstar',
  'pinnacle credit',
  'pra group',
  'pyod',
  'razor capital',
  'security credit',
  'spring oaks',
  'troy capital',
  'western funding',
];

const FIRST_PARTY_KEYWORDS = [
  'citibank',
  'citi ',
  'capital one',
  'chase',
  'jpmorgan',
  'american express',
  'amex',
  'discover',
  'wells fargo',
  'bank of america',
  'synchrony',
  'barclays',
  'goldman sachs',
  'us bank',
  'u.s. bank',
  'navy federal',
  'sofi',
  'upstart',
  'marcus',
  'pnc',
  'td bank',
  'ally bank',
  'avant',
  'best egg',
  'lightstream',
  'prosper',
  'credit one',
  'first premier',
  'comenity',
  'bread financial',
];

export function isDebtBuyerCreditor(creditor?: string): boolean {
  if (!creditor) return false;
  const lower = creditor.trim().toLowerCase();
  if (!lower || lower === "don't know" || lower === 'dont know') return false;
  if (FIRST_PARTY_KEYWORDS.some((k) => lower.includes(k))) return false;
  return DEBT_BUYER_KEYWORDS.some((k) => lower.includes(k));
}

const NON_CA_STATES = [
  'alabama', 'alaska', 'arizona', 'arkansas', 'colorado', 'connecticut', 'delaware',
  'florida', 'georgia', 'hawaii', 'idaho', 'illinois', 'indiana', 'iowa', 'kansas',
  'kentucky', 'louisiana', 'maine', 'maryland', 'massachusetts', 'michigan', 'minnesota',
  'mississippi', 'missouri', 'montana', 'nebraska', 'nevada', 'new hampshire', 'new jersey',
  'new mexico', 'new york', 'north carolina', 'north dakota', 'ohio', 'oklahoma', 'oregon',
  'pennsylvania', 'rhode island', 'south carolina', 'south dakota', 'tennessee', 'texas',
  'utah', 'vermont', 'virginia', 'washington', 'west virginia', 'wisconsin', 'wyoming',
];

// Order requested by user:
// 1. Case questions (issue -> amount & creditor -> quick case details / personal vs business)
// 2. Contact info (full name, phone, email)
// 3. Decision & quote
export function getConversationStage(intake: SignupIntake, minAmount = 7000): ConversationStage {
  const stateVal = (intake.lawsuitState ?? 'California').trim().toLowerCase();
  if (stateVal && stateVal !== 'california' && stateVal !== 'ca') {
    return 'outsideCalifornia';
  }
  if (
    typeof intake.debtAmount === 'number' &&
    Number.isFinite(intake.debtAmount) &&
    intake.debtAmount > 1 &&
    intake.debtAmount < minAmount
  ) {
    return 'underMinimum';
  }

  // Phase 1: Case questions
  if (!intake.debtCollectorAction) {
    return 'issue';
  }

  const hasAmount =
    typeof intake.debtAmount === 'number' && Number.isFinite(intake.debtAmount) && intake.debtAmount >= minAmount;
  const hasCreditor = Boolean(intake.creditor && intake.creditor.trim().length >= 2);
  if (!hasAmount || !hasCreditor) {
    return 'debtAndCreditor';
  }

  const hasDetails = Boolean(intake.additionalInfo && intake.additionalInfo.trim().length >= 6);
  const hasDebtType = Boolean(intake.debtType);
  if (!hasDetails || !hasDebtType) {
    return 'caseDetails';
  }

  // Phase 2: Contact info
  const hasName = Boolean(intake.firstName && intake.lastName);
  const hasPhone = Boolean(intake.phone && isValidPhone(intake.phone));
  const hasEmail = Boolean(intake.email && isValidEmail(intake.email));
  if (!hasName || !hasPhone || !hasEmail) {
    return 'contactInfo';
  }

  // Phase 3: Decision & Quote
  return 'readyForQuote';
}

export function getNextIncompleteStep(intake: SignupIntake): string {
  const stage = getConversationStage(intake);
  return stage === 'readyForQuote' ? 'quote' : stage;
}

export function getQuickRepliesForStage(stage: ConversationStage, intake: SignupIntake, locale: Locale): QuickReplyChip[] {
  const isEs = locale === 'es';
  if (stage === 'issue') {
    return [
      {
        label: isEs ? 'Recibí una demanda (Summons)' : 'Served with a Summons & Complaint',
        value: isEs ? 'Me entregaron una demanda (Summons y Complaint)' : 'I was served with a Summons and Complaint',
        patch: { debtCollectorAction: 'Sent me a new lawsuit (Summons)' },
      },
      {
        label: isEs ? 'Llamadas o cartas de cobro' : 'Collection calls or letters',
        value: isEs ? 'Estoy recibiendo llamadas o cartas de cobro' : 'I am receiving collection phone calls or letters',
        patch: { debtCollectorAction: 'Receiving collection phone calls or letters' },
      },
      {
        label: isEs ? 'Embargo de salario' : 'Wage Garnishment',
        value: isEs ? 'Están embargando mi salario' : 'They are garnishing my paycheck (Wage Garnishment)',
        patch: { debtCollectorAction: 'Garnishing my paycheck (Wage Garnishment)' },
      },
      {
        label: isEs ? 'Embargo bancario (Bank Levy)' : 'Bank Levy',
        value: isEs ? 'Congelaron o tomaron dinero de mi cuenta bancaria' : 'They froze or took money from my bank account (Bank Levy)',
        patch: { debtCollectorAction: 'Taking money from my bank account (Bank Levy)' },
      },
      {
        label: isEs ? 'Gravamen en propiedad' : 'Property Lien',
        value: isEs ? 'Descubrí un gravamen en mi propiedad' : 'They put a judgment lien on my property',
        patch: { debtCollectorAction: 'Put a lien on my property (Abstract of Judgment)' },
      },
    ];
  }

  if (stage === 'caseDetails' && !intake.debtType && intake.additionalInfo) {
    return [
      {
        label: isEs ? 'Deuda Personal' : 'Personal Debt',
        value: isEs ? 'Es una deuda personal' : 'It is a personal debt',
        patch: { debtType: 'PERSONAL' },
      },
      {
        label: isEs ? 'Deuda Comercial (LLC / Corp)' : 'Business Debt (LLC / Corp)',
        value: isEs ? 'Es una deuda comercial (LLC o Corp)' : 'It is a business debt (LLC, Corp, or Trust)',
        patch: { debtType: 'Business (LLC, Corp, Trust)' },
      },
    ];
  }

  return [];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripCorpSuffix(s: string): string {
  return s
    .toLowerCase()
    .replace(/[.,]/g, ' ')
    .replace(/\b(inc|llc|llp|lp|corp|corporation|co|company|na|n a|ltd|plc|fsb|pc|apc)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findMatchingCreditors(message: string, creditors: string[]): string[] {
  const lower = message.toLowerCase();
  const normalizedMsg = ` ${lower.replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const exactMatches: string[] = [];
  const partialMatches: string[] = [];

  for (const c of creditors) {
    const core = stripCorpSuffix(c);
    if (!core || core.length < 4) continue;
    if (normalizedMsg.includes(` ${core} `)) {
      exactMatches.push(c);
      continue;
    }
    const words = core.split(' ').filter((w) => w.length >= 4);
    if (words.length >= 2) {
      const twoWordPrefix = `${words[0]} ${words[1]}`;
      if (normalizedMsg.includes(` ${twoWordPrefix} `)) {
        partialMatches.push(c);
        continue;
      }
    }
    if (words.length === 1 && words[0].length >= 5) {
      const re = new RegExp(`\\b${escapeRegExp(words[0])}\\b`, 'i');
      if (re.test(lower)) {
        partialMatches.push(c);
      }
    }
  }

  return exactMatches.concat(partialMatches).slice(0, 15);
}

function extractDeterministicFields(
  message: string,
  intake: SignupIntake,
  currentStage: ConversationStage,
  creditors: string[]
): Partial<SignupIntake> {
  const out: Partial<SignupIntake> = {};
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();

  // 1. Email
  const emailMatch = trimmed.match(/\b[^\s@]+@[^\s@]+\.[^\s@]{2,}\b/);
  if (emailMatch && isValidEmail(emailMatch[0])) {
    out.email = emailMatch[0].trim();
  }

  // 2. US 10-digit phone
  const phoneMatch = trimmed.match(/(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  if (phoneMatch) {
    const normalized = normalizePhone(phoneMatch[0]);
    if (isValidPhone(normalized)) {
      out.phone = normalized;
    }
  }

  // 3. Dollar amount (strip phone numbers first so we never parse a phone as dollars)
  const strippedPhones = trimmed.replace(/(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g, ' ');
  const isRangePhrase = /\b(under|less than|below|over|more than|above|between|menos de|m[aá]s de|entre)\b/i.test(
    strippedPhones
  );
  if (isRangePhrase && typeof intake.debtAmount === 'number' && intake.debtAmount > 1) {
    // Keep exact tier amount already patched by quick-answer chip
  } else {
    const rangeUnder = strippedPhones.match(
      /\b(?:under|less than|below|menos de)\s*\$\s*([\d,]+(?:\.\d{1,2})?)\s*(k)?\b/i
    );
    const rangeOver = strippedPhones.match(
      /\b(?:over|more than|above|m[aá]s de)\s*\$\s*([\d,]+(?:\.\d{1,2})?)\s*(k)?\b/i
    );
    if (rangeUnder) {
      let val = Number(rangeUnder[1].replace(/,/g, ''));
      if (rangeUnder[2]) val *= 1000;
      if (Number.isFinite(val) && val > 500 && val <= 10_000_000) {
        out.debtAmount = Math.round(val - 500);
      }
    } else if (rangeOver) {
      let val = Number(rangeOver[1].replace(/,/g, ''));
      if (rangeOver[2]) val *= 1000;
      if (Number.isFinite(val) && val > 1 && val <= 10_000_000) {
        out.debtAmount = Math.round(val + Math.min(5000, Math.max(1000, val * 0.1)));
      }
    } else {
      const dollarMatch = strippedPhones.match(/\$\s*([\d,]+(?:\.\d{1,2})?)\s*(k)?\b/i);
      if (dollarMatch) {
        let val = Number(dollarMatch[1].replace(/,/g, ''));
        if (dollarMatch[2]) val *= 1000;
        if (Number.isFinite(val) && val > 1 && val <= 10_000_000) {
          out.debtAmount = Math.round(val * 100) / 100;
        }
      } else {
        const kMatch = strippedPhones.match(/\b(\d+(?:\.\d{1,2})?)\s*k\b/i);
        if (kMatch) {
          const val = Number(kMatch[1]) * 1000;
          if (Number.isFinite(val) && val > 1 && val <= 10_000_000) {
            out.debtAmount = Math.round(val * 100) / 100;
          }
        } else if (currentStage === 'debtAndCreditor') {
          const plainNum = strippedPhones.match(/\b(\d{3,7}(?:,\d{3})?(?:\.\d{1,2})?)\b/);
          if (plainNum) {
            const val = Number(plainNum[1].replace(/,/g, ''));
            if (Number.isFinite(val) && val >= 100 && val <= 10_000_000) {
              out.debtAmount = Math.round(val * 100) / 100;
            }
          }
        }
      }
    }
  }

  // 4. Issue type detection
  if (!intake.debtCollectorAction) {
    if (/\b(garnish|paycheck|wage|embargo de salario|salario|n[oó]mina)\b/i.test(lower)) {
      out.debtCollectorAction = 'Garnishing my paycheck (Wage Garnishment)';
    } else if (/\b(bank levy|levy|froze|frozen|bank account|embargo bancario|cuenta bancaria|congel)\b/i.test(lower)) {
      out.debtCollectorAction = 'Taking money from my bank account (Bank Levy)';
    } else if (/\b(lien|abstract of judgment|refinanc|gravamen|propiedad)\b/i.test(lower)) {
      out.debtCollectorAction = 'Put a lien on my property (Abstract of Judgment)';
    } else if (/\b(summons|complaint|served|sued|lawsuit|court papers|demanda|citaci[oó]n|demandando|demandaron)\b/i.test(lower)) {
      out.debtCollectorAction = 'Sent me a new lawsuit (Summons)';
    } else if (/\b(collection calls|phone calls|letters|harassing|calling me|settle|settling|settlement|negociar|liquidar|llamadas|cartas de cobro)\b/i.test(lower)) {
      out.debtCollectorAction = 'Receiving collection phone calls or letters';
      if (/\b(settle|settling|settlement|negociar|liquidar)\b/i.test(lower)) {
        out.userGoal = 'I need help to Negotiate my debt & settle';
      }
    }
  }

  // 5. Debt type detection
  if (/\b(business|llc|corp|corporation|company debt|commercial|comercial|empresa|negocio)\b/i.test(lower)) {
    out.debtType = 'Business (LLC, Corp, Trust)';
  } else if (/\b(personal|consumer|my own|credit card|tarjeta personal)\b/i.test(lower)) {
    out.debtType = 'PERSONAL';
  }

  // 6. Don't know creditor detection
  if (
    currentStage === 'debtAndCreditor' &&
    /\b(don'?t know|dont know|not sure|no idea|forgot|can'?t remember|no s[eé]|no recuerdo)\b/i.test(lower)
  ) {
    out.creditor = "Don't know";
  }

  // 7. Strong approved creditor match (skip during contactInfo so names never false-match)
  if (!out.creditor && !intake.creditor && currentStage !== 'contactInfo') {
    const matched = findMatchingCreditors(trimmed, creditors);
    if (matched.length === 1) {
      out.creditor = matched[0];
    } else if (matched.length > 1) {
      const normMsg = ` ${lower.replace(/[^a-z0-9]+/g, ' ').trim()} `;
      const exact = matched.find((c) => {
        const core = stripCorpSuffix(c);
        return core.length >= 4 && normMsg.includes(` ${core} `);
      });
      if (exact) out.creditor = exact;
    }
  }

  // 8. Non-California state detection (only if explicitly stated)
  for (const st of NON_CA_STATES) {
    const re = new RegExp(`\\b(in|from|filed in|live in)\\s+${st}\\b`, 'i');
    if (re.test(lower)) {
      out.lawsuitState = st.replace(/\b\w/g, (ch) => ch.toUpperCase());
      break;
    }
  }

  // 9. Capture case details naturally when answering caseDetails stage
  if (currentStage === 'caseDetails' && !intake.additionalInfo) {
    if (trimmed.length >= 6 && !/^(personal|business|it is a personal debt|it is a business debt)$/i.test(trimmed)) {
      out.additionalInfo = trimmed.slice(0, 1500);
    }
  }

  // 10. Full name extraction when on contactInfo stage
  if (currentStage === 'contactInfo' && (!intake.firstName || !intake.lastName)) {
    const withoutEmailPhone = trimmed
      .replace(/\b[^\s@]+@[^\s@]+\.[^\s@]{2,}\b/g, ' ')
      .replace(/(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g, ' ')
      .replace(/^(hi|hello|hey|hola|sure|yes|ok|okay)[,!.\s]*/i, '')
      .replace(/^(my name is|i am|i'm|im|this is|name:?|me llamo|soy)\s+/i, '')
      .replace(/\b(phone|email|number|cell|call me at|reach me at|my|is|and)\b/gi, ',')
      .split(/[,.;!?]/)[0]
      .trim();
    const parts = withoutEmailPhone.split(/\s+/).filter((p) => /^[a-zA-ZÀ-ÿ'-]{2,30}$/.test(p));
    if (parts.length >= 2 && parts.length <= 4) {
      out.firstName = parts[0];
      out.lastName = parts.slice(1).join(' ');
    }
  }

  return out;
}

function sanitizeExtracted(raw: Record<string, unknown>, creditors: string[]): Partial<SignupIntake> {
  const out: Partial<SignupIntake> = {};

  const actionMap: Record<string, string> = {
    'sent me a new lawsuit (summons)': 'Sent me a new lawsuit (Summons)',
    'summons': 'Sent me a new lawsuit (Summons)',
    'new lawsuit': 'Sent me a new lawsuit (Summons)',
    'receiving collection phone calls or letters': 'Receiving collection phone calls or letters',
    'collection calls': 'Receiving collection phone calls or letters',
    'collection letters': 'Receiving collection phone calls or letters',
    'calls or letters': 'Receiving collection phone calls or letters',
    'put a lien on my property (abstract of judgment)': 'Put a lien on my property (Abstract of Judgment)',
    'lien': 'Put a lien on my property (Abstract of Judgment)',
    'abstract of judgment': 'Put a lien on my property (Abstract of Judgment)',
    'garnishing my paycheck (wage garnishment)': 'Garnishing my paycheck (Wage Garnishment)',
    'wage garnishment': 'Garnishing my paycheck (Wage Garnishment)',
    'taking money from my bank account (bank levy)': 'Taking money from my bank account (Bank Levy)',
    'bank levy': 'Taking money from my bank account (Bank Levy)',
  };

  if (typeof raw.debtCollectorAction === 'string') {
    const mapped = actionMap[raw.debtCollectorAction.trim().toLowerCase()];
    if (mapped) out.debtCollectorAction = mapped;
  }

  if (typeof raw.firstName === 'string' && raw.firstName.trim().length >= 1 && raw.firstName.trim().length <= 60) {
    out.firstName = raw.firstName.trim();
  }
  if (typeof raw.lastName === 'string' && raw.lastName.trim().length >= 1 && raw.lastName.trim().length <= 60) {
    out.lastName = raw.lastName.trim();
  }
  if (typeof raw.phone === 'string') {
    const cleaned = normalizePhone(raw.phone);
    if (isValidPhone(cleaned)) out.phone = cleaned;
  }
  if (typeof raw.email === 'string' && isValidEmail(raw.email)) {
    out.email = raw.email.trim();
  }

  const goalMap: Record<string, string> = {
    'i need help to negotiate my debt & settle': 'I need help to Negotiate my debt & settle',
    'negotiate': 'I need help to Negotiate my debt & settle',
    'settle': 'I need help to Negotiate my debt & settle',
    'i need help to fight this case': 'I need help to fight this case',
    'fight': 'I need help to fight this case',
    "i'm not sure yet": "I'm not sure yet",
    'i’m not sure yet': "I'm not sure yet",
    'not sure': "I'm not sure yet",
  };
  if (typeof raw.userGoal === 'string') {
    const mapped = goalMap[raw.userGoal.trim().toLowerCase()];
    if (mapped) out.userGoal = mapped;
  }

  if (typeof raw.lawsuitState === 'string' && raw.lawsuitState.trim().length >= 2) {
    const st = raw.lawsuitState.trim();
    out.lawsuitState = st.toLowerCase() === 'ca' || st.toLowerCase() === 'california' ? 'California' : st;
  }

  if (typeof raw.creditor === 'string' && raw.creditor.trim().length >= 2) {
    const candidate = raw.creditor.trim();
    const cl = candidate.toLowerCase();
    if (cl === "don't know" || cl === 'dont know' || cl === 'unknown') {
      out.creditor = "Don't know";
    } else {
      const exact = creditors.find((c) => c.toLowerCase() === cl || stripCorpSuffix(c) === stripCorpSuffix(candidate));
      out.creditor = exact ?? candidate;
    }
  }

  if (typeof raw.creditorType === 'string') {
    const ct = raw.creditorType.trim().toLowerCase();
    if (ct.includes('landlord')) out.creditorType = 'Landlord';
    else if (ct.includes('individual')) out.creditorType = 'Individual (not landlord)';
    else if (ct.includes('credit') || ct.includes('buyer') || ct.includes('loan') || ct.includes('bank')) {
      out.creditorType = 'Credit Card Company / Debt Buyer / Payday Loan / "Signature" Loan';
    } else if (ct.includes('other')) {
      out.creditorType = 'Others';
    }
  }

  if (typeof raw.debtAmount === 'number' && Number.isFinite(raw.debtAmount) && raw.debtAmount > 1) {
    out.debtAmount = Math.round(raw.debtAmount * 100) / 100;
  } else if (typeof raw.debtAmount === 'string') {
    const parsed = Number(raw.debtAmount.replace(/[$,\s]/g, ''));
    if (Number.isFinite(parsed) && parsed > 1) out.debtAmount = Math.round(parsed * 100) / 100;
  }

  if (typeof raw.debtType === 'string') {
    const dt = raw.debtType.trim().toLowerCase();
    if (dt === 'personal' || dt.includes('personal')) out.debtType = 'PERSONAL';
    else if (dt.includes('business') || dt.includes('llc') || dt.includes('corp') || dt.includes('trust')) {
      out.debtType = 'Business (LLC, Corp, Trust)';
    }
  }

  if (typeof raw.additionalInfo === 'string' && raw.additionalInfo.trim().length >= 6) {
    out.additionalInfo = raw.additionalInfo.trim().slice(0, 2000);
  }

  return out;
}

function parseJsonFromAiOutput(raw: unknown): { reply?: string; extracted?: Record<string, unknown> } | null {
  if (!raw) return null;
  let text = '';
  if (typeof raw === 'string') {
    text = raw;
  } else if (typeof raw === 'object' && raw !== null) {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.response === 'string') {
      text = obj.response;
    } else if (typeof obj.response === 'object' && obj.response !== null) {
      return obj.response as { reply?: string; extracted?: Record<string, unknown> };
    } else if (Array.isArray(obj.choices) && obj.choices[0]?.message?.content) {
      text = String(obj.choices[0].message.content);
    }
  }

  if (!text) return null;
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;

  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

function humanizeReply(text: string): string {
  return text
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/,\s*,/g, ',')
    .replace(/\s+([.,!?])/g, '$1')
    .trim();
}

function issueFollowUpQuestion(action: string | undefined, locale: Locale): string {
  const isEs = locale === 'es';
  switch (action) {
    case 'Sent me a new lawsuit (Summons)':
      return isEs ? '¿Cuándo le entregaron la citación y demanda?' : 'When were you served with the Summons and Complaint?';
    case 'Garnishing my paycheck (Wage Garnishment)':
      return isEs ? '¿Le están descontando alrededor del 20% de su cheque?' : 'Are they taking about 20% of your paycheck right now?';
    case 'Taking money from my bank account (Bank Levy)':
      return isEs ? '¿Ya congelaron o retiraron dinero de su cuenta?' : 'Has money already been frozen or removed from your account?';
    case 'Put a lien on my property (Abstract of Judgment)':
      return isEs ? '¿Descubrió este gravamen al intentar refinanciar o vender?' : 'Did you discover this judgment lien while trying to refinance or sell?';
    default:
      return isEs ? '¿Desde cuándo le llaman o escriben, y han amenazado con demandar?' : 'How long have they been calling or writing, and have they threatened to file a lawsuit?';
  }
}

function deterministicFallbackReply(locale: Locale, stage: ConversationStage, intake: SignupIntake): string {
  const isEs = locale === 'es';
  if (isEs) {
    switch (stage) {
      case 'issue':
        return '¡Hola! Soy Hope de The Fullman Firm. ¿Qué está pasando con el cobrador de deudas hoy?';
      case 'debtAndCreditor':
        if (intake.debtAmount && !intake.creditor) {
          return 'Entendido. ¿Quién es el acreedor o empresa que le está cobrando?';
        }
        if (intake.creditor && !intake.debtAmount) {
          return `Gracias. ¿Cuánto dice ${intake.creditor} que debe?`;
        }
        return 'Entiendo, llegó al lugar indicado para revisar sus opciones en California. ¿Cuánto dicen que debe y quién es el acreedor?';
      case 'underMinimum':
        return 'Gracias por compartirlo. Como el saldo es menor a $7,000, una mejor opción es Collection Defense. No son parte de nuestro despacho, pero ayudan a resolver deudas más pequeñas por muy poco dinero. Puede llamarles directamente al 877-227-2872, Extensión 735.';
      case 'outsideCalifornia':
        return 'Gracias por avisarme. Por ahora solo defendemos casos presentados en California, pero puede llamar al 877-227-2872 si no está seguro dónde se presentó.';
      case 'caseDetails': {
        if (!intake.additionalInfo) {
          return `Perfecto, ese es un monto con el que sí podemos ayudarle. ${issueFollowUpQuestion(intake.debtCollectorAction, 'es')} Además, ¿esta deuda es personal o de un negocio?`;
        }
        return 'Solo un detalle más antes de preparar su cotización: ¿esta deuda es personal o comercial (LLC o corporación)?';
      }
      case 'contactInfo': {
        const missing: string[] = [];
        if (!intake.firstName || !intake.lastName) missing.push('su nombre completo');
        if (!intake.phone || !isValidPhone(intake.phone)) missing.push('su número de teléfono');
        if (!intake.email || !isValidEmail(intake.email)) missing.push('su correo electrónico');
        return `¡Buenas noticias, podemos ayudarle! Para preparar su cotización exacta y enviarle una copia, ¿me comparte ${missing.join(', ')}?`;
      }
      case 'readyForQuote':
        return '¡Gracias! Ya tengo todo listo. Deme un segundo para mostrarle cómo podemos protegerle y su tarifa exacta.';
    }
  }

  switch (stage) {
    case 'issue':
      return "Hi, I'm Hope with The Fullman Firm! What's going on with the debt collector today?";
    case 'debtAndCreditor':
      if (intake.debtAmount && !intake.creditor) {
        return 'Got it. Who is the creditor or debt collector claiming that balance?';
      }
      if (intake.creditor && !intake.debtAmount) {
        return `Thanks. Roughly how much does ${intake.creditor} say you owe?`;
      }
      return 'Thanks for letting me know. How much do they say you owe, and who is the creditor?';
    case 'underMinimum':
      return "Thanks for sharing that. Because the balance is under $7,000, this is usually a better fit for a company called Collection Defense. They're not part of our firm, but they help people resolve smaller debts for very little money. You can reach them directly at 877-227-2872, Extension 735.";
    case 'outsideCalifornia':
      return "Thanks for letting me know. We only handle debt cases in California, though feel free to call 877-227-2872 if you're not sure where yours was filed.";
    case 'caseDetails': {
      if (!intake.additionalInfo) {
        return `${issueFollowUpQuestion(intake.debtCollectorAction, 'en')} Also, is this a personal debt or a business debt?`;
      }
      return 'One quick thing before I run your quote: is this a personal debt or a business debt (like an LLC or Corp)?';
    }
    case 'contactInfo': {
      const missing: string[] = [];
      if (!intake.firstName || !intake.lastName) missing.push('your full name');
      if (!intake.phone || !isValidPhone(intake.phone)) missing.push('best phone number');
      if (!intake.email || !isValidEmail(intake.email)) missing.push('email address');
      return `Good news, we can definitely help with this! What's ${missing.join(', ')} so I can pull up your exact quote and send you a copy?`;
    }
    case 'readyForQuote':
      return 'Awesome, thanks! Let me pull up your options and exact flat-fee quote right now.';
  }
}

function stageInstructionForPrompt(stage: ConversationStage, intake: SignupIntake, locale: Locale): string {
  const issueQ = issueFollowUpQuestion(intake.debtCollectorAction, locale);
  switch (stage) {
    case 'issue':
      return 'NEXT GOAL: Ask warmly what is going on with the debt collector today (summons/lawsuit, calls/letters, wage garnishment, bank levy, or property lien).';
    case 'debtAndCreditor': {
      const needAmt = !intake.debtAmount;
      const needCred = !intake.creditor;
      if (needAmt && needCred) {
        return `NEXT GOAL: Briefly empathize with their situation (${intake.debtCollectorAction}) in a fresh, original way (1 short sentence), then ask how much they say is owed and who the creditor is.`;
      }
      if (needAmt) {
        return `NEXT GOAL: Acknowledge ${intake.creditor} naturally and ask how much they say is owed.`;
      }
      return `NEXT GOAL: Acknowledge the $${intake.debtAmount} balance and ask who the creditor or debt collector is (remind them it's totally fine if they don't know).`;
    }
    case 'underMinimum':
      return 'NEXT GOAL: Balance is under $7,000! Warmly explain that our firm handles California debts of $7,000+, and recommend Collection Defense (not part of our firm, helps resolve smaller balances for very little money) at 877-227-2872, Extension 735.';
    case 'outsideCalifornia':
      return 'NEXT GOAL: Politely let them know we only handle California cases, and invite them to call 877-227-2872 if they are unsure where it was filed.';
    case 'caseDetails': {
      const needInfo = !intake.additionalInfo;
      const needType = !intake.debtType;
      if (needInfo && needType) {
        return `NEXT GOAL: Confirm we handle $${intake.debtAmount} California cases like this${isDebtBuyerCreditor(intake.creditor) ? ` (and note ${intake.creditor} is a debt buyer we fight all the time)` : ''}. Ask "${issueQ}" and whether this is a personal or business debt.`;
      }
      if (needInfo) {
        return `NEXT GOAL: Ask "${issueQ}" in a warm, natural way.`;
      }
      return 'NEXT GOAL: Ask quickly whether this is a personal debt or a business debt (LLC/Corp) so you can calculate the exact quote.';
    }
    case 'contactInfo': {
      const missing: string[] = [];
      if (!intake.firstName || !intake.lastName) missing.push('full name');
      if (!intake.phone || !isValidPhone(intake.phone)) missing.push('best phone number');
      if (!intake.email || !isValidEmail(intake.email)) missing.push('email address');
      return `NEXT GOAL: Let them know we have everything on their case and can pull up their exact flat-fee quote right now. Ask naturally for the missing contact info: ${missing.join(', ')}.`;
    }
    case 'readyForQuote':
      return 'NEXT GOAL: All info is collected! Write ONE short, warm transition line (no questions) because the app will immediately present the tailored strategy breakdown and exact quote card.';
  }
}

export async function runHybridSignupChat(
  env: Env,
  params: {
    message: string;
    history: ChatTurn[];
    intake: SignupIntake;
    locale: Locale;
    creditors: string[];
  }
): Promise<ChatAiResult> {
  const { message, history, intake, locale, creditors } = params;
  const stageBefore = getConversationStage(intake);
  const preExtracted = extractDeterministicFields(message, intake, stageBefore, creditors);
  const preMerged: SignupIntake = { lawsuitState: 'California', ...intake, ...preExtracted };
  const candidateCreditors = stageBefore === 'contactInfo' ? [] : findMatchingCreditors(message, creditors);

  const systemPrompt = [
    `You are Hope, The Fullman Firm's warm, helpful AI intake assistant for a California consumer debt defense law firm (877-227-2872, Santa Ana & Elk Grove, CA). Licensed California attorneys review every case personally.`,
    `Respond in ${locale === 'es' ? 'warm, natural Spanish (usted)' : 'warm, natural everyday English'}. Match the visitor's language if they switch.`,
    ``,
    `## CRITICAL CONVERSATION RULES:`,
    `- Be 100% original and responsive to what the person JUST said. Read the conversation history carefully and NEVER repeat a phrase, greeting, or reassurance sentence you already used earlier.`,
    `- Do NOT recite stiff boilerplate scripts word-for-word. Sound warm, empathetic, clear, and concise.`,
    `- Keep every reply short and focused: 1 to 3 natural sentences max, ending with ONE clear question.`,
    `- NEVER use em-dashes or en-dashes. Use normal commas, periods, and question marks.`,
    `- Be transparent if asked whether you are AI: confirm you are The Fullman Firm's AI intake assistant and that California defense attorneys review every case personally. Never pretend to be a human attorney or paralegal.`,
    ``,
    `## Firm Knowledge (weave in organically ONLY when relevant, never all at once):`,
    `- Minimum balance: $7,000+ in California for our flat-fee representation. Under $7,000 -> recommend Collection Defense (independent company that helps resolve smaller debts for very little money) at 877-227-2872, Ext. 735.`,
    `- Debt Buyers (Midland, Portfolio Recovery, LVNV, Cavalry, Jefferson Capital, etc.): Not the original lender; bought old accounts for pennies on the dollar with often incomplete paperwork. Over 10+ years we have built a playbook attacking their documentation, often settling for a fraction or getting cases dismissed.`,
    `- 1st-Party Lawsuits & Collections: Acting early prevents default judgment (which leads to 20% to 25% wage garnishment, bank levies, 10% annual interest, and property liens) and buys up to a year of leverage to negotiate a much lower settlement.`,
    `- Existing Judgments (Garnishment / Bank Levy / Property Lien): Usually default judgments. California enforces strict service/judgment rules, and our attorneys look for broken procedures to challenge the judgment or negotiate a better deal.`,
    `- Pricing: One transparent flat fee (no hourly bills; LawPay supports upfront payment or Pay Later monthly plans) plus a Savings Bonus based ONLY on what we actually save them. Never guess an exact dollar flat fee yourself; the quote engine computes the exact tier.`,
    `- If they hesitate or feel overwhelmed: Validate them gently and point out that waiting almost always costs more than getting ahead of it while they still have leverage.`,
    ``,
    `## Extraction Rules:`,
    `Return ANY fields newly stated in the user's latest message inside "extracted" (omit unmentioned fields):`,
    `- debtCollectorAction: "Sent me a new lawsuit (Summons)" | "Receiving collection phone calls or letters" | "Put a lien on my property (Abstract of Judgment)" | "Garnishing my paycheck (Wage Garnishment)" | "Taking money from my bank account (Bank Levy)"`,
    `- debtAmount: positive number (no $ sign)`,
    `- creditor: creditor/collector name, or "Don't know" if they say they don't know`,
    `- debtType: "PERSONAL" | "Business (LLC, Corp, Trust)"`,
    `- creditorType: "Credit Card / Debt Buyer / Loan" | "Individual" | "Landlord" | "Others"`,
    `- userGoal: "Negotiate" | "Fight" | "Not sure"`,
    `- lawsuitState: US state name (only if explicitly mentioned)`,
    `- additionalInfo: brief note summarizing timing/situation details they shared`,
    `- firstName, lastName, phone (10 digits), email`,
    candidateCreditors.length > 0
      ? `Matched approved creditors for this message (use exact spelling if applicable): ${candidateCreditors.join(', ')}`
      : '',
    `Known intake so far: ${JSON.stringify(preMerged)}`,
    stageInstructionForPrompt(getConversationStage(preMerged), preMerged, locale),
    `Return ONLY valid JSON: {"reply": string, "extracted": { ... }}`,
  ]
    .filter(Boolean)
    .join('\n');

  const trimmedHistory = history.slice(-10).map((t) => ({
    role: t.role,
    content: t.content.slice(0, 600),
  }));

  const messages = [
    { role: 'system', content: systemPrompt },
    ...trimmedHistory,
    { role: 'user', content: message.slice(0, 1200) },
  ];

  const models = [
    '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    '@cf/meta/llama-3.1-8b-instruct-fast',
    '@cf/meta/llama-3.1-8b-instruct',
  ];

  for (const model of models) {
    try {
      const raw = await env.AI.run(model, {
        messages,
        max_tokens: 420,
        temperature: 0.45,
        response_format: { type: 'json_object' },
      });
      const parsed = parseJsonFromAiOutput(raw);
      if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
        const aiExtracted = sanitizeExtracted(parsed.extracted ?? {}, creditors);
        const combinedExtracted: Partial<SignupIntake> = { ...preExtracted, ...aiExtracted };
        if (preExtracted.phone && !combinedExtracted.phone) combinedExtracted.phone = preExtracted.phone;
        if (preExtracted.email && !combinedExtracted.email) combinedExtracted.email = preExtracted.email;
        if (
          /\b(under|less than|below|over|more than|above|between|menos de|m[aá]s de|entre)\b/i.test(message) &&
          typeof intake.debtAmount === 'number' &&
          intake.debtAmount > 1
        ) {
          combinedExtracted.debtAmount = intake.debtAmount;
        } else if (preExtracted.debtAmount) {
          combinedExtracted.debtAmount = preExtracted.debtAmount;
        }

        const merged: SignupIntake = { lawsuitState: 'California', ...intake, ...combinedExtracted };
        const nextStage = getConversationStage(merged);

        let replyText = humanizeReply(parsed.reply);
        if (nextStage === 'underMinimum' && !/collection defense|735/i.test(replyText)) {
          replyText = deterministicFallbackReply(locale, 'underMinimum', merged);
        } else if (nextStage === 'readyForQuote' && replyText.includes('?')) {
          replyText = deterministicFallbackReply(locale, 'readyForQuote', merged);
        }

        return {
          reply: replyText,
          extracted: combinedExtracted,
          stage: nextStage,
          nextStep: nextStage === 'readyForQuote' ? 'quote' : nextStage,
          readyForQuote: nextStage === 'readyForQuote',
          underMinimum: nextStage === 'underMinimum',
          outsideCalifornia: nextStage === 'outsideCalifornia',
          isDebtBuyer: isDebtBuyerCreditor(merged.creditor),
          quickReplies: getQuickRepliesForStage(nextStage, merged, locale),
          showCreditorHelper: nextStage === 'debtAndCreditor',
          modelUsed: model,
        };
      }
    } catch (err) {
      console.error(JSON.stringify({ event: 'workers_ai_error', model, error: String(err) }));
    }
  }

  const fallbackMerged: SignupIntake = { lawsuitState: 'California', ...intake, ...preExtracted };
  const nextStage = getConversationStage(fallbackMerged);
  return {
    reply: deterministicFallbackReply(locale, nextStage, fallbackMerged),
    extracted: preExtracted,
    stage: nextStage,
    nextStep: nextStage === 'readyForQuote' ? 'quote' : nextStage,
    readyForQuote: nextStage === 'readyForQuote',
    underMinimum: nextStage === 'underMinimum',
    outsideCalifornia: nextStage === 'outsideCalifornia',
    isDebtBuyer: isDebtBuyerCreditor(fallbackMerged.creditor),
    quickReplies: getQuickRepliesForStage(nextStage, fallbackMerged, locale),
    showCreditorHelper: nextStage === 'debtAndCreditor',
    modelUsed: 'fallback',
  };
}
