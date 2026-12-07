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
  | 'name'
  | 'phoneAndIssue'
  | 'phoneOnly'
  | 'issueOnly'
  | 'debtAndCreditor'
  | 'underMinimum'
  | 'outsideCalifornia'
  | 'issueDetailsAndEmail'
  | 'debtTypeOnly'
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
  'achievable',
  'accelerated inventory',
  'blue ridge',
  'crown asset',
  'd&a services',
  'd & a services',
  'first portfolio',
  'foster & garbus',
  'granite state',
  'hollister',
  'interstate credit',
  'investment retrievers',
  'knoxville',
  'lendingclub',
  'lloyd & mcdaniel',
  'mcm',
  'midland funding',
  'mtb',
  'national credit adjusters',
  'northstar',
  'oliphant financial',
  'pinnacle credit',
  'pra group',
  'pyod',
  'razor capital',
  'security credit',
  'spring oaks',
  'surf consultants',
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

export function getConversationStage(intake: SignupIntake, minAmount = 7000): ConversationStage {
  const stateVal = (intake.lawsuitState ?? 'California').trim().toLowerCase();
  if (stateVal && stateVal !== 'california' && stateVal !== 'ca') {
    return 'outsideCalifornia';
  }
  if (typeof intake.debtAmount === 'number' && Number.isFinite(intake.debtAmount) && intake.debtAmount > 1 && intake.debtAmount < minAmount) {
    return 'underMinimum';
  }
  if (!intake.firstName || !intake.lastName) {
    return 'name';
  }
  const hasPhone = Boolean(intake.phone && isValidPhone(intake.phone));
  const hasIssue = Boolean(intake.debtCollectorAction);
  if (!hasPhone && !hasIssue) return 'phoneAndIssue';
  if (!hasPhone) return 'phoneOnly';
  if (!hasIssue) return 'issueOnly';

  const hasAmount = typeof intake.debtAmount === 'number' && Number.isFinite(intake.debtAmount) && intake.debtAmount >= minAmount;
  const hasCreditor = Boolean(intake.creditor && intake.creditor.trim().length >= 2);
  if (!hasAmount || !hasCreditor) {
    return 'debtAndCreditor';
  }

  const hasEmail = Boolean(intake.email && isValidEmail(intake.email));
  const hasDetails = Boolean(intake.additionalInfo && intake.additionalInfo.trim().length >= 6);
  if (!hasEmail || !hasDetails) {
    return 'issueDetailsAndEmail';
  }

  if (!intake.debtType) {
    return 'debtTypeOnly';
  }

  return 'readyForQuote';
}

export function getNextIncompleteStep(intake: SignupIntake): string {
  const stage = getConversationStage(intake);
  return stage === 'readyForQuote' ? 'quote' : stage;
}

export function getQuickRepliesForStage(stage: ConversationStage, locale: Locale): QuickReplyChip[] {
  const isEs = locale === 'es';
  if (stage === 'phoneAndIssue' || stage === 'issueOnly') {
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

  if (stage === 'debtTypeOnly') {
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

  // 3. Dollar amount (avoid matching phone numbers!)
  const strippedPhones = trimmed.replace(/(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g, ' ');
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
    } else if (/\b(collection calls|phone calls|letters|harassing|calling me|llamadas|cartas de cobro)\b/i.test(lower)) {
      out.debtCollectorAction = 'Receiving collection phone calls or letters';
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

  // 7. Strong approved creditor match (skip during plain name reply unless case context is mentioned)
  const looksLikePlainName =
    currentStage === 'name' &&
    !/\b(sued|served|summons|lawsuit|owe|debt|creditor|collector|garnish|levy|lien|calls|letters)\b|\$/i.test(lower);
  if (!out.creditor && !intake.creditor && !looksLikePlainName) {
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

  // 8. Non-California state detection (only if explicitly stated as the lawsuit state)
  for (const st of NON_CA_STATES) {
    const re = new RegExp(`\\b(in|from|filed in|live in)\\s+${st}\\b`, 'i');
    if (re.test(lower)) {
      out.lawsuitState = st.replace(/\b\w/g, (ch) => ch.toUpperCase());
      break;
    }
  }

  // 9. Simple full name extraction when on 'name' stage (e.g., "John Smith" or "My name is Maria Garcia")
  if (currentStage === 'name' && !intake.firstName) {
    const cleanedName = trimmed
      .replace(/^(hi|hello|hey|hola)[,!.\s]*/i, '')
      .replace(/^(my name is|i am|i'm|im|this is|it's|its|me llamo|soy)\s+/i, '')
      .split(/[,.;!?]|\b(and|my|phone|email|number|sued|served|they|i was|i have|me)\b/i)[0]
      .trim();
    const parts = cleanedName.split(/\s+/).filter((p) => /^[a-zA-ZÀ-ÿ'-]{2,30}$/.test(p));
    if (parts.length >= 2 && parts.length <= 4) {
      out.firstName = parts[0];
      out.lastName = parts.slice(1).join(' ');
    }
  }

  // 10. Capture issue details naturally when user is answering issueDetailsAndEmail
  if (currentStage === 'issueDetailsAndEmail' && !intake.additionalInfo) {
    const withoutEmail = trimmed.replace(/\b[^\s@]+@[^\s@]+\.[^\s@]{2,}\b/g, '').trim();
    const cleanedNote = withoutEmail.replace(/^[,.\-:\s]+|[,.\-:\s]+$/g, '').trim();
    if (cleanedNote.length >= 6) {
      out.additionalInfo = cleanedNote.slice(0, 1500);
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
      const exact = creditors.find((c) => c.toLowerCase() === cl);
      out.creditor = exact ?? candidate;
    }
  }

  const ctypeMap: Record<string, string> = {
    'individual (not landlord)': 'Individual (not landlord)',
    'landlord': 'Landlord',
    'credit card company / debt buyer / payday loan / "signature" loan':
      'Credit Card Company / Debt Buyer / Payday Loan / "Signature" Loan',
    'credit card company / debt buyer / payday loan / “signature” loan':
      'Credit Card Company / Debt Buyer / Payday Loan / "Signature" Loan',
    'others': 'Others',
    'other': 'Others',
  };
  if (typeof raw.creditorType === 'string') {
    const mapped = ctypeMap[raw.creditorType.trim().toLowerCase()];
    if (mapped) out.creditorType = mapped;
  }

  if (typeof raw.debtAmount === 'number' && Number.isFinite(raw.debtAmount) && raw.debtAmount > 1) {
    out.debtAmount = Math.round(raw.debtAmount * 100) / 100;
  } else if (typeof raw.debtAmount === 'string') {
    const parsed = Number(raw.debtAmount.replace(/[$,\s]/g, ''));
    if (Number.isFinite(parsed) && parsed > 1) out.debtAmount = Math.round(parsed * 100) / 100;
  }

  if (typeof raw.debtType === 'string') {
    const dt = raw.debtType.trim().toLowerCase();
    if (dt === 'personal') out.debtType = 'PERSONAL';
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
      return isEs ? '¿Cuándo recibió la citación y demanda (Summons)?' : 'When were you served with the Summons and Complaint?';
    case 'Garnishing my paycheck (Wage Garnishment)':
      return isEs ? '¿Le están descontando alrededor del 20% de su cheque ahora?' : 'Are they taking about 20% of your paycheck right now?';
    case 'Taking money from my bank account (Bank Levy)':
      return isEs ? '¿Ya congelaron o retiraron dinero de su cuenta bancaria?' : 'Has money already been frozen or removed from your bank account?';
    case 'Put a lien on my property (Abstract of Judgment)':
      return isEs ? '¿Descubrió este gravamen al intentar refinanciar o vender su propiedad?' : 'Are you trying to refinance or sell and just discovered a judgment lien?';
    default:
      return isEs ? '¿Desde cuándo le están llamando o enviando cartas, y han amenazado con demandarle?' : 'How long have they been calling or sending letters, and have they mentioned filing a lawsuit?';
  }
}

function deterministicFallbackReply(locale: Locale, stage: ConversationStage, intake: SignupIntake): string {
  const name = intake.firstName ? `, ${intake.firstName}` : '';
  if (locale === 'es') {
    switch (stage) {
      case 'name':
        return '¡Gracias por comunicarse con The Fullman Firm! Soy Hope. ¿Me puede dar su nombre completo, por favor?';
      case 'phoneAndIssue':
        return `Mucho gusto${name}. ¿Cuál es el mejor número de teléfono para comunicarnos con usted, y cómo podemos ayudarle hoy?`;
      case 'phoneOnly':
        return `Entiendo perfectamente${name}, y la buena noticia es que llegó al lugar correcto. ¿Cuál es el mejor número de teléfono de 10 dígitos para comunicarnos con usted?`;
      case 'issueOnly':
        return `¡Gracias${name}! ¿Cómo podemos ayudarle hoy? Puede elegir una opción abajo o escribirme qué está pasando.`;
      case 'debtAndCreditor':
        return `Okay, la buena noticia es que llegó al lugar correcto. Somos un despacho de abogados en California que ayuda a personas exactamente con estos casos. Le haré unas preguntas rápidas para saber de inmediato si podemos ayudarle. ¿Cuánto dicen que debe y quién es el acreedor?`;
      case 'underMinimum':
        return `Gracias por compartir eso${name}. Como el saldo es menor a $7,000, esto puede ser una mejor opción con una empresa llamada Collection Defense. No son parte de nuestro despacho, pero ayudan a resolver deudas más pequeñas por muy poco dinero. Puede llamar directamente a su equipo al 877-227-2872, Extensión 735.`;
      case 'outsideCalifornia':
        return `Gracias por avisarme${name}. Actualmente solo defendemos demandas de deudas presentadas en California, pero puede llamarnos al 877-227-2872 si no está seguro de dónde se presentó el caso.`;
      case 'issueDetailsAndEmail': {
        const q = issueFollowUpQuestion(intake.debtCollectorAction, 'es');
        if (!intake.email && !intake.additionalInfo) {
          return `Perfecto${name}. ${q} Y, ¿cuál es su mejor correo electrónico para enviarle su cotización y enlace del acuerdo?`;
        }
        if (!intake.email) {
          return `Gracias por compartir eso${name}. ¿Cuál es su mejor correo electrónico para enviarle su cotización y enlace del acuerdo?`;
        }
        return `Gracias${name}. ${q}`;
      }
      case 'debtTypeOnly':
        return `Última pregunta rápida${name}: ¿esta deuda es personal o comercial (como una LLC o corporación)?`;
      case 'readyForQuote':
        return `¡Perfecto${name}! Ya tengo todo lo que necesito. Deme un segundo mientras preparo su cotización exacta.`;
    }
  }

  switch (stage) {
    case 'name':
      return "Thank you for contacting The Fullman Firm! I'm Hope. May I have your full name, please?";
    case 'phoneAndIssue':
      return `Nice to meet you${name}! What's the best phone number to reach you, and how may I help you today?`;
    case 'phoneOnly':
      return `Got it${name}, and the good news is you've come to the right place. What's the best 10-digit phone number to reach you?`;
    case 'issueOnly':
      return `Thanks${name}! How may I help you today? You can tap an option below or just tell me what's going on.`;
    case 'debtAndCreditor':
      return `Okay, the good news is that you've come to the right place. We're a California law firm that helps people with exactly these kinds of issues. I'll ask you a few quick questions so I can figure out right away if we can help. How much do they say you owe, and who is the creditor?`;
    case 'underMinimum':
      return `Thanks for sharing that${name}. Because the balance is under $7,000, this may be a better fit for a company called Collection Defense. They're not part of our firm, but they help people resolve smaller debts for very little money. You can reach their team directly at 877-227-2872, Extension 735.`;
    case 'outsideCalifornia':
      return `Thanks for letting me know${name}. Right now we only defend debt cases filed in California, though you're welcome to call 877-227-2872 if you're not sure where it was filed.`;
    case 'issueDetailsAndEmail': {
      const q = issueFollowUpQuestion(intake.debtCollectorAction, 'en');
      if (!intake.email && !intake.additionalInfo) {
        return `Okay, perfect${name}. ${q} Also, what's the best email address for you so I can send your quote and agreement link?`;
      }
      if (!intake.email) {
        return `Thanks for sharing that${name}. What's the best email address for you so I can send your quote and agreement link?`;
      }
      return `Got it${name}. ${q}`;
    }
    case 'debtTypeOnly':
      return `One quick last question${name}: is this a personal debt, or a business debt (like an LLC or Corp)?`;
    case 'readyForQuote':
      return `Perfect${name}! I have everything I need. Give me just a second to pull up your personalized quote.`;
  }
}

function stageInstructionForPrompt(stage: ConversationStage, intake: SignupIntake, locale: Locale): string {
  const isEs = locale === 'es';
  const issueQ = issueFollowUpQuestion(intake.debtCollectorAction, locale);
  switch (stage) {
    case 'name':
      return 'CURRENT GOAL: Warmly greet them as Hope and ask for their full name (first and last name).';
    case 'phoneAndIssue':
      return `CURRENT GOAL: Greet ${intake.firstName} warmly by first name, and ask for their best 10-digit phone number AND how we can help them today (lawsuit/summons, calls/letters, wage garnishment, bank levy, or property lien).`;
    case 'phoneOnly':
      return `CURRENT GOAL: Reassure ${intake.firstName} that they came to the right place for their ${intake.debtCollectorAction}, and ask for their best 10-digit phone number.`;
    case 'issueOnly':
      return `CURRENT GOAL: Thank ${intake.firstName} for their phone number and ask "How may I help you today?" (mention they can tell you what's happening or tap an option below).`;
    case 'debtAndCreditor':
      return `CURRENT GOAL: Use Page 1 Reassurance ("Okay, the good news is that you've come to the right place. We're a California law firm that helps people with exactly these kinds of issues. I'll ask you a few quick questions so I can figure out right away if we can help.") and ask: "How much do they say you owe, and who is the creditor?" (If they already gave one of those two, only ask for the missing one!).`;
    case 'underMinimum':
      return `CURRENT GOAL: The balance is under $7,000! Follow the exact script: "Thanks for that. Because the balance is under $7,000, this may be a better fit for a company called Collection Defense. They're not part of our firm, but they help people resolve smaller debts for very little money. You can reach their team directly at 877-227-2872, Extension 735."`;
    case 'outsideCalifornia':
      return `CURRENT GOAL: Politely let them know The Fullman Firm only handles California debt cases, and offer 877-227-2872 if they are unsure which state it was filed in.`;
    case 'issueDetailsAndEmail':
      return `CURRENT GOAL: Acknowledge that we CAN help with a $${intake.debtAmount} ${intake.creditor} case! ${!intake.additionalInfo ? `Ask the exact follow-up question: "${issueQ}". ` : ''}${!intake.email ? (isEs ? 'Ask for their best email address (required to send their quote and agreement).' : 'Ask for their best email address (required so we can send their quote and agreement).') : ''}`;
    case 'debtTypeOnly':
      return `CURRENT GOAL: Ask ONE super quick final question before generating their quote: is this a personal debt or a business debt (LLC, Corp, or Trust)?`;
    case 'readyForQuote':
      return `CURRENT GOAL: You now have ALL required info! Write ONE brief, warm transition sentence (e.g. "Awesome, thanks ${intake.firstName}! Let me pull up your options and flat-fee quote right now.") because the app will immediately follow with the full tailored pitch and exact quote card.`;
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
  const candidateCreditors = findMatchingCreditors(message, creditors);

  // If the user explicitly triggered a clean quick-reply chip or simple message where we already know the stage,
  // still run Llama 3.3 70B so it sounds genuinely human, responsive to nuance, and extracts anything subtle!
  const systemPrompt = [
    `You are Hope, a warm, friendly, empathetic human client intake coordinator at The Fullman Firm, a California consumer debt defense law firm (phone: 877-227-2872, offices in Santa Ana and Elk Grove, CA).`,
    `Respond in ${locale === 'es' ? 'warm, natural, human Spanish (usted)' : 'warm, natural, human English'}. If the user writes in the other language, match their language naturally.`,
    ``,
    `## Voice & Style Rules (CRITICAL):`,
    `- Sound 100% like a real, caring human texting or chatting with someone who is stressed about a debt lawsuit.`,
    `- NEVER say "As an AI", "bot", "form", or "step 3". Keep it completely conversational.`,
    `- NEVER use em-dashes (—) or en-dashes (–) anywhere in your reply. Use normal periods, commas, and question marks.`,
    `- Keep replies concise (2 to 4 natural sentences), warm, and focused on ONE clear next question.`,
    `- If the user asks a question or raises a concern (price, Pay Later, going to court, waiting, feeling overwhelmed, being sued by a debt buyer, wage garnishment), answer it genuinely using the Fullman Firm Sales Script below, then smoothly ask for the next missing piece of info.`,
    ``,
    `## The Fullman Firm Official Sales Intake Script (Your Playbook):`,
    `- Reassurance: "Okay, the good news is that you've come to the right place. We're a California law firm that helps people with exactly these kinds of issues. We can't help everyone, but if we can't assist directly, I'll do my best to point you in the right direction."`,
    `- Under $7,000 rule: Balances under $7,000 are referred to our partner Collection Defense at 877-227-2872, Extension 735 ("They're not part of our firm, but they help people resolve smaller debts for very little money.").`,
    `- 1st-Party Lawsuit value: Responding on time stops default judgment, protects your paycheck and bank account, buys up to a year of leverage, and lets our attorneys negotiate the lowest possible settlement.`,
    `- Debt Buyer Lawsuit value (Midland, Portfolio Recovery, LVNV, Cavalry, Jefferson Capital, etc.): They are NOT the original lender. They bought old charged-off accounts for pennies on the dollar with incomplete or unreliable paperwork. Over more than a decade we built a proven playbook attacking those weaknesses, often settling for a fraction (sometimes less than one-third) or getting lawsuits dismissed entirely.`,
    `- Existing Judgment (Wage Garnishment, Bank Levy, Property Lien): Usually a default judgment where nobody responded in time. California requires strict rules for serving lawsuits and getting judgments, and our attorneys look for broken procedures to challenge the judgment or negotiate a much better settlement.`,
    `- Fee Structure: One transparent flat fee covers full defense (no hourly charges or surprise bills; LawPay offers upfront payment or flexible Pay Later monthly options), plus a Savings Bonus based ONLY on what we actually save you. If we don't save you significant money, we don't win either. Never guess a specific flat fee dollar amount yourself because the quote system calculates the exact tier.`,
    `- Overcoming hesitation/overwhelm: "I completely understand. These situations can feel overwhelming. But in our experience, waiting usually ends up costing people more than just taking care of it now. Let's get ahead of it so we're in control, not the creditor."`,
    `- Never give individualized legal advice or guarantee a specific outcome; representation begins after accepting terms and completing payment.`,
    ``,
    `## Extraction Rules:`,
    `Extract ANY fields explicitly stated in the user's latest message into "extracted" (omit anything not stated):`,
    `- firstName, lastName (if user gives their full name, split into firstName and lastName)`,
    `- phone (10 digits), email`,
    `- debtCollectorAction: "Sent me a new lawsuit (Summons)" | "Receiving collection phone calls or letters" | "Put a lien on my property (Abstract of Judgment)" | "Garnishing my paycheck (Wage Garnishment)" | "Taking money from my bank account (Bank Levy)"`,
    `- debtAmount: positive number (no $ sign)`,
    `- creditor: creditor or debt collector name, or "Don't know" if they say they don't know`,
    `- debtType: "PERSONAL" | "Business (LLC, Corp, Trust)"`,
    `- creditorType: "Individual (not landlord)" | "Landlord" | "Credit Card Company / Debt Buyer / Payday Loan / \\"Signature\\" Loan" | "Others"`,
    `- userGoal: "I need help to Negotiate my debt & settle" | "I need help to fight this case" | "I'm not sure yet"`,
    `- lawsuitState: US state name (only include if they mention a specific state)`,
    `- additionalInfo: brief summary of timing/details they shared (e.g. when served, 20% paycheck garnishment, frozen bank funds, refinancing, etc.)`,
    candidateCreditors.length > 0
      ? `Approved creditor name matches for this message (prefer exact spelling if applicable): ${candidateCreditors.join(', ')}`
      : '',
    `Current known intake BEFORE your extraction: ${JSON.stringify(preMerged)}`,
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
    '@cf/meta/llama-3.1-8b-instruct',
  ];

  for (const model of models) {
    try {
      const raw = await env.AI.run(model, {
        messages,
        max_tokens: 480,
        temperature: 0.25,
        response_format: { type: 'json_object' },
      });
      const parsed = parseJsonFromAiOutput(raw);
      if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
        const aiExtracted = sanitizeExtracted(parsed.extracted ?? {}, creditors);
        const combinedExtracted: Partial<SignupIntake> = { ...preExtracted, ...aiExtracted };
        // Preserve deterministic phone/email/amount if AI missed them
        if (preExtracted.phone && !combinedExtracted.phone) combinedExtracted.phone = preExtracted.phone;
        if (preExtracted.email && !combinedExtracted.email) combinedExtracted.email = preExtracted.email;
        if (preExtracted.debtAmount && !combinedExtracted.debtAmount) combinedExtracted.debtAmount = preExtracted.debtAmount;

        const merged: SignupIntake = { lawsuitState: 'California', ...intake, ...combinedExtracted };
        const nextStage = getConversationStage(merged);

        // If the LLM replied assuming an earlier stage before extracting a key field (e.g. it just extracted
        // under-$7k or readyForQuote), make sure the reply aligns cleanly with nextStage!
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
          quickReplies: getQuickRepliesForStage(nextStage, locale),
          showCreditorHelper: nextStage === 'debtAndCreditor' && !merged.creditor,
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
    quickReplies: getQuickRepliesForStage(nextStage, locale),
    showCreditorHelper: nextStage === 'debtAndCreditor' && !fallbackMerged.creditor,
    modelUsed: 'fallback',
  };
}
