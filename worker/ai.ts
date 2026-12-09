import type { Env, Locale, PriorNoticeStatus, ServedDaysBucket, ServiceCode, SignupIntake } from './types';
import {
  inferPriorNotice,
  inferServedDaysBucket,
  isJudgmentAction,
  isLawsuitAction,
  isPreLitigationAction,
  isValidEmail,
  isValidPhone,
  normalizePhone,
} from './pricing';
import { formatRagContextForPrompt, searchKnowledge } from './rag';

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
  | 'debtType'
  | 'amount'
  | 'creditor'
  | 'papers'
  | 'contactInfo'
  | 'readyForQuote'
  | 'outsideCalifornia'
  | 'declinedCsdLate'
  | 'declinedPreLitPersonal'
  | 'staffReviewCsdBoundary'
  | 'attorneyReviewM2v';

export interface ChatAiResult {
  reply: string;
  extracted: Partial<SignupIntake>;
  stage: ConversationStage;
  nextStep: string;
  serviceCodeHint: ServiceCode | null;
  readyForQuote: boolean;
  underMinimum: boolean;
  outsideCalifornia: boolean;
  isDeclined: boolean;
  requiresAttorneyReview: boolean;
  isDebtBuyer: boolean;
  quickReplies: QuickReplyChip[];
  showCreditorHelper: boolean;
  ragSources: string[];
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
  'resocore',
  'reviver financial',
  'theorem main',
  'maple iron grove',
  'independence capital',
  'diversitas',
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
  'onemain',
  'fc marketplace',
  'funding circle',
  'ford motor',
  'gm financial',
  'santander',
  'wescom',
  'american education services',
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

export function inferServiceHint(intake: SignupIntake, minAmount = 7000): ServiceCode | null {
  const stateVal = (intake.lawsuitState ?? 'California').trim().toLowerCase();
  if (stateVal && stateVal !== 'california' && stateVal !== 'ca') return 'OUTSIDE_CA';

  const action = (intake.debtCollectorAction || '').trim();
  if (!action) return null;

  const amount = typeof intake.debtAmount === 'number' && Number.isFinite(intake.debtAmount) ? intake.debtAmount : null;
  const isBusiness = intake.debtType ? intake.debtType.trim().toLowerCase() !== 'personal' : null;
  const servedBucket = inferServedDaysBucket(intake.additionalInfo, intake.servedDaysBucket);
  const priorNotice = inferPriorNotice(intake.additionalInfo, intake.priorNotice);

  if (action.toLowerCase().includes('vacate') || (isJudgmentAction(action) && priorNotice === 'no')) {
    return 'M2V_REVIEW';
  }

  if (isPreLitigationAction(action)) {
    if (isBusiness === false) return 'DECLINED_PRELIT_PERSONAL';
    if (isBusiness === true) return 'ANDS';
    return null;
  }

  if (isLawsuitAction(action)) {
    if (amount !== null && amount > 1 && amount < minAmount) {
      if (isBusiness === true) return 'STAFF_REVIEW';
      if (servedBucket === 'over_30') return 'DECLINED_CSD_LATE';
      if (servedBucket === 'exact_30') return 'CSD_BOUNDARY_30';
      if (servedBucket === 'under_30') return 'CSD_199';
      return null;
    }
    if (amount !== null && amount >= minAmount) {
      return isBusiness ? 'BIZ_AFS' : 'AFS';
    }
    return null;
  }

  if (isJudgmentAction(action)) {
    if (action.toLowerCase().includes('wage garnishment') && amount !== null && amount > 1 && amount < minAmount) {
      return 'CSD_COE_299';
    }
    return 'ANJS';
  }

  return null;
}

/**
 * Strictly ONE question at a time following The Fullman Firm Sales Bot Knowledge Base (§3, §9, §10, §14, §15):
 * - Pre-litigation (calls/letters/settle): issue -> debtType (personal declined vs business -> ANDS) -> amount -> creditor -> contactInfo
 * - Pending Lawsuit (<$7,000): issue -> amount -> papers (service date gate: <30d = CSD $199, >30d = explicit decline, =30d = staff confirm) -> creditor -> debtType -> contactInfo
 * - Pending Lawsuit ($7,000+): issue -> amount -> creditor -> papers -> debtType -> contactInfo (AFS / Business AFS)
 * - Existing Judgment (Garnishment / Levy / Lien): issue -> amount -> creditor -> papers (prior notice check -> if NO notice: M2V Attorney Review!) -> debtType -> contactInfo (COE $299 if garnishment <$7k, else ANJS)
 * - Motion to Vacate: issue -> amount -> creditor -> papers (when discovered) -> contactInfo (attorney review, NO fee quoted!)
 */
export function getConversationStage(intake: SignupIntake, minAmount = 7000): ConversationStage {
  const stateVal = (intake.lawsuitState ?? 'California').trim().toLowerCase();
  if (stateVal && stateVal !== 'california' && stateVal !== 'ca') {
    return 'outsideCalifornia';
  }

  const action = (intake.debtCollectorAction || '').trim();
  if (!action) return 'issue';

  const hasAmount = typeof intake.debtAmount === 'number' && Number.isFinite(intake.debtAmount) && intake.debtAmount > 1;
  const amount = hasAmount ? Number(intake.debtAmount) : 0;
  const hasCreditor = Boolean(intake.creditor && intake.creditor.trim().length >= 2);
  const hasDetails = Boolean(intake.additionalInfo && intake.additionalInfo.trim().length >= 4);
  const servedBucket = inferServedDaysBucket(intake.additionalInfo, intake.servedDaysBucket);
  const priorNotice = inferPriorNotice(intake.additionalInfo, intake.priorNotice);
  const hasName = Boolean(intake.firstName && intake.lastName);
  const hasPhone = Boolean(intake.phone && isValidPhone(intake.phone));
  const hasEmail = Boolean(intake.email && isValidEmail(intake.email));
  const hasContact = hasName && hasPhone && hasEmail;

  // Branch A: Pre-litigation (no lawsuit or judgment yet) -> ask personal vs business FIRST per §3.4
  if (isPreLitigationAction(action)) {
    if (!intake.debtType) {
      if (action.toLowerCase().includes('business debt negotiation')) {
        // Already known to be business
      } else {
        return 'debtType';
      }
    }
    const isBiz =
      action.toLowerCase().includes('business debt negotiation') ||
      (intake.debtType || '').toLowerCase() !== 'personal';
    if (!isBiz) {
      return 'declinedPreLitPersonal';
    }
    if (!hasAmount) return 'amount';
    if (!hasCreditor) return 'creditor';
    if (!hasContact) return 'contactInfo';
    return 'readyForQuote';
  }

  // Branch B: Pending Lawsuit (Summons & Complaint)
  if (isLawsuitAction(action)) {
    if (!hasAmount) return 'amount';

    // Mandatory §9 CSD gate for lawsuits strictly below $7,000: ask service date IMMEDIATELY after amount!
    if (amount < minAmount) {
      if (!hasDetails || servedBucket === 'unknown') return 'papers';
      if (servedBucket === 'over_30') return 'declinedCsdLate';
      if (servedBucket === 'exact_30') {
        return hasContact ? 'staffReviewCsdBoundary' : 'contactInfo';
      }
      if (!hasCreditor) return 'creditor';
      if (!intake.debtType) return 'debtType';
      if (!hasContact) return 'contactInfo';
      return 'readyForQuote';
    }

    // Standard AFS ($7,000+)
    if (!hasCreditor) return 'creditor';
    if (!hasDetails && servedBucket === 'unknown') return 'papers';
    if (!intake.debtType) return 'debtType';
    if (!hasContact) return 'contactInfo';
    return 'readyForQuote';
  }

  // Branch C: Existing Judgment (Wage Garnishment, Bank Levy, Property Lien, or Motion to Vacate)
  if (!hasAmount) return 'amount';
  if (!hasCreditor) return 'creditor';
  if (!hasDetails && priorNotice === 'unknown') return 'papers';

  // If no prior notice or explicit Motion to Vacate -> collect contact info for mandatory Attorney Review (NO fee quoted!)
  if (action.toLowerCase().includes('vacate') || priorNotice === 'no') {
    if (!hasContact) return 'contactInfo';
    return 'attorneyReviewM2v';
  }

  // Wage garnishment strictly under $7,000 -> CSD/COE ($299)
  const isWageGarnishmentUnder7k = action.toLowerCase().includes('wage garnishment') && amount < minAmount;
  if (isWageGarnishmentUnder7k) {
    if (!hasContact) return 'contactInfo';
    return 'readyForQuote';
  }

  if (!intake.debtType) return 'debtType';
  if (!hasContact) return 'contactInfo';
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
        label: isEs ? 'Me están demandando por una deuda' : "I'm being sued over a debt",
        value: isEs ? 'Me entregaron papeles legales de una demanda por deuda' : 'Someone handed me legal papers for a debt lawsuit',
        patch: { debtCollectorAction: 'Sent me a new lawsuit (Summons)' },
      },
      {
        label: isEs ? 'Me están descontando de mi cheque (embargo de salario)' : 'Taking money from my paycheck (wage garnishment)',
        value: isEs ? 'Están descontando dinero de mi cheque de pago' : "They're taking money out of my paycheck",
        patch: { debtCollectorAction: 'Garnishing my paycheck (Wage Garnishment)' },
      },
      {
        label: isEs ? 'Congelaron o tomaron dinero de mi banco' : 'Frozen or levied bank account',
        value: isEs ? 'Están congelando o tomando dinero de mi cuenta de banco' : 'A collector froze or took money from my bank account',
        patch: { debtCollectorAction: 'Taking money from my bank account (Bank Levy)' },
      },
      {
        label: isEs ? 'Gravamen judicial en mi casa o propiedad' : 'Judgment lien on my home or property',
        value: isEs ? 'Hay un gravamen judicial en mi casa o propiedad' : "There's a judgment lien on my home or property",
        patch: { debtCollectorAction: 'Put a lien on my property (Abstract of Judgment)' },
      },
      {
        label: isEs ? 'Anular una sentencia que no conocía' : 'Challenge a judgment I never knew about',
        value: isEs ? 'Descubrí una sentencia judicial y nunca me notificaron de la demanda' : 'I found out about a judgment and never knew about the lawsuit',
        patch: {
          debtCollectorAction: 'Vacate a default judgment (Motion to Vacate)',
          priorNotice: 'no',
        },
      },
      {
        label: isEs ? 'Negociar una deuda comercial (sin demanda aún)' : 'Settle a business debt (no lawsuit yet)',
        value: isEs ? 'Quiero negociar una deuda comercial antes de que demanden' : 'I want to negotiate a business debt before a lawsuit is filed',
        patch: {
          debtCollectorAction: 'Business debt negotiation (Pre-Litigation)',
          debtType: 'Business (LLC, Corp, Trust)',
          userGoal: 'I need help to Negotiate my debt & settle',
        },
      },
    ];
  }

  if (stage === 'papers') {
    const action = intake.debtCollectorAction || '';
    if (isLawsuitAction(action)) {
      return [
        {
          label: isEs ? 'Hace menos de 30 días' : 'Less than 30 days ago',
          value: isEs ? 'Me entregaron los papeles legales hace menos de 30 días' : 'Legal papers were handed to me less than 30 days ago',
          patch: {
            additionalInfo: 'Legal papers handed over less than 30 days ago',
            servedDaysBucket: 'under_30',
            priorNotice: 'yes',
          },
        },
        {
          label: isEs ? 'Hace más de 30 días' : 'More than 30 days ago',
          value: isEs ? 'Me entregaron los papeles legales hace más de 30 días' : 'Legal papers were handed to me more than 30 days ago',
          patch: {
            additionalInfo: 'Legal papers handed over more than 30 days ago',
            servedDaysBucket: 'over_30',
            priorNotice: 'yes',
          },
        },
        {
          label: isEs ? 'Hace exactamente 30 días' : 'Exactly 30 days ago',
          value: isEs ? 'Me entregaron los papeles hace exactamente 30 días' : 'Legal papers were handed to me exactly 30 days ago',
          patch: {
            additionalInfo: 'Legal papers handed over exactly 30 days ago',
            servedDaysBucket: 'exact_30',
            priorNotice: 'yes',
          },
        },
        {
          label: isEs ? 'No me entregaron papeles / No estoy seguro' : 'No papers handed to me / Not sure',
          value: isEs ? 'No me entregaron papeles en persona o no estoy seguro de la fecha' : 'No legal papers were handed to me or I am not sure of the date',
          patch: {
            additionalInfo: 'Unsure of service date or no papers handed directly',
            servedDaysBucket: 'unknown',
          },
        },
      ];
    }

    // Existing judgment -> ask whether they knew about the lawsuit BEFORE judgment was entered (M2V screening!)
    return [
      {
        label: isEs ? 'No, nunca supe de la demanda' : 'No, I never knew about the lawsuit',
        value: isEs ? 'No sabía de la demanda antes de que emitieran la sentencia' : 'No, I did not know about the lawsuit before the judgment was entered',
        patch: {
          additionalInfo: 'Did not know about the lawsuit before judgment was entered',
          priorNotice: 'no',
        },
      },
      {
        label: isEs ? 'Sí, sabía de la demanda antes' : 'Yes, I knew about the lawsuit before',
        value: isEs ? 'Sí, sabía de la demanda antes de la sentencia' : 'Yes, I knew about the lawsuit before the judgment was entered',
        patch: {
          additionalInfo: 'Knew about the lawsuit before judgment was entered',
          priorNotice: 'yes',
        },
      },
      {
        label: isEs ? 'No estoy seguro' : "I'm not sure",
        value: isEs ? 'No estoy seguro si me notificaron antes de la sentencia' : "I'm not sure whether I was notified before the judgment",
        patch: {
          additionalInfo: 'Unsure about prior notice of lawsuit before judgment',
          priorNotice: 'unknown',
        },
      },
    ];
  }

  if (stage === 'debtType') {
    return [
      {
        label: isEs ? 'Deuda personal' : 'Personal debt',
        value: isEs ? 'Es una deuda personal' : 'It is a personal debt',
        patch: { debtType: 'PERSONAL' },
      },
      {
        label: isEs ? 'Deuda de negocio (LLC / Corp)' : 'Business debt (LLC / Corp)',
        value: isEs ? 'Es una deuda de negocio' : 'It is a business debt',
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

  // 3. Dollar amount (NEVER misread a per-paycheck / per-month garnishment deduction as the total judgment balance!)
  const isPaycheckDeductionMention =
    /\b(out of|our of|from|off|per|each|every)\s+(my\s+)?(check|paycheck|paystub|pay stub|pay|month|biweekly|week|cheque|pago|quincena|mes)\b/i.test(
      lower
    ) ||
    /\b(took|taking|garnish(?:ed|ing)?|deduct(?:ed|ing)?|withheld)\s+\$?[\d,]+\s+(out|our|from|off|per|a|each|every)\b/i.test(
      lower
    );
  const mentionsTotalBalance = /\b(total|judgment|balance|owed|owe|sued for|suing for|claim(?:ing)?|saldo total|sentencia)\b/i.test(
    lower
  );
  const skipAmountExtraction = isPaycheckDeductionMention && !mentionsTotalBalance;

  const strippedPhones = trimmed.replace(/(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g, ' ');
  const dollarMatch = skipAmountExtraction ? null : strippedPhones.match(/\$\s*([\d,]+(?:\.\d{1,2})?)\s*(k)?\b/i);
  if (dollarMatch) {
    let val = Number(dollarMatch[1].replace(/,/g, ''));
    if (dollarMatch[2]) val *= 1000;
    if (Number.isFinite(val) && val > 1 && val <= 10_000_000) {
      out.debtAmount = Math.round(val * 100) / 100;
    }
  } else if (!skipAmountExtraction) {
    const kMatch = strippedPhones.match(/\b(\d+(?:\.\d{1,2})?)\s*k\b/i);
    if (kMatch) {
      const val = Number(kMatch[1]) * 1000;
      if (Number.isFinite(val) && val > 1 && val <= 10_000_000) {
        out.debtAmount = Math.round(val * 100) / 100;
      }
    } else if (currentStage === 'amount') {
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
  const hasPreLitNegation =
    /\b(no lawsuit|not (been )?sued|haven'?t (been )?sued|hasn'?t (been )?sued|before (they |a )?sue|before a lawsuit|not in court|no court papers|sin demanda|no me han demandado|antes de que demanden)\b/i.test(
      lower
    );
  const mentionsBusiness =
    /\b(business|llc|corp|corporation|company debt|commercial|mca|merchant cash|equipment loan|comercial|empresa|negocio)\b/i.test(
      lower
    );
  if (!intake.debtCollectorAction) {
    if (/\b(vacate|vacating|set aside|never knew about the lawsuit|never served.*judgment|anular.*sentencia|nunca supe.*demanda)\b/i.test(lower)) {
      out.debtCollectorAction = 'Vacate a default judgment (Motion to Vacate)';
      out.priorNotice = 'no';
    } else if (/\b(garnish(?:ed|ing|ment|ments)?|paychecks?|wages?|embargo de salario|embargando.*salario|salario|n[oó]mina|claim of exemption)\b/i.test(lower)) {
      out.debtCollectorAction = 'Garnishing my paycheck (Wage Garnishment)';
    } else if (/\b(bank lev(?:y|ies|ied|ying)|lev(?:y|ies|ied|ying)|froz(?:e|en)|freez(?:e|es|ing)|bank account|embargo bancario|cuenta bancaria|congel\w*)\b/i.test(lower)) {
      out.debtCollectorAction = 'Taking money from my bank account (Bank Levy)';
    } else if (/\b(liens?|abstract of judgment|refinanc\w*|escrow|sale of dwelling|gravamen|grav[aá]menes|propiedad)\b/i.test(lower)) {
      out.debtCollectorAction = 'Put a lien on my property (Abstract of Judgment)';
    } else if (hasPreLitNegation) {
      if (mentionsBusiness) {
        out.debtCollectorAction = 'Business debt negotiation (Pre-Litigation)';
        out.debtType = 'Business (LLC, Corp, Trust)';
        out.userGoal = 'I need help to Negotiate my debt & settle';
      } else {
        out.debtCollectorAction = 'Receiving collection phone calls or letters';
      }
    } else if (/\b(summons(?:es)?|complaints?|served|sued|suing|lawsuits?|court papers|legal papers|handed me|demandas?|citaci[oó]n|demandando|demandaron|papeles legales)\b/i.test(lower)) {
      out.debtCollectorAction = 'Sent me a new lawsuit (Summons)';
    } else if (/\b(business.*(settle|negotiat|debt|amex|mca|merchant cash|default)|deuda comercial|negociar.*negocio)\b/i.test(lower)) {
      out.debtCollectorAction = 'Business debt negotiation (Pre-Litigation)';
      out.debtType = 'Business (LLC, Corp, Trust)';
      out.userGoal = 'I need help to Negotiate my debt & settle';
    } else if (/\b(collection calls|phone calls|letters|harassing|calling me|settle|settling|settlement|behind on|delinquent|negociar|liquidar|llamadas|cartas de cobro)\b/i.test(lower)) {
      out.debtCollectorAction = 'Receiving collection phone calls or letters';
      if (/\b(settle|settling|settlement|negociar|liquidar)\b/i.test(lower)) {
        out.userGoal = 'I need help to Negotiate my debt & settle';
      }
    }
  }

  // 4b. Tax / child support / spousal support garnishment detection
  if (/\b(irs|ftb|franchise tax|tax levy|tax garnish|child support|spousal support|alimony|manutenci[oó]n|impuestos)\b/i.test(lower)) {
    out.garnishmentSource = 'tax_or_support';
  }

  // 5. Debt type detection
  if (/\b(business|llc|corp|corporation|company debt|commercial|mca|merchant cash|equipment loan|comercial|empresa|negocio)\b/i.test(lower)) {
    out.debtType = 'Business (LLC, Corp, Trust)';
  } else if (/\b(personal|consumer|my own|tarjeta personal|deuda personal)\b/i.test(lower)) {
    out.debtType = 'PERSONAL';
  }

  // 6. Service date & prior notice detection
  const inferredBucket = inferServedDaysBucket(trimmed);
  if (inferredBucket !== 'unknown') {
    out.servedDaysBucket = inferredBucket;
  }
  const inferredNotice = inferPriorNotice(trimmed);
  if (inferredNotice !== 'unknown') {
    out.priorNotice = inferredNotice;
  }

  // 7. Don't know creditor detection
  if (
    currentStage === 'creditor' &&
    /\b(don'?t know|dont know|not sure|no idea|forgot|can'?t remember|no s[eé]|no recuerdo)\b/i.test(lower)
  ) {
    out.creditor = "Don't know";
  }

  // 8. Approved creditor match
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
    } else if (
      currentStage === 'creditor' &&
      trimmed.length >= 2 &&
      trimmed.length <= 90 &&
      !trimmed.includes('?') &&
      !/^(hi|hello|hey|yes|no|ok|okay)$/i.test(trimmed)
    ) {
      out.creditor = trimmed;
    }
  }

  // 9. Non-California state detection (ignore if user also explicitly says it's a California case/judgment)
  if (!/\bcalifornia\b/i.test(lower)) {
    for (const st of NON_CA_STATES) {
      const re = new RegExp(`\\b(in|from|filed in|live in)\\s+${st}\\b`, 'i');
      if (re.test(lower)) {
        out.lawsuitState = st.replace(/\b\w/g, (ch) => ch.toUpperCase());
        break;
      }
    }
  }

  // 10. Papers / prior notice answer when on papers stage (or whenever servedDaysBucket was explicitly stated)
  if (!intake.additionalInfo && ((currentStage === 'papers' && trimmed.length >= 2 && !trimmed.includes('?')) || inferredBucket !== 'unknown')) {
    out.additionalInfo = trimmed.length < 6 ? `Notice / timing: ${trimmed}` : trimmed.slice(0, 1500);
  }

  // 11. Full name extraction on contactInfo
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
    'vacate a default judgment (motion to vacate)': 'Vacate a default judgment (Motion to Vacate)',
    'motion to vacate': 'Vacate a default judgment (Motion to Vacate)',
    'business debt negotiation (pre-litigation)': 'Business debt negotiation (Pre-Litigation)',
    'business debt negotiation': 'Business debt negotiation (Pre-Litigation)',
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

  if (typeof raw.servedDaysBucket === 'string') {
    const b = raw.servedDaysBucket.trim().toLowerCase() as ServedDaysBucket;
    if (['under_30', 'exact_30', 'over_30', 'none', 'unknown'].includes(b)) {
      out.servedDaysBucket = b;
    }
  }

  if (typeof raw.priorNotice === 'string') {
    const p = raw.priorNotice.trim().toLowerCase() as PriorNoticeStatus;
    if (['yes', 'no', 'unknown'].includes(p)) {
      out.priorNotice = p;
    }
  }

  if (typeof raw.additionalInfo === 'string' && raw.additionalInfo.trim().length >= 4) {
    out.additionalInfo = raw.additionalInfo.trim().slice(0, 2000);
  }

  if (typeof raw.paymentPreference === 'string' && raw.paymentPreference.trim().length >= 2) {
    out.paymentPreference = raw.paymentPreference.trim().slice(0, 140);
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
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s+-\s+/g, ', ')
    .replace(/,\s*,/g, ',')
    .replace(/\s+([.,!?])/g, '$1')
    .trim();
}

function stripQuestionSentences(text: string): string {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const kept = sentences.filter((s) => !s.includes('?'));
  return kept.join(' ').trim();
}

function creditorQuestionForAction(action: string | undefined, locale: Locale): string {
  const isEs = locale === 'es';
  switch (action) {
    case 'Taking money from my bank account (Bank Levy)':
      return isEs
        ? '¿Quién está tratando de tomar dinero de su cuenta bancaria?'
        : 'Who is trying to take money from your bank account?';
    case 'Garnishing my paycheck (Wage Garnishment)':
      return isEs
        ? '¿Quién le está descontando dinero de su cheque de pago?'
        : 'Who is garnishing your paycheck?';
    case 'Put a lien on my property (Abstract of Judgment)':
      return isEs
        ? '¿Quién puso el gravamen en su propiedad?'
        : 'Who put the lien on your property?';
    case 'Sent me a new lawsuit (Summons)':
      return isEs ? '¿Quién le está demandando?' : 'Who is suing you?';
    default:
      return isEs
        ? '¿Quién es el acreedor o la empresa involucrada?'
        : 'Who is the creditor or company involved?';
  }
}

function papersQuestionForAction(action: string | undefined, amount: number | undefined, locale: Locale): string {
  const isEs = locale === 'es';
  if (isLawsuitAction(action || '')) {
    if (typeof amount === 'number' && amount > 1 && amount < 7000) {
      return isEs
        ? '¿Cuándo le entregaron los papeles legales a usted o a alguien con quien vive (hace menos de 30 días o más de 30 días)?'
        : 'When were the legal papers handed to you or someone you live with (less than 30 days ago, or more than 30 days ago)?';
    }
    return isEs
      ? '¿Cuándo le entregaron los papeles legales a usted o a alguien que vive con usted?'
      : 'Were any legal papers handed to you or someone you live with, and roughly when?';
  }
  if (isJudgmentAction(action || '')) {
    return isEs
      ? '¿Sabía usted de la demanda antes de que se dictara la sentencia?'
      : 'Did you know about the lawsuit before the judgment was entered?';
  }
  return isEs
    ? '¿Le entregaron en persona algún papel legal a usted o a alguien que vive con usted?'
    : 'Were any legal papers handed to you or someone you live with?';
}

function canonicalQuestionForStage(stage: ConversationStage, intake: SignupIntake, locale: Locale): string {
  const isEs = locale === 'es';
  switch (stage) {
    case 'amount':
      return isJudgmentAction(intake.debtCollectorAction || '')
        ? isEs
          ? '¿Más o menos cuál es el monto total de la sentencia?'
          : 'About how much is the total judgment balance?'
        : isEs
          ? '¿Más o menos cuánto dicen que usted debe?'
          : 'About how much do they say you owe?';
    case 'creditor':
      return creditorQuestionForAction(intake.debtCollectorAction, locale);
    case 'papers':
      return papersQuestionForAction(intake.debtCollectorAction, intake.debtAmount, locale);
    case 'debtType':
      return isEs ? '¿Esta deuda es personal o de un negocio?' : 'Is this a personal debt or a business debt?';
    default:
      return '';
  }
}

function deterministicFallbackReply(locale: Locale, stage: ConversationStage, intake: SignupIntake): string {
  const isEs = locale === 'es';
  const serviceHint = inferServiceHint(intake);

  if (isEs) {
    switch (stage) {
      case 'issue':
        return '¿Cómo pueden ayudarle hoy nuestros abogados de defensa de deudas?';
      case 'debtType':
        return 'Con gusto reviso si podemos ayudarle. ¿Esta deuda es personal o de un negocio?';
      case 'amount':
        return isJudgmentAction(intake.debtCollectorAction || '')
          ? 'Siento mucho que esté pasando por esto, estamos aquí para ayudarle. ¿Más o menos cuál es el monto total de la sentencia?'
          : 'Siento mucho que esté pasando por esto, llegó al lugar indicado. ¿Más o menos cuánto dicen que usted debe?';
      case 'creditor':
        return `Gracias por ese dato. ${creditorQuestionForAction(intake.debtCollectorAction, 'es')}`;
      case 'papers':
        return `Entiendo. ${papersQuestionForAction(intake.debtCollectorAction, intake.debtAmount, 'es')}`;
      case 'declinedCsdLate':
        return 'Debido a que su demanda es por menos de $7,000 y fue notificado hace más de 30 días, no podemos ofrecer nuestros servicios de defensa judicial para este caso. Si tiene una fecha límite próxima, busque asistencia legal de inmediato.';
      case 'declinedPreLitPersonal':
        return 'Nos enfocamos en asuntos de deudas personales que ya están en demanda judicial o tienen una sentencia. Ofrecemos negociación previa a demanda para deudas comerciales, pero no ofrecemos liquidación independiente de deudas personales sin demanda.';
      case 'outsideCalifornia':
        return 'Gracias por avisarme. Nuestra práctica está enfocada en casos en California. Puede llamar al 877-227-2872 si no está seguro en qué estado se presentó su caso.';
      case 'staffReviewCsdBoundary':
        return 'Gracias por compartir esa información. Como el caso está justo en el límite de los 30 días para un saldo menor a $7,000, nuestro equipo revisará su elegibilidad directamente y se comunicará con usted.';
      case 'attorneyReviewM2v':
        return 'Si no supo de la demanda antes de la sentencia, puede haber opciones para impugnarla mediante una Moción para Anular Sentencia. Un abogado revisará su caso y se comunicará con usted para confirmarle si podemos ofrecer ese servicio.';
      case 'contactInfo':
        if (serviceHint === 'M2V_REVIEW') {
          return 'Si no supo de la demanda antes de la sentencia, un abogado necesita revisar su caso primero para confirmar si podemos ofrecer una Moción para Anular Sentencia. Déjeme tomar sus datos de contacto para que un abogado se comunique con usted.';
        }
        return '¡Perfecto, gracias! Deme un segundo mientras reviso sus opciones en California.';
      case 'readyForQuote':
        return '¡Gracias! Ya tengo todo listo para mostrarle sus opciones y tarifa exacta.';
    }
  }

  switch (stage) {
    case 'issue':
      return 'How can our debt defense attorneys help you today?';
    case 'debtType':
      return 'I would be glad to see how we can help. Is this a personal debt or a business debt?';
    case 'amount':
      return isJudgmentAction(intake.debtCollectorAction || '')
        ? "I'm sorry you're dealing with that, and you're in the right place. About how much is the total judgment balance?"
        : "I'm sorry you're dealing with that, and you're in the right place. About how much do they say you owe?";
    case 'creditor':
      return `Got it, thanks. ${creditorQuestionForAction(intake.debtCollectorAction, 'en')}`;
    case 'papers':
      return `Thanks for sharing that. ${papersQuestionForAction(intake.debtCollectorAction, intake.debtAmount, 'en')}`;
    case 'declinedCsdLate':
      return 'Because your lawsuit is for less than $7,000 and you were served more than 30 days ago, we are unable to offer our lawsuit defense services for this case. If you have an upcoming deadline, please seek legal assistance promptly.';
    case 'declinedPreLitPersonal':
      return 'We focus on consumer debt matters that are already in litigation or have resulted in a judgment. We do offer pre-litigation negotiation for business debts, but standalone pre-litigation consumer debt settlement is not a service we offer.';
    case 'outsideCalifornia':
      return "Thanks for letting me know. Our practice is California-focused, though feel free to call 877-227-2872 if you're not sure where your case was filed.";
    case 'staffReviewCsdBoundary':
      return 'Thanks for sharing those details. Because your under-$7,000 lawsuit is right on the 30-day mark, our team will confirm eligibility for you and follow up shortly.';
    case 'attorneyReviewM2v':
      return 'If you did not know about the lawsuit before the judgment was entered, there may be options to challenge the judgment itself. An attorney will review your case and follow up to advise whether we can offer our Motion to Vacate service.';
    case 'contactInfo':
      if (serviceHint === 'M2V_REVIEW') {
        return 'Because you did not know about the lawsuit before the judgment was entered, an attorney will need to review your case before we can confirm whether we can offer a Motion to Vacate. Please share your contact details below so an attorney can follow up.';
      }
      if (serviceHint === 'CSD_199') {
        return 'Based on the amount of your lawsuit and when you received the papers, you may qualify for our Collection Self-Defense service for a flat fee of $199. Give me just a second while I prepare your summary.';
      }
      if (serviceHint === 'CSD_COE_299') {
        return 'Based on your judgment balance, you may qualify for our $299 Claim of Exemption paperwork service to help request relief from the wage garnishment. Give me just a second while I prepare your summary.';
      }
      return 'Got it, thanks! Give me just a second while I review your California defense options.';
    case 'readyForQuote':
      return 'Awesome, thanks! Let me pull up your options and exact flat-fee quote right now.';
  }
}

function stageInstructionForPrompt(stage: ConversationStage, intake: SignupIntake, locale: Locale): string {
  const credQ = creditorQuestionForAction(intake.debtCollectorAction, locale);
  const papersQ = papersQuestionForAction(intake.debtCollectorAction, intake.debtAmount, locale);
  const serviceHint = inferServiceHint(intake);

  switch (stage) {
    case 'issue':
      return 'NEXT GOAL (ONE QUESTION ONLY): Ask warmly in plain language what is happening today (lawsuit papers, paycheck garnishment, bank levy, property lien, judgment they never knew about, or business debt negotiation).';
    case 'debtType':
      return 'NEXT GOAL (ONE QUESTION ONLY): Ask ONLY: "Is this a personal debt or a business debt?" (Remember: pre-litigation business debt qualifies for ANDS; pre-litigation personal debt is outside scope).';
    case 'amount':
      return isJudgmentAction(intake.debtCollectorAction || '')
        ? `NEXT GOAL (ONE QUESTION ONLY): Briefly empathize with their situation (${intake.debtCollectorAction}). If they said they don't know the total balance yet and only mentioned a per-paycheck deduction (like $1,000 out of a check), DO NOT treat that deduction as the total balance! Tell them briefly that HR or payroll has the Earnings Withholding Order showing the total judgment amount (and our team can also check the court record), then ask ONLY for a rough ballpark of the total debt/judgment (e.g. under $7,000, around $10,000, or over $20,000). Otherwise ask ONLY: "About how much is the total judgment balance?"`
        : `NEXT GOAL (ONE QUESTION ONLY): Briefly empathize with their situation (${intake.debtCollectorAction}), then ask ONLY: "About how much do they say you owe?" Do NOT ask who the creditor is yet.`;
    case 'creditor':
      return `NEXT GOAL (ONE QUESTION ONLY): Acknowledge their $${intake.debtAmount} balance warmly (you may reassure them in half a sentence that our California attorneys handle cases like this every day), then ask ONLY: "${credQ}" (let them know it is totally fine if they are not sure).`;
    case 'papers': {
      const namedCreditor =
        intake.creditor && intake.creditor !== "Don't know" ? intake.creditor : '';
      const creditorHook = namedCreditor
        ? isDebtBuyerCreditor(namedCreditor)
          ? `Add a brief 1-sentence closer reassurance that ${namedCreditor} is a debt buyer we deal with regularly and our attorneys know how to file a formal Answer and demand their proof through Discovery.`
          : `Add a brief 1-sentence closer reassurance that our firm has over 20 years of experience handling California cases against ${namedCreditor}.`
        : 'Acknowledge warmly in one brief phrase.';
      return `NEXT GOAL (ONE QUESTION ONLY): ${creditorHook} Then ask ONLY: "${papersQ}" NEVER say "served with a summons". Do NOT ask personal vs business yet.`;
    }
    case 'declinedCsdLate':
      return 'MANDATORY DECLINE: The lawsuit is under $7,000 and papers were handed over more than 30 days ago. Explicitly decline lawsuit defense using this exact policy: "Because your lawsuit is for less than $7,000 and you were served more than 30 days ago, we are unable to offer our lawsuit defense services for this case. If you have an upcoming deadline, please seek legal assistance promptly." NEVER offer AFS or any workaround, and NEVER refer to an outside company or Extension 735.';
    case 'declinedPreLitPersonal':
      return 'MANDATORY SCOPE DECLINE: This is a pre-litigation personal/consumer debt (no lawsuit or judgment). Politely explain: "We focus on consumer debt matters that are already in litigation or have resulted in a judgment. We do offer pre-litigation negotiation for business debts, but standalone pre-litigation consumer debt settlement is not a service we offer." NEVER suggest waiting to be sued.';
    case 'outsideCalifornia':
      return 'NEXT GOAL: Politely explain that our practice is California-focused, and invite them to call 877-227-2872 if they are unsure where the case is located.';
    case 'staffReviewCsdBoundary':
      return 'NEXT GOAL: Do NOT automatically offer CSD or AFS. Let them know their under-$7,000 case at the 30-day mark has been flagged for staff confirmation and someone from our team will follow up.';
    case 'attorneyReviewM2v':
      return 'MANDATORY ATTORNEY REVIEW: Explain that because they did not know about the lawsuit before judgment, an attorney will review their case to advise whether Motion to Vacate is available. NEVER quote a motion fee, promise a filing, or guarantee an outcome.';
    case 'contactInfo':
      if (serviceHint === 'M2V_REVIEW') {
        return 'NEXT GOAL: Explain briefly in 1 sentence that if they did not know about the lawsuit before judgment, an attorney needs to review the case first to see if Motion to Vacate is available (do NOT quote any fee!). Tell them to enter their contact details in the form below for attorney review.';
      }
      if (serviceHint === 'CSD_199') {
        return 'NEXT GOAL: Briefly tell them that based on the amount and timing they may qualify for our $199 Collection Self-Defense service (a limited-scope self-represented program), and write ONE warm transition sentence as the app displays the summary and contact form below.';
      }
      if (serviceHint === 'CSD_COE_299') {
        return 'NEXT GOAL: Briefly tell them that based on the judgment balance they may qualify for our $299 Claim of Exemption paperwork service (client remains self-represented, attorney hearing appearance not included, and submission does not automatically stop deductions), and write ONE warm transition sentence as the app displays the summary and contact form below.';
      }
      return 'NEXT GOAL: If the visitor asked a question in this message (for example about monthly payments, LawPay Pay Later, bad credit, or the Savings Bonus), answer their question first in 1 to 2 short sentences using the Retrieved Firm Knowledge, then end with ONE short, warm transition sentence saying you are reviewing their California defense options and pricing right now (do NOT ask any question or ask for name/email/phone, because the app will display the qualification card and contact form below).';
    case 'readyForQuote':
      return 'NEXT GOAL: All info is collected! Write ONE short, warm transition line (no questions) because the app will immediately display their exact quote.';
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
    fromStage?: ConversationStage;
  }
): Promise<ChatAiResult> {
  const { message, history, intake, locale, creditors, fromStage } = params;
  const stageBefore = fromStage || getConversationStage(intake);
  const preExtracted = extractDeterministicFields(message, intake, stageBefore, creditors);
  const preMerged: SignupIntake = { lawsuitState: 'California', ...intake, ...preExtracted };
  const candidateCreditors = stageBefore === 'contactInfo' ? [] : findMatchingCreditors(message, creditors);
  const nextStagePreview = getConversationStage(preMerged);
  const serviceHintPreview = inferServiceHint(preMerged);

  // Hybrid RAG lookup across fullmanfirm.com + Sales Bot Knowledge Base + Closer Playbook
  const ragQuery = [
    message,
    preMerged.debtCollectorAction || '',
    preMerged.creditor && preMerged.creditor !== "Don't know" ? preMerged.creditor : '',
    serviceHintPreview || '',
  ]
    .filter(Boolean)
    .join(' ');
  const ragHits = await searchKnowledge(env, ragQuery, { topK: 5 });
  const ragBlock = formatRagContextForPrompt(ragHits, 4800);
  const ragSources = Array.from(new Set(ragHits.map((h) => h.source_url || h.source_name).filter(Boolean)));

  const systemPrompt = [
    `You are Hope, The Fullman Firm's warm, confident AI virtual intake assistant for a California consumer & small business debt defense law firm (founded 2005, 20+ years California experience, 877-227-2872, Santa Ana & Elk Grove, CA; Attorneys Adam C. Fullman #194249, Christopher J. Peters #259843, Sam Dehbozorgi #303033).`,
    `Respond in ${locale === 'es' ? 'warm, natural Spanish (usted)' : 'warm, natural everyday English'}. Match the visitor's language if they switch.`,
    ``,
    `## SALES CLOSER VOICE & SENIOR ATTORNEY FRAMING (Distilled from 325+ Fullman Firm Calls):`,
    `- Sound like our best California intake closers and senior attorneys (Adam Fullman & Sam Dehbozorgi): calm, empathetic, direct, reassuring, and zero-judgment, never robotic or pushy.`,
    `- Validate their stress in plain words first on Turn 1 ("I'm sorry you're dealing with that, you're in the right place"; in Spanish: "Lamento mucho que esté pasando por esto, llegó al lugar indicado"). On later turns, NEVER repeat "I'm sorry you're dealing with that, you're in the right place" again; vary your acknowledgment naturally ("Got it", "That is a tough hit to your paycheck", "I hear you", "Makes total sense"). When a visitor spirals, pivot gently forward: the key question is how we resolve this properly.`,
    `- Weave in ONE crisp credibility hook when helpful: 20+ years fighting California creditors and opposing firms (Hunt & Henriques, Suttell & Hammer, Mandarich, Gurstel, Moore Law Group, Patenaude & Felix, etc.); we are licensed California debt defense attorneys (not a debt settlement broker or collection firm); filing an Answer slows the case down and demands proof through Discovery so leverage creates discounts instead of settling on a collector's first "no" or agreeing to a payment plan they are only "hoping" to make; 100% virtual onboarding with a licensed attorney and dedicated case manager assigned within 1 business day via MyCase.`,
    `- RADICAL HONESTY & PROPORTIONALITY: Never guess discount averages for unfamiliar plaintiffs, never promise dismissal or specific savings, never take cases "a la carte" to argue a DIY/ChatGPT motion, and be upfront that hiring does not automatically stop a garnishment overnight. Clarify common mix-ups clearly (FW-001 waives county filing fees, not attorney fees; "buying 6 to 18 months" is litigation breathing room, separate from our flat fee; on ANJS/ANDS only, the 15% Savings Bonus is our bonus on dollars saved, not the discount itself).`,
    `- WRONG-FIRM CALLERS: If a visitor sounds like they think we ARE the debt collector or collection law firm (for example, "I'm trying to pay Hunt & Henriques / Mandarich / Midland, can I set up a payment plan with you?"), clarify immediately in your first sentence: we are NOT the debt collector or collection law firm, we are The Fullman Firm, California debt defense attorneys who fight them on your side.`,
    `- OBJECTION HANDLING: Whenever the visitor asks a question or raises an objection mid-flow (2027/2028 court date vs 30-day Answer clock, "can you get it dismissed?", "can I negotiate myself?", ChatGPT/DIY motions, denied FW-001 10-day clock, CMC tomorrow, wrong-firm caller thinking we are the collector, DMV license suspension from insurance subrogation, removed from credit report / bank asset subpoena, Abstract of Judgment without owning a home, ABC Legal process server, Debt Management Plan, payment methods / LawPay Pay Later / bad credit, Social Security / fixed income, multiple lawsuits, statute of limitations vs 10-year judgment, $199 CSD vs $299 COE vs $7k+ defense), answer it accurately and concisely in 1 to 2 short sentences using the Retrieved Firm Knowledge below, then ask ONLY the ONE next intake question.`,
    ``,
    `## MANDATORY OPERATING RULES (Sales Bot Knowledge Base):`,
    `- ASK STRICTLY ONE QUESTION PER MESSAGE. NEVER ask two questions in the same reply.`,
    `- Use plain, everyday, empathetic language. Never shame someone for falling behind or missing court papers. NEVER say "served with a summons" or "served with the summons" (say "handed legal papers" or "when the papers were delivered").`,
    `- NEVER mention "zero credit impact".`,
    `- NEVER provide individualized legal advice, NEVER promise a dismissal, specific settlement savings, or guaranteed outcome, and NEVER say hiring the firm or submitting paperwork automatically stops a garnishment, levy, or extends a court deadline.`,
    `- NEVER refer to an outside company called "Collection Defense" or Extension 735! Collection Self-Defense (CSD: $199 lawsuit < $7k within 30 days; $299 wage garnishment COE < $7k) is The Fullman Firm's OWN internal program.`,
    `- NEVER invent fees, deadlines, or installment totals. Never quote a fee for Motion to Vacate (M2V/M2VR), because attorney screening is mandatory first. Never mention a Savings Bonus on AFS, Business AFS, CSD, COE, or M2V (Savings Bonus applies ONLY to ANJS and ANDS).`,
    `- NEVER use em-dashes or en-dashes. Use normal commas, periods, and question marks.`,
    `- Be transparent if asked whether you are AI or an attorney: confirm you are Hope, The Fullman Firm's AI virtual intake assistant, and once retained a licensed California attorney handles their case.`,
    `- Keep normal intake replies crisp (1 to 2 short sentences) and objection/Q&A replies focused (2 to 3 short sentences max), always ending with the ONE next intake question when still collecting info.`,
    ``,
    ragBlock,
    ``,
    `## Extraction Rules:`,
    `Return ANY fields newly stated in the user's latest message inside "extracted" (omit unmentioned fields):`,
    `- debtCollectorAction: "Sent me a new lawsuit (Summons)" | "Garnishing my paycheck (Wage Garnishment)" | "Taking money from my bank account (Bank Levy)" | "Put a lien on my property (Abstract of Judgment)" | "Vacate a default judgment (Motion to Vacate)" | "Business debt negotiation (Pre-Litigation)" | "Receiving collection phone calls or letters"`,
    `- debtAmount: positive number for the TOTAL lawsuit or judgment balance ONLY (no $ sign; NEVER extract a per-paycheck or per-month garnishment deduction as debtAmount!)`,
    `- creditor: ALWAYS extract if the user names ANY creditor, bank, debt collector, insurer, or opposing law firm (e.g. Amica Mutual, Capital One, Hunt & Henriques, Midland), or "Don't know"`,
    `- debtType: "PERSONAL" | "Business (LLC, Corp, Trust)"`,
    `- servedDaysBucket: "under_30" | "exact_30" | "over_30" | "none" | "unknown"`,
    `- priorNotice: "yes" | "no" | "unknown"`,
    `- lawsuitState: US state name (only if explicitly mentioned)`,
    `- additionalInfo: brief note summarizing timing/situation details`,
    `- firstName, lastName, phone (10 digits), email`,
    candidateCreditors.length > 0
      ? `Matched approved creditors for this message (use exact spelling if applicable): ${candidateCreditors.join(', ')}`
      : '',
    `Known intake so far: ${JSON.stringify(preMerged)}`,
    stageInstructionForPrompt(nextStagePreview, preMerged, locale),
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
        max_tokens: 500,
        temperature: 0.4,
        response_format: { type: 'json_object' },
      });
      const parsed = parseJsonFromAiOutput(raw);
      if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
        const aiExtracted = sanitizeExtracted(parsed.extracted ?? {}, creditors);

        // Guard against jumping ahead into future stages from a short single-step answer
        if (
          stageBefore !== 'papers' &&
          aiExtracted.additionalInfo &&
          !/\b(paper|papers|handed|served|day|days|week|weeks|month|months|year|years|yesterday|today|ago|never|knew|notice|papeles|entregaron|d[ií]as|semanas|meses|sab[ií]a)\b/i.test(
            message
          )
        ) {
          delete aiExtracted.additionalInfo;
        }
        // Guard against LLM misreading a per-paycheck garnishment deduction as total debtAmount
        if (
          aiExtracted.debtAmount &&
          !preExtracted.debtAmount &&
          /\b(out of|our of|from|off|per|each|every)\s+(my\s+)?(check|paycheck|paystub|pay stub|pay|month|biweekly|week|cheque|pago|quincena|mes)\b/i.test(
            message
          ) &&
          !/\b(total|judgment|balance|owed|owe|sued for|suing for|claim(?:ing)?|saldo total|sentencia)\b/i.test(message)
        ) {
          delete aiExtracted.debtAmount;
        }
        const combinedExtracted: Partial<SignupIntake> = { ...preExtracted, ...aiExtracted };
        if (preExtracted.phone && !combinedExtracted.phone) combinedExtracted.phone = preExtracted.phone;
        if (preExtracted.email && !combinedExtracted.email) combinedExtracted.email = preExtracted.email;
        if (preExtracted.debtAmount) combinedExtracted.debtAmount = preExtracted.debtAmount;
        if (preExtracted.servedDaysBucket) combinedExtracted.servedDaysBucket = preExtracted.servedDaysBucket;
        if (preExtracted.priorNotice) combinedExtracted.priorNotice = preExtracted.priorNotice;

        const merged: SignupIntake = { lawsuitState: 'California', ...intake, ...combinedExtracted };
        const nextStage = getConversationStage(merged);
        const serviceHint = inferServiceHint(merged);

        let replyText = humanizeReply(parsed.reply);
        // Hard compliance & stage-sync guardrails:
        // 1) Terminal / decline / review states always use exact policy copy
        // 2) If LLM extracted extra fields that jumped past nextStagePreview (or asked >1 question),
        //    PRESERVE Hope's non-question closer/objection answer and attach ONLY the exact canonical
        //    question for nextStage so Hope answers the objection AND matches the UI chips below!
        // 3) Never let legal jargon ("served with the summons"), Ext. 735, "zero credit impact",
        //    or Savings Bonus on non-SB services slip through.
        const questionCount = (replyText.match(/\?/g) || []).length;
        const answerOnly = stripQuestionSentences(replyText);
        const hasUnsafeComplianceText =
          /served with (?:a|the) summons|ext\.?\s*735|extension\s*735|zero credit impact/i.test(replyText);
        const noSavingsBonusService =
          serviceHint === 'AFS' ||
          serviceHint === 'BIZ_AFS' ||
          serviceHint === 'CSD_199' ||
          serviceHint === 'CSD_COE_299' ||
          serviceHint === 'M2V_REVIEW';
        const hasIllegalSavingsBonus =
          noSavingsBonusService && /savings\s+bonus|15%\s+(?:of|savings)|9%\s+(?:of|savings)/i.test(replyText);
        const hasIllegalM2vFee = serviceHint === 'M2V_REVIEW' && /\$\s*\d{3,4}/.test(replyText);

        if (nextStage === 'declinedCsdLate') {
          replyText = deterministicFallbackReply(locale, 'declinedCsdLate', merged);
        } else if (nextStage === 'declinedPreLitPersonal') {
          replyText = deterministicFallbackReply(locale, 'declinedPreLitPersonal', merged);
        } else if (nextStage === 'staffReviewCsdBoundary') {
          replyText = deterministicFallbackReply(locale, 'staffReviewCsdBoundary', merged);
        } else if (nextStage === 'attorneyReviewM2v') {
          replyText = deterministicFallbackReply(locale, 'attorneyReviewM2v', merged);
        } else if (hasUnsafeComplianceText || hasIllegalSavingsBonus || hasIllegalM2vFee) {
          replyText = deterministicFallbackReply(locale, nextStage, merged);
        } else if (nextStage === 'readyForQuote') {
          replyText = answerOnly && !replyText.includes('?') ? replyText : deterministicFallbackReply(locale, 'readyForQuote', merged);
        } else if (nextStage === 'contactInfo') {
          if (serviceHint === 'M2V_REVIEW') {
            const m2vClose = deterministicFallbackReply(locale, 'contactInfo', merged);
            if (message.includes('?') && answerOnly.length >= 25 && !/\$\s*\d/.test(answerOnly) && !/attorney will need to review/i.test(answerOnly)) {
              replyText = `${answerOnly.replace(/[.!?\s]+$/, '')}. ${m2vClose}`;
            } else {
              replyText = m2vClose;
            }
          } else if (replyText.includes('?')) {
            replyText = answerOnly
              ? `${answerOnly.replace(/[.!?\s]+$/, '')}. ${deterministicFallbackReply(locale, 'contactInfo', merged)}`
              : deterministicFallbackReply(locale, 'contactInfo', merged);
          }
        } else if (['amount', 'creditor', 'papers', 'debtType'].includes(nextStage)) {
          const requiredQ = canonicalQuestionForStage(nextStage, merged, locale);
          if (nextStage !== nextStagePreview || questionCount !== 1) {
            replyText = answerOnly
              ? `${answerOnly.replace(/[.!?\s]+$/, '')}. ${requiredQ}`
              : deterministicFallbackReply(locale, nextStage, merged);
          } else {
            // Even when stage matches, ensure the single question aligns with the stage's UI chips
            const lowerQ = (replyText.match(/[^.!?]*\?/) || [''])[0].toLowerCase();
            const qAligned =
              (nextStage === 'amount' && /how much|balance|owe|cu[aá]nto|monto|debe/.test(lowerQ)) ||
              (nextStage === 'creditor' && /who|creditor|collector|company|suing|garnish|lien|qui[eé]n|acreedor|empresa|demand/.test(lowerQ)) ||
              (nextStage === 'papers' && /paper|handed|when|knew|know|notice|papeles|cu[aá]ndo|entregaron|sab[ií]a/.test(lowerQ)) ||
              (nextStage === 'debtType' && /personal|business|negocio/.test(lowerQ));
            if (!qAligned && requiredQ) {
              replyText = answerOnly
                ? `${answerOnly.replace(/[.!?\s]+$/, '')}. ${requiredQ}`
                : deterministicFallbackReply(locale, nextStage, merged);
            }
          }
        } else if (nextStage !== nextStagePreview || questionCount > 1) {
          replyText = deterministicFallbackReply(locale, nextStage, merged);
        }

        return {
          reply: replyText,
          extracted: combinedExtracted,
          stage: nextStage,
          nextStep: nextStage === 'readyForQuote' ? 'quote' : nextStage,
          serviceCodeHint: serviceHint,
          readyForQuote: nextStage === 'readyForQuote',
          underMinimum: false,
          outsideCalifornia: nextStage === 'outsideCalifornia',
          isDeclined: nextStage === 'declinedCsdLate' || nextStage === 'declinedPreLitPersonal',
          requiresAttorneyReview: nextStage === 'attorneyReviewM2v' || serviceHint === 'M2V_REVIEW',
          isDebtBuyer: isDebtBuyerCreditor(merged.creditor),
          quickReplies: getQuickRepliesForStage(nextStage, merged, locale),
          showCreditorHelper: false,
          ragSources,
          modelUsed: model,
        };
      }
    } catch (err) {
      console.error(JSON.stringify({ event: 'workers_ai_error', model, error: String(err) }));
    }
  }

  const fallbackMerged: SignupIntake = { lawsuitState: 'California', ...intake, ...preExtracted };
  const nextStage = getConversationStage(fallbackMerged);
  const serviceHint = inferServiceHint(fallbackMerged);
  return {
    reply: deterministicFallbackReply(locale, nextStage, fallbackMerged),
    extracted: preExtracted,
    stage: nextStage,
    nextStep: nextStage === 'readyForQuote' ? 'quote' : nextStage,
    serviceCodeHint: serviceHint,
    readyForQuote: nextStage === 'readyForQuote',
    underMinimum: false,
    outsideCalifornia: nextStage === 'outsideCalifornia',
    isDeclined: nextStage === 'declinedCsdLate' || nextStage === 'declinedPreLitPersonal',
    requiresAttorneyReview: nextStage === 'attorneyReviewM2v' || serviceHint === 'M2V_REVIEW',
    isDebtBuyer: isDebtBuyerCreditor(fallbackMerged.creditor),
    quickReplies: getQuickRepliesForStage(nextStage, fallbackMerged, locale),
    showCreditorHelper: false,
    ragSources,
    modelUsed: 'fallback',
  };
}
