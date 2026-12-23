import type { Env, Locale, PriorNoticeStatus, ServedDaysBucket, ServiceCode, SignupIntake } from './types';
import {
  computeSavingsBonusForAnjsAnds,
  inferPriorNotice,
  inferServedDaysBucket,
  isJudgmentAction,
  isLawsuitAction,
  isPreLitigationAction,
  isValidEmail,
  isValidPhone,
  lookupAfsBaseFee,
  lookupAnjsAndsFee,
  normalizePhone,
} from './pricing';
import { formatRagContextForPrompt, searchKnowledge } from './rag';
import { callGeminiInteractionsJson } from './gemini';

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
  | 'permission'
  | 'california'
  | 'askName'
  | 'askPhone'
  | 'askEmail'
  | 'debtType'
  | 'amount'
  | 'docUpload'
  | 'creditor'
  | 'papers'
  | 'firmIntro'
  | 'solutionPitch'
  | 'painPoints'
  | 'feeFraming'
  | 'contactInfo'
  | 'readyForQuote'
  | 'unknownPlaintiffReview'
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
  unknownPlaintiff?: boolean;
  isDebtBuyer: boolean;
  quickReplies: QuickReplyChip[];
  showCreditorHelper: boolean;
  ragSources: string[];
  modelUsed: string;
}

const BUILTIN_KNOWN_CREDITORS = [
  'Midland Credit Management, Inc.',
  'Midland Funding, LLC',
  'Portfolio Recovery Associates, LLC',
  'LVNV Funding, LLC',
  'Resurgent Capital Services',
  'Cavalry SPV I, LLC',
  'Capital One Bank (USA), N.A.',
  'Citibank, N.A.',
  'American Express National Bank',
  'American Express',
  'Discover Bank',
  'JPMorgan Chase Bank, N.A.',
  'Chase Bank',
  'Bank of America, N.A.',
  'Wells Fargo Bank, N.A.',
  'Synchrony Bank',
  'Barclays Bank Delaware',
  'U.S. Bank National Association',
  'Jefferson Capital Systems, LLC',
  'Crown Asset Management, LLC',
  'Velocity Investments, LLC',
  'Unifund CCR, LLC',
  'Absolute Resolutions Investments, LLC',
  'Credit Corp Solutions, Inc.',
  'Credit One Bank, N.A.',
  'SoFi Bank, N.A.',
  'Upstart Network, Inc.',
  'LendingClub Bank',
  'Marcus by Goldman Sachs',
  'Goldman Sachs Bank USA',
  'Navy Federal Credit Union',
  'Ally Financial Inc.',
  'Ford Motor Credit Company',
  'Toyota Motor Credit Corporation',
  'Santander Consumer USA',
  'Westlake Financial Services',
  'Lobel Financial Corporation',
  'Consumer Portfolio Services, Inc.',
  'OneMain Financial',
  'Best Egg',
  'Prosper Marketplace',
  'Avant, LLC',
  'Affirm, Inc.',
  'PayPal Credit',
  'Comenity Bank',
  'Bread Financial',
  'First Premier Bank',
  'National Collegiate Student Loan Trust',
  'American Education Services',
  'OnDeck Capital',
  'National Funding, Inc.',
  'Kapitus Servicing',
  'Hunt & Henriques, LLP',
  'Mandarich Law Group, LLP',
  'Suttell & Hammer, APC',
  'Zwicker & Associates, P.C.',
  'The Moore Law Group, APC',
  'Patenaude & Felix, APC',
  'Gurstel Law Firm, P.C.',
  'Harris & Zide',
  'CIR Law Offices International',
  'Winn Law Group, APC',
  'Scott & Associates, P.C.',
  'Nelson & Kennard',
  'Rausch Sturm, LLP',
  'Reese Law Group',
  'Kenosian & Miele, LLP',
  'Gordon & Wong Law Group',
  'Pollack & Rosen',
  'Rory Clark, A Law Corporation',
  'Amica Mutual Insurance Company',
  'State Farm Mutual Automobile Insurance Company',
  'AAA / Interinsurance Exchange',
];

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
      if (servedBucket === 'under_30' || servedBucket === 'none') return 'CSD_199';
      return null;
    }
    if (amount !== null && amount >= minAmount) {
      return isBusiness ? 'BIZ_AFS' : 'AFS';
    }
    return null;
  }

  if (isJudgmentAction(action)) {
    if (amount !== null && amount > 1 && amount < minAmount && !intake.wantsFullJudgmentSettlement) {
      const al = action.toLowerCase();
      if (al.includes('wage garnishment') || al.includes('bank levy')) {
        return 'CSD_COE_299';
      }
      return 'CSD_BOUNDARY_30';
    }
    return 'ANJS';
  }

  return null;
}

/**
 * Strictly ONE question at a time following The Fullman Firm Sales Intake Script + Sales Bot Knowledge Base (§3, §9, §10, §14, §15):
 * 1. issue -> 2. permission (Reassurance & Permission to Qualify, unless visitor already jumped ahead with amount/contact)
 * 3. Qualification (amount, creditor, papers/priorNotice, debtType) with mandatory §3.4 / §9 / §10 gates
 * 4. solutionPitch (Explain Problem & TFF Solution + Debt-Buyer Authority Moment) BEFORE pricing or contact!
 * 5. feeFraming (Explain Flat Fee, Value Framing "we actually fight", Savings Bonus ONLY on ANJS/ANDS, & Overcome Concerns)
 *    [Skipped on M2V_REVIEW & CSD_BOUNDARY_30 where no fee is quoted before attorney/staff review]
 * 6. contactInfo (Scales of Justice intermission -> Qualification + 9-Bullet Scope + Contact Capture) -> 7. readyForQuote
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
  const hasFirstName = Boolean(intake.firstName && intake.firstName.trim().length >= 1);
  const hasName = hasFirstName;
  const hasPhone = Boolean(intake.phone && isValidPhone(intake.phone));
  const hasEmail = Boolean(intake.email && isValidEmail(intake.email));
  const hasContact = hasName && hasPhone && hasEmail;

  // Immediate decline check for pre-litigation personal debt if already clearly stated
  if (
    isPreLitigationAction(action) &&
    !action.toLowerCase().includes('business debt negotiation') &&
    intake.debtType &&
    intake.debtType.toLowerCase() === 'personal'
  ) {
    return 'declinedPreLitPersonal';
  }

  // Mandatory California eligibility gate: strictly "I'm in California" vs "I'm outside of California"
  // Note: do NOT treat pre-seeded `hasCreditor` alone as skipping the California residency check.
  const hasLaterProgress = Boolean(
    hasFirstName || hasDetails || intake.docUploadPrompted || intake.feeExplained || hasContact
  );
  if (!intake.californiaConfirmed && !hasLaterProgress) {
    return 'california';
  }

  // Early contact collection: Name -> Phone -> Email (no duplicate contact prompts later)
  if (!hasFirstName) {
    return 'askName';
  }
  if (!hasPhone) {
    return 'askPhone';
  }
  if (!hasEmail) {
    return 'askEmail';
  }

  // Stop immediately if user entered an unrecognized plaintiff so staff can follow up
  if (intake.unknownPlaintiff) {
    return 'unknownPlaintiffReview';
  }

  // Branch A: Pre-litigation (no lawsuit or judgment yet) -> personal vs business FIRST per §3.4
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
    if (!intake.docUploadPrompted && !intake.docUploaded) return 'docUpload';
    if (!hasCreditor) return 'creditor';
    if (!intake.feeExplained) return 'feeFraming';
    return 'readyForQuote';
  }

  // Branch B: Pending Lawsuit (Summons & Complaint)
  if (isLawsuitAction(action)) {
    if (!hasAmount) return 'amount';
    if (!intake.docUploadPrompted && !intake.docUploaded) return 'docUpload';
    if (!hasCreditor) return 'creditor';

    // Mandatory §9 CSD gate for lawsuits strictly below $7,000
    if (amount < minAmount) {
      if (!hasDetails || (servedBucket === 'unknown' && !intake.servedDateUnsurePrompted)) return 'papers';
      if (servedBucket === 'over_30') return 'declinedCsdLate';
      if (servedBucket === 'exact_30' || servedBucket === 'unknown') {
        return 'staffReviewCsdBoundary';
      }
      if (!intake.debtType) return 'debtType';
      if (!intake.feeExplained) return 'feeFraming';
      return 'readyForQuote';
    }

    // Standard AFS ($7,000+)
    if (!hasDetails || (servedBucket === 'unknown' && !intake.servedDateUnsurePrompted)) return 'papers';
    if (!intake.debtType) return 'debtType';
    if (!intake.feeExplained) return 'feeFraming';
    return 'readyForQuote';
  }

  // Branch C: Existing Judgment (Wage Garnishment, Bank Levy, Property Lien, or Motion to Vacate)
  if (!hasAmount) return 'amount';
  if (!intake.docUploadPrompted && !intake.docUploaded) return 'docUpload';
  if (!hasCreditor) return 'creditor';
  if (!hasDetails && priorNotice === 'unknown') return 'papers';

  // If no prior notice or explicit Motion to Vacate -> mandatory Attorney Review (NO fee framing!)
  if (action.toLowerCase().includes('vacate') || priorNotice === 'no') {
    return 'attorneyReviewM2v';
  }

  // Under-$7,000 Judgments -> Collection Self-Defense (CSD) path!
  if (amount < minAmount && !intake.wantsFullJudgmentSettlement) {
    const al = action.toLowerCase();
    if (al.includes('wage garnishment') || al.includes('bank levy')) {
      if (!intake.feeExplained) return 'feeFraming';
      return 'readyForQuote';
    }
    return 'staffReviewCsdBoundary';
  }

  if (!intake.debtType) return 'debtType';
  if (!intake.feeExplained) return 'feeFraming';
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
        value: isEs ? 'Me están demandando por una deuda' : "I'm being sued over a debt",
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

  if (stage === 'permission') {
    return [
      {
        label: isEs ? 'Sí' : 'Yes',
        value: isEs ? 'Sí' : 'Yes',
        patch: { permissionConfirmed: true },
      },
      {
        label: isEs ? 'Tengo una pregunta primero' : 'I have a question first',
        value: isEs ? 'Tengo una pregunta primero' : 'I have a quick question first',
      },
    ];
  }

  if (stage === 'california') {
    return [
      {
        label: isEs ? 'Estoy en California' : "I'm in California",
        value: isEs ? 'Estoy en California' : "I'm in California",
        patch: { californiaConfirmed: true, lawsuitState: 'California' },
      },
      {
        label: isEs ? 'Estoy fuera de California' : "I'm outside of California",
        value: isEs ? 'Estoy fuera de California' : "I'm outside of California",
        patch: { lawsuitState: 'Outside California' },
      },
    ];
  }

  if (stage === 'amount') {
    // Free-text input only (estimates & best guesses are fine)
    return [];
  }

  if (stage === 'docUpload') {
    return [
      {
        label: isEs ? 'No tengo los documentos a la mano, continuar' : "I don't have them handy, continue",
        value: isEs ? 'Continuar sin subir documentos' : 'Continue without documents',
        patch: { docUploadPrompted: true },
      },
    ];
  }

  if (stage === 'creditor') {
    // Free-text with live typeahead suggestions only (no preset list)
    return [];
  }

  if (stage === 'papers') {
    if (isJudgmentAction(intake.debtCollectorAction || '')) {
      return [
        {
          label: isEs ? 'Sí' : 'Yes',
          value: isEs ? 'Sí, sabía de la demanda' : 'Yes, I knew about the lawsuit',
          patch: {
            priorNotice: 'yes',
            additionalInfo: 'Knew about the lawsuit before judgment was entered',
          },
        },
        {
          label: 'No',
          value: isEs ? 'No, nunca supe de la demanda' : 'No, I never knew about the lawsuit',
          patch: {
            priorNotice: 'no',
            additionalInfo: 'Did not know about the lawsuit before judgment was entered',
          },
        },
        {
          label: isEs ? 'No estoy seguro/a' : 'Not sure',
          value: isEs ? 'No estoy seguro/a' : 'I am not sure',
          patch: {
            priorNotice: 'unknown',
            additionalInfo: 'Not sure if notified before judgment was entered',
          },
        },
      ];
    }

    if (intake.servedDateUnsurePrompted) {
      return [
        {
          label: isEs ? 'Aproximadamente hace menos de 30 días' : 'Roughly under 30 days ago',
          value: isEs ? 'Aproximadamente hace menos de 30 días' : 'Roughly under 30 days ago',
          patch: {
            servedDaysBucket: 'under_30',
            additionalInfo: 'Estimated legal papers delivered less than 30 days ago',
          },
        },
        {
          label: isEs ? 'Hace unos 30 días' : 'About 30 days ago',
          value: isEs ? 'Hace unos 30 días' : 'About 30 days ago',
          patch: {
            servedDaysBucket: 'exact_30',
            additionalInfo: 'Estimated legal papers delivered about 30 days ago',
          },
        },
        {
          label: isEs ? 'Hace más de 30 días' : 'More than 30 days ago',
          value: isEs ? 'Hace más de 30 días' : 'More than 30 days ago',
          patch: {
            servedDaysBucket: 'over_30',
            additionalInfo: 'Estimated legal papers delivered more than 30 days ago',
          },
        },
        {
          label: isEs ? 'Todavía no me han entregado papeles' : 'No papers handed over yet',
          value: isEs ? 'Todavía no me han entregado papeles' : 'No legal papers handed over yet',
          patch: {
            servedDaysBucket: 'none',
            additionalInfo: 'No legal papers handed over yet',
          },
        },
        {
          label: isEs ? 'Sigo sin estar seguro/a' : 'Still not sure',
          value: isEs ? 'Sigo sin estar seguro/a' : 'Still not sure',
          patch: {
            servedDaysBucket: 'unknown',
            servedDateUnsurePrompted: true,
            additionalInfo: 'Unsure when legal papers were handed over',
          },
        },
      ];
    }

    return [
      {
        label: isEs ? 'No estoy seguro/a de la fecha' : "I'm not sure of the date",
        value: isEs ? 'No estoy seguro de la fecha' : "I'm not sure of the date",
        patch: { servedDateUnsurePrompted: true },
      },
      {
        label: isEs ? 'Todavía no me entregan papeles' : 'No papers handed over yet',
        value: isEs ? 'Todavía no me entregan papeles' : 'No legal papers handed over yet',
        patch: {
          servedDaysBucket: 'none',
          additionalInfo: 'No legal papers handed over yet',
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

  if (stage === 'firmIntro') {
    return [
      {
        label: isEs ? 'Sí' : 'Yes',
        value: isEs ? 'Sí' : 'Yes',
        patch: { firmIntroShown: true },
      },
      {
        label: isEs ? 'No, vamos a inscribirme' : "No, let's get signed up",
        value: isEs ? 'No, vamos a inscribirme' : "No, let's get signed up",
        patch: { firmIntroShown: true, solutionExplained: true, feeExplained: true },
      },
    ];
  }

  if (stage === 'solutionPitch') {
    return [
      {
        label: isEs ? 'Sí, tiene sentido' : 'Yes, makes sense',
        value: isEs ? 'Sí, tiene sentido' : 'Yes, makes sense',
        patch: { solutionExplained: true },
      },
      {
        label: isEs ? 'No, tengo una pregunta' : 'No, I have a question',
        value: isEs ? 'Tengo una pregunta' : 'I have a quick question',
      },
    ];
  }

  if (stage === 'painPoints') {
    return [
      {
        label: isEs ? 'Que embarguen mi cheque de pago' : 'My paychecks being garnished',
        value: isEs ? 'Que embarguen mi cheque de pago' : 'My paychecks being garnished',
        patch: { painPoint: 'Wage garnishment (paycheck protection)' },
      },
      {
        label: isEs ? 'Un gravamen en mi casa' : 'A lien on my home',
        value: isEs ? 'Un gravamen en mi casa' : 'A lien on my home',
        patch: { painPoint: 'Property lien (protecting my home)' },
      },
      {
        label: isEs ? 'Que tomen dinero de mi cuenta bancaria' : 'Money taken out of my bank account',
        value: isEs ? 'Que tomen dinero de mi cuenta bancaria' : 'Money taken out of my bank account',
        patch: { painPoint: 'Bank levy (protecting my bank account)' },
      },
      {
        label: isEs
          ? 'El estrés, tiempo y energía de lidiar con una demanda'
          : 'The stress, time, and energy of dealing with a lawsuit',
        value: isEs
          ? 'El estrés, tiempo y energía de lidiar con una demanda'
          : 'The stress, time, and energy of dealing with a lawsuit',
        patch: { painPoint: 'Stress, time, and energy of dealing with a lawsuit' },
      },
      {
        label: isEs ? 'Todas las anteriores' : 'All of the above',
        value: isEs ? 'Todas las anteriores' : 'All of the above',
        patch: { painPoint: 'All of the above (paycheck, home, bank account, and lawsuit stress)' },
      },
    ];
  }

  if (stage === 'feeFraming') {
    return [
      {
        label: isEs ? 'Sí, protéjanme' : 'Yes, protect me',
        value: isEs ? 'Sí, protéjanme' : 'Yes, protect me',
        patch: { feeExplained: true },
      },
      {
        label: isEs ? 'Tengo una pregunta' : 'I have a question',
        value: isEs ? 'Tengo una pregunta' : 'I have a quick question',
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

function getAllKnownCreditors(creditors: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const c of [...creditors, ...BUILTIN_KNOWN_CREDITORS]) {
    const clean = (c || '').trim();
    const k = clean.toLowerCase();
    if (clean && !seen.has(k)) {
      seen.add(k);
      merged.push(clean);
    }
  }
  return merged;
}

export function findMatchingCreditors(message: string, creditors: string[]): string[] {
  const allKnown = getAllKnownCreditors(creditors);
  const lower = message.toLowerCase();
  const normalizedMsg = ` ${lower.replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const exactMatches: string[] = [];
  const partialMatches: string[] = [];

  for (const c of allKnown) {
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

type FrontDeskTriageKind =
  | 'existing_client'
  | 'irs_ftb_tax'
  | 'family_law'
  | 'pro_bono_free'
  | 'plaintiff_collecting'
  | 'bankruptcy_only'
  | 'wrong_firm'
  | 'small_claims'
  | 'eviction_ud'
  | 'wrongful_repo_only'
  | 'legal_insurance'
  | 'out_of_scope_other';

function detectFrontDeskTriage(
  message: string,
  intake: SignupIntake,
  stageBefore: ConversationStage
): FrontDeskTriageKind | null {
  const lower = message.trim().toLowerCase();
  if (!lower) return null;

  // Existing clients can speak up at any stage
  if (
    /\b(i'?m|i am|we are|already)\s+(an?\s+)?(existing|current)\s+client\b|\b(mycase|my case portal|my case manager|already hired (you|your firm)|paid my retainer|change my payment date|docusign.*maiden|ya soy cliente|cliente actual|mi administrador de caso)\b/i.test(
      lower
    )
  ) {
    return 'existing_client';
  }

  // IRS / FTB tax levies & tax garnishments are always out of scope
  if (
    /\b(irs|ftb|franchise tax board|state tax levy|tax levy|tax lien|tax garnish|back taxes|embargo.*impuestos)\b/i.test(
      lower
    )
  ) {
    return 'irs_ftb_tax';
  }

  // Family law (divorce, custody, child/spousal support) is always out of scope
  if (
    /\b(family law|divorce|child custody|child support|spousal support|alimony|manutenci[oó]n|divorcio|derecho familiar)\b/i.test(
      lower
    )
  ) {
    return 'family_law';
  }

  // Only intercept the remaining front-desk triage patterns before an active intake action is locked in
  if (intake.debtCollectorAction && stageBefore !== 'issue') {
    return null;
  }

  // Pro bono / free nonprofit / government lawyer requests
  if (
    /\b(pro bono|nonprofit lawyer|non-profit lawyer|free (government )?lawyer|public defender|abogado gratuito|abogado gratis|sin fines de lucro)\b/i.test(
      lower
    )
  ) {
    return 'pro_bono_free';
  }

  const mentionsActiveDefenseMatter =
    /\b(being sued|sued me|suing me|got sued|lawsuit|summons|wage garnishment|garnish(?:ed|ing)?|paycheck|wages|taking money|bank levy|levied|froze my bank|abstract of judgment|default judgment|judgment|property lien|deficiency lawsuit|me est[aá]n demandando|me demandaron|demanda|sentencia|gravamen|embargo de salario|embargo bancario)\b/i.test(
      lower
    );

  // Wrong-firm callers who think we ARE the debt collector or traffic-ticket collections
  if (
    /\b(are you|is this|trying to reach|looking for|calling for|thought (this|you) (was|were)|affiliated with)\s+(lvnv|midland|portfolio recovery|portfolio|mandarich|hunt\s*(&|and)?\s*henriques|gurstel|suttell|patenaude|winn law|jefferson capital|scott\s*(&|and)?\s*associates|moore law|cavalry|qualia|cps|consumer portfolio|velocity investments|zwicker|mcdowell|macdowell|best service company|global debt consolidation)\b|\b(pay my (bill|debt|ticket) (with|to) you|traffic ticket|parking ticket|referred to you guys.*ticket|you'?re on my credit report)\b/i.test(
      lower
    )
  ) {
    return 'wrong_firm';
  }

  // Plaintiff / creditor trying to collect a debt or place a lien on someone else
  if (
    /\b(owes me|owe me|collect (a|on a|my) (debt|judgment|money)|enforce (a|my) judgment|won a (small claims|judgment|case)|labor (board|department) (award|case|hearing)|unpaid invoice.*collect|collect.*invoice|place a lien|put a lien on (a|someone|their|his|her)|me debe\b|le prest[eé])\b/i.test(
      lower
    )
  ) {
    return 'plaintiff_collecting';
  }

  // Small Claims Court
  if (/\b(small claims|reclamos menores)\b/i.test(lower)) {
    return 'small_claims';
  }

  // Eviction / Unlawful Detainer
  if (/\b(eviction|unlawful detainer|evicting|being evicted|desalojo)\b/i.test(lower)) {
    return 'eviction_ud';
  }

  // MetLife / ARAG / LegalShield legal insurance
  if (/\b(metlife|arag\b|legalshield|legal insurance|legal plan|prepaid legal)\b/i.test(lower) && !mentionsActiveDefenseMatter) {
    return 'legal_insurance';
  }

  // Bankruptcy-only inquiry (no active lawsuit/garnishment/levy mentioned yet)
  if (
    /\b(bankruptcy|bancarrota|chapter\s*7|chapter\s*11|chapter\s*13|bk\s*7|bk\s*11|bk\s*13|cap[ií]tulo\s*7|cap[ií]tulo\s*13)\b/i.test(
      lower
    ) &&
    !mentionsActiveDefenseMatter
  ) {
    return 'bankruptcy_only';
  }

  // Wrongful / illegal vehicle repossession or dealership / GAP insurance dispute without a deficiency lawsuit
  if (
    /\b(wrongful (car )?repo|illegal (car )?repo|unlawful (car )?repo|breach of peace|gap insurance|auto fraud|dealership took|repo(ssessed|ssession)?)\b/i.test(
      lower
    ) &&
    !mentionsActiveDefenseMatter
  ) {
    return 'wrongful_repo_only';
  }

  // Other clear out-of-scope affirmative plaintiff / real-estate / SBA / credit-repair matters
  if (
    /\b(i want to sue|can i sue|sue my bank|sue (venmo|chase|amex|contractor|dealer|dentist|landlord)|solar panel|paneles solares|restraining order|defamation|dog bite|personal injury|wrongful tow|wrongful termination|fastrak|beyond finance|mortgage (loan )?(modification|history|error)|foreclosure|quiet title|heloc|mechanic'?s? lien|ucc lien|sba loan|credit repair|remove.*from my credit report|seal (my|the|an old) (court )?record|rule 3\.740|debt validation letter)\b/i.test(
      lower
    ) &&
    !mentionsActiveDefenseMatter
  ) {
    return 'out_of_scope_other';
  }

  return null;
}

function buildFrontDeskTriageReply(kind: FrontDeskTriageKind, locale: Locale): string {
  const isEs = locale === 'es';
  if (isEs) {
    switch (kind) {
      case 'existing_client':
        return '¡Bienvenido de nuevo a The Fullman Firm! Como soy la asistente virtual de admisión para casos nuevos, no tengo acceso a expedientes activos, mensajes de MyCase ni fechas de pago. La forma más rápida de comunicarse con su abogado o administrador de caso es enviar un mensaje en su portal de MyCase o llamar a nuestra oficina principal al 877-227-2872 (lunes a viernes de 9:00 AM a 5:00 PM hora del Pacífico).';
      case 'irs_ftb_tax':
        return 'Nuestro despacho defiende demandas y sentencias de acreedores privados y comerciales en California, por lo que no manejamos embargos ni gravámenes fiscales del IRS ni del Franchise Tax Board (FTB). Le recomendamos contactar al colegio de abogados de su condado para conectarse con un abogado fiscal en California.';
      case 'family_law':
        return 'Nuestro despacho se especializa exclusivamente en defensa contra demandas y sentencias de cobro de deudas en California, por lo que no manejamos casos de derecho familiar como divorcio, custodia o manutención. Le recomendamos contactar al colegio de abogados de su condado para conectarse con un abogado de derecho familiar.';
      case 'pro_bono_free':
        return 'Para ser totalmente transparentes, The Fullman Firm es un despacho privado de abogados en California y no ofrecemos representación gratuita ni pro bono. Ofrecemos tarifas fijas accesibles con planes de pago y LawPay Pay Later (además de nuestros programas de $199 y $299 para casos menores de $7,000 que califiquen). Si necesita asistencia legal civil gratuita, le recomendamos contactar a la sociedad de asistencia legal local o al colegio de abogados de su condado.';
      case 'plaintiff_collecting':
        return 'Somos abogados estrictamente del lado de la defensa: representamos a personas y negocios que están siendo demandados por acreedores o enfrentan una sentencia, por lo que no cobramos deudas ni colocamos gravámenes para demandantes. Le recomendamos comunicarse con el colegio de abogados de su condado para que le refieran con un abogado de cobros o litigio civil.';
      case 'bankruptcy_only':
        return 'Para ser totalmente claros desde el principio, nosotros no hacemos bancarrota (Capítulo 7, 11 o 13). Si desea declararse en bancarrota, el colegio de abogados de su condado puede conectarle con un abogado de bancarrota en California. Sin embargo, si tiene una demanda por deuda, embargo de salario o sentencia en California y quiere ver si defenderla o negociarla es una mejor alternativa, ¿qué situación está enfrentando hoy?';
      case 'wrong_firm':
        return 'Para aclararlo de inmediato, nosotros NO somos ese cobrador de deudas, despacho de cobranza ni oficina de multas de tránsito. Somos The Fullman Firm, abogados de defensa de deudas en California que defendemos a los consumidores contra esos cobradores. Si ellos ya lo demandaron o le están embargando en California y quiere abogados de su lado, ¿qué situación está enfrentando hoy?';
      case 'small_claims':
        return 'Nuestro despacho se enfoca en demandas civiles y sentencias de la Corte Superior de California, no en casos de la Corte de Reclamos Menores (Small Claims). Le recomendamos comunicarse con el colegio de abogados de su condado o con el asesor gratuito de Reclamos Menores de su condado.';
      case 'eviction_ud':
        return 'No manejamos desalojos (Unlawful Detainer) ni disputas entre inquilinos y propietarios. Le recomendamos contactar al colegio de abogados de su condado o a los servicios de asistencia legal local para encontrar un abogado de derechos de inquilinos.';
      case 'wrongful_repo_only':
        return 'No manejamos reclamos por embargo vehicular indebido ni disputas con concesionarios antes de una demanda; el colegio de abogados de su condado puede orientarle con un abogado de derechos del consumidor o fraude automotriz. Sin embargo, si el prestamista vende el vehículo y presenta una demanda en California por el saldo restante, contáctenos de inmediato porque sí defendemos demandas por deudas en California.';
      case 'legal_insurance':
        return 'No participamos en planes de seguro legal como MetLife Legal Plans, ARAG o LegalShield. En su lugar, ofrecemos tarifas fijas transparentes (sin cobros por hora), planes de pago del despacho y pagos mensuales a través de LawPay Pay Later. ¿En qué asunto de deuda o demanda en California podemos ayudarle hoy?';
      case 'out_of_scope_other':
        return 'Nuestro despacho se dedica específicamente a defender demandas de cobro de deudas y sentencias en California (y negociación de deudas comerciales vencidas), por lo que no manejamos ese tipo de asunto ni reparación de crédito o demandas contra terceros. El colegio de abogados de su condado puede conectarle con un abogado especializado en esa área.';
    }
  }

  switch (kind) {
    case 'existing_client':
      return 'Welcome back to The Fullman Firm! Because I am the new-client intake assistant, I do not have access to active client files, MyCase messages, billing dates, or DocuSign agreements. The fastest way to reach your assigned attorney and case manager is to message your team inside your MyCase client portal or call our main office at 877-227-2872 (Monday through Friday, 9:00 AM to 5:00 PM Pacific).';
    case 'irs_ftb_tax':
      return 'Our firm defends private consumer and commercial creditor lawsuits and judgments in California, so we do not handle IRS or California Franchise Tax Board (FTB) tax levies, tax liens, or tax wage garnishments. We recommend contacting your local County Bar Association to connect with a California tax attorney.';
    case 'family_law':
      return 'Our firm specializes specifically in defending California debt collection lawsuits and judgments, so we do not handle family law matters such as divorce, custody, or child or spousal support. We recommend contacting your local County Bar Association to connect with a family law attorney.';
    case 'pro_bono_free':
      return 'To be transparent upfront, The Fullman Firm is a private California law firm and we do not provide pro bono or free legal representation. We do offer clear flat fees with payment plans and LawPay Pay Later monthly options (as well as $199 and $299 programs for qualifying under-$7,000 cases). If you need free civil legal assistance, we recommend reaching out to your local legal aid society or local County Bar Association.';
    case 'plaintiff_collecting':
      return 'We are strictly on the defense side: we represent consumers and businesses who are being sued by creditors or facing a judgment, so we do not collect debts, sue borrowers, or place liens on behalf of plaintiffs. Your local County Bar Association can refer you to a creditor-side collections or civil litigation attorney.';
    case 'bankruptcy_only':
      return 'To be clear right up front, we do not file bankruptcies (Chapter 7, 11, or 13). If you specifically want to file bankruptcy, your local County Bar Association can connect you with a California bankruptcy attorney. However, if you have an active California debt lawsuit, wage garnishment, bank levy, or judgment and want to explore defending or settling it as an alternative, what are you dealing with today?';
    case 'wrong_firm':
      return 'Just to clarify right away, we are NOT that debt collector, collection law firm, or traffic-ticket office. We are The Fullman Firm, California debt defense attorneys who defend consumers against debt collectors. If you are trying to pay them directly, please use the phone number on their notice, or if they have sued or garnished you in California and you want defense attorneys on your side, what are you dealing with today?';
    case 'small_claims':
      return 'Our practice focuses on California Superior Court civil debt lawsuits and judgments rather than California Small Claims Court cases. We recommend contacting your local County Bar Association or your county Small Claims Advisor for guidance.';
    case 'eviction_ud':
      return 'We do not handle evictions (Unlawful Detainer) or landlord-tenant disputes. We recommend contacting your local County Bar Association or local legal aid society to connect with a tenant-rights attorney.';
    case 'wrongful_repo_only':
      return 'We do not handle pre-lawsuit wrongful vehicle repossession claims, dealership disputes, or GAP insurance claims; your local County Bar Association can help connect you with an auto-fraud or consumer-rights attorney for that. However, if the lender later auctions the vehicle and files a California deficiency lawsuit or obtains a judgment against you, reach right back out because defending California debt lawsuits and judgments is exactly what we do.';
    case 'legal_insurance':
      return 'We do not participate in MetLife Legal Plans, ARAG, LegalShield, or prepaid legal insurance networks. Instead, we offer transparent flat fees (no hourly charges), a 3-month firm payment plan starting with your first payment, and monthly financing through LawPay Pay Later. What California debt lawsuit or judgment issue are you dealing with today?';
    case 'out_of_scope_other':
      return 'Our firm focuses specifically on defending California debt collection lawsuits and judgments (plus pre-litigation business debt in default), so we do not handle affirmative lawsuits against third parties, mortgage/foreclosure disputes, SBA/UCC/mechanic liens, or standalone credit repair. Your local County Bar Association can connect you with an attorney who specializes in that area.';
  }
}

function extractDeterministicFields(
  message: string,
  intake: SignupIntake,
  currentStage: ConversationStage,
  creditors: string[],
  triageKind: FrontDeskTriageKind | null = null
): Partial<SignupIntake> {
  if (triageKind) {
    return {};
  }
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
    } else {
      const contextualNum = strippedPhones.match(
        /\b(?:suing(?:\s+me)?\s+for|sued(?:\s+me)?\s+for|owe(?:s|d|ing)?(?:\s+(?:about|around|roughly))?|for\s+(?:about\s+|around\s+|roughly\s+)?|balance\s+(?:of|is)|judgment\s+(?:of|for)|debt\s+(?:of|for)|claim(?:ing)?\s+(?:about\s+|around\s+)?|por|debo)\s+\$?\s*(\d{3,7}(?:,\d{3})?(?:\.\d{1,2})?)\b/i
      );
      const plainNum =
        contextualNum ||
        (currentStage === 'amount' ? strippedPhones.match(/\b(\d{3,7}(?:,\d{3})?(?:\.\d{1,2})?)\b/) : null);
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
  } else if (
    /\b(personal|consumer|my own|tarjeta personal|deuda personal)\b/i.test(lower) ||
    (currentStage === 'debtType' &&
      /\b(credit card|medical|car loan|auto loan|personal loan|just mine|mine|individual|tarjeta de cr[eé]dito|m[eé]dic[ao]|pr[eé]stamo personal)\b/i.test(
        lower
      ))
  ) {
    out.debtType = 'PERSONAL';
  }

  // 6. Service date & prior notice detection (with dynamic unsure follow-up on lawsuits)
  const saysUnsureAboutDate =
    /\b(not sure|don'?t know|dont know|no idea|unsure|can'?t remember|forgot|no s[eé]|no estoy seguro|no recuerdo)\b/i.test(
      lower
    );
  const inferredBucket = inferServedDaysBucket(trimmed);
  if (inferredBucket !== 'unknown') {
    out.servedDaysBucket = inferredBucket;
    if (currentStage === 'papers') {
      out.servedDateRaw = trimmed.slice(0, 120);
    }
  } else if (
    currentStage === 'papers' &&
    isLawsuitAction(intake.debtCollectorAction || '') &&
    /^(no|nope|nah|none|not yet|not that i know of|no recib[ií]|ninguno)\b/i.test(lower)
  ) {
    out.servedDaysBucket = 'none';
  } else if (
    currentStage === 'papers' &&
    isLawsuitAction(intake.debtCollectorAction || '') &&
    saysUnsureAboutDate
  ) {
    if (!intake.servedDateUnsurePrompted) {
      out.servedDateUnsurePrompted = true;
    } else {
      out.servedDaysBucket = 'unknown';
      out.additionalInfo = 'Unsure when legal papers were handed over';
    }
  }
  const explicitlyMentionsPriorNotice =
    /\b(never knew|didn'?t know|did not know|no notice|never served|knew about|aware of the lawsuit|sab[ií]a|nunca supe|no me notificaron)\b/i.test(
      lower
    );
  if (currentStage === 'papers' || (!intake.priorNotice && explicitlyMentionsPriorNotice)) {
    const inferredNotice = inferPriorNotice(trimmed);
    if (inferredNotice !== 'unknown') {
      out.priorNotice = inferredNotice;
    } else if (currentStage === 'papers' && isJudgmentAction(intake.debtCollectorAction || '')) {
      if (/^(no|nope|nah|never|not at all|no sabía|no sabia|nunca)\b/i.test(lower)) {
        out.priorNotice = 'no';
      } else if (/^(yes|yeah|yep|yup|yea|si|sí)\b/i.test(lower)) {
        out.priorNotice = 'yes';
      } else if (saysUnsureAboutDate) {
        out.priorNotice = 'unknown';
      }
    }
  }

  // 6b. Optional Document Upload step (right after Debt Amount)
  if (currentStage === 'docUpload') {
    if (
      !trimmed.includes('?') &&
      /\b(continue|skip|next|later|don'?t have|dont have|no documents|no papers|not handy|none|no|proceed|go ahead|continuar|sin documentos|no tengo|saltar|despu[eé]s|siguiente)\b/i.test(
        lower
      )
    ) {
      out.docUploadPrompted = true;
    }
  }

  // 7. Don't know creditor detection
  if (
    currentStage === 'creditor' &&
    /\b(don'?t know|dont know|not sure|no idea|forgot|can'?t remember|no s[eé]|no recuerdo)\b/i.test(lower)
  ) {
    out.creditor = "Don't know";
    out.unknownPlaintiff = false;
  }

  const looksLikePricingOrProcessQuestion =
    /\b(savings?\s*bonus|9\s*%|15\s*%|incentiv\w*|flat\s*fee|how\s+(?:does|do|are|much)|explain|tell\s+me\s+how|pay\s*later|monthly\s+payment|payment\s*plan|bono\s*por\s*ahorro|tarifa\s*fija|cu[aá]nto\s+cuesta|porcentaje)\b/i.test(
      lower
    );

  // 8. Approved creditor match — if unrecognized on creditor step, stop & flag for staff follow-up
  if (!out.creditor && !intake.creditor && currentStage !== 'contactInfo' && currentStage !== 'askName' && currentStage !== 'askPhone' && currentStage !== 'askEmail') {
    const matched = findMatchingCreditors(trimmed, creditors);
    if (matched.length === 1) {
      out.creditor = matched[0];
      out.unknownPlaintiff = false;
    } else if (matched.length > 1) {
      const normMsg = ` ${lower.replace(/[^a-z0-9]+/g, ' ').trim()} `;
      const exact = matched.find((c) => {
        const core = stripCorpSuffix(c);
        return core.length >= 4 && normMsg.includes(` ${core} `);
      });
      if (exact) {
        out.creditor = exact;
        out.unknownPlaintiff = false;
      } else if (currentStage === 'creditor') {
        out.creditor = matched[0];
        out.unknownPlaintiff = false;
      }
    } else if (
      currentStage === 'creditor' &&
      trimmed.length >= 2 &&
      trimmed.length <= 90 &&
      !trimmed.includes('?') &&
      !looksLikePricingOrProcessQuestion &&
      !/^(hi|hello|hey|yes|no|ok|okay)$/i.test(trimmed)
    ) {
      out.creditor = trimmed;
      out.unknownPlaintiff = true;
    }
  }

  // 9. California vs Non-California jurisdiction detection
  const mentionsCaliforniaLocation =
    /\b(california|cali|socal|norcal|bay area|los angeles|orange county|san diego|sacramento|san francisco|san jose|riverside|san bernardino|fresno|bakersfield|oakland|long beach|santa ana|anaheim|irvine|elk grove|alameda|contra costa|ventura|santa clara|san mateo|santa barbara|monterey|stockton|modesto|pasadena|glendale|torrance|pomona|chula vista|huntington beach|fontana|oxnard|oceanside|in ca\b|from ca\b)\b/i.test(
      lower
    );
  const negatesCalifornia =
    /\b(not in california|outside(?: of)? california|out of state|another state|different state|neither|don'?t live in california|do not live in california|never lived in california|no estoy en california|fuera de california|otro estado|ni uno)\b/i.test(
      lower
    );
  const NON_CA_ABBR_RE =
    /\b(al|ak|az|ar|co|ct|de|dc|fl|ga|hi|id|il|in|ia|ks|ky|la|me|md|ma|mi|mn|ms|mo|mt|ne|nv|nh|nj|nm|ny|nc|nd|oh|ok|or|pa|ri|sc|sd|tn|tx|ut|vt|va|wa|wv|wi|wy)\b/i;

  if (mentionsCaliforniaLocation && !negatesCalifornia) {
    out.californiaConfirmed = true;
    out.lawsuitState = 'California';
  } else if (negatesCalifornia) {
    out.lawsuitState = 'Outside California';
  } else {
    let matchedNonCa: string | null = null;
    for (const st of NON_CA_STATES) {
      const re =
        currentStage === 'california'
          ? new RegExp(`\\b${st}\\b`, 'i')
          : new RegExp(`\\b(in|from|live in|living in|moved to|filed in|based in|sued in|debt in|judgment in|state of|en|de|vivo en)\\s+${st}\\b`, 'i');
      if (re.test(lower)) {
        matchedNonCa = st.replace(/\b\w/g, (ch) => ch.toUpperCase());
        break;
      }
    }
    if (matchedNonCa) {
      out.lawsuitState = matchedNonCa;
    } else if (currentStage === 'california') {
      if (
        /^(no|nope|nah|neither|none|not in ca|no es en california)\b/i.test(lower) ||
        (NON_CA_ABBR_RE.test(lower) && !/\b(yes|yeah|yep|si|sí|ca|california|la)\b/i.test(lower))
      ) {
        out.lawsuitState = 'Outside California';
      } else if (
        /\b(yes|yeah|yea|yep|yup|ca|cali|california|both|i am|i do|i live here|here|originated|si|sí|claro|aqu[ií]|ambos)\b/i.test(
          lower
        ) &&
        !trimmed.includes('?')
      ) {
        out.californiaConfirmed = true;
        out.lawsuitState = 'California';
      }
    }
  }

  // 10. Papers / prior notice answer when on papers stage (unless we just triggered the unsure dynamic follow-up)
  const triggeredUnsureFollowup = Boolean(out.servedDateUnsurePrompted && !intake.servedDateUnsurePrompted);
  if (
    !intake.additionalInfo &&
    !triggeredUnsureFollowup &&
    ((currentStage === 'papers' && trimmed.length >= 2 && !trimmed.includes('?') && !looksLikePricingOrProcessQuestion) ||
      inferredBucket !== 'unknown')
  ) {
    out.additionalInfo = trimmed.length < 6 ? `Notice / timing: ${trimmed}` : trimmed.slice(0, 1500);
  }

  // 11. Consultative Sales Script progression flags (permission -> solutionPitch -> feeFraming)
  const hasAnyContact = Boolean(out.email || out.phone || (intake.email && intake.phone));
  const hasQualifyingData = Boolean(
    out.debtAmount ||
      out.creditor ||
      out.servedDaysBucket ||
      out.priorNotice ||
      out.debtType ||
      intake.debtAmount
  );
  const asksQuestion =
    trimmed.includes('?') ||
    looksLikePricingOrProcessQuestion ||
    /\b(i have a question|quick question|wait|hold on|what about|can i ask|tengo una pregunta|espera|una duda)\b/i.test(lower);
  const asksAboutPricingOrNext =
    /\b(pricing|price|cost|fee|fees|how much|next step|next steps|quote|options|ready|honorarios|precio|costo|tarifa|siguientes pasos|cotizaci[oó]n|listo)\b/i.test(
      lower
    );
  const isAffirmative =
    /\b(yes|yeah|yea|yep|yup|sure|ok|okay|alright|all right|of course|absolutely|definitely|please|cool|no problem|for sure|sounds good|makes sense|got it|understand|go ahead|let'?s (do|go|start|get started|proceed|see)|protect me|sign me up|fine|great|perfect|good|ready|proceed|next|show me|see my|si|sí|claro|por supuesto|adelante|empecemos|est[aá] bien|me parece|tiene sentido|entiendo|perfecto|listo|lista|dale|bueno|va|sale|sin problema|prot[eé]janme)\b/i.test(
      lower
    );
  const isDeclineOrSkip = isDeclineOrSkipMessage(lower);

  if (currentStage === 'issue' && (out.debtAmount || hasAnyContact)) {
    out.permissionConfirmed = true;
  } else if (currentStage === 'permission') {
    if (hasQualifyingData || hasAnyContact || (isAffirmative && !asksQuestion)) {
      out.permissionConfirmed = true;
    }
  } else if (currentStage === 'firmIntro') {
    const qMarkCount = (trimmed.match(/\?/g) || []).length;
    const wantsToMoveOn =
      /\b(walk me through|how you help|how your attorneys|how do you (help|handle)|tell me more|sounds good|go ahead|next|continue|cu[eé]nteme|c[oó]mo manejan|c[oó]mo pueden ayudar|adelante|siguiente)\b/i.test(
        lower
      );
    const asksSpecificFirmQuestion =
      /\b(i have a question|quick question|question about|tengo una pregunta|wait|concern|duda|where are you|located|reviews|cost|fee|fees|how much|texas|live in|can you still|motion to vacate)\b/i.test(
        lower
      );
    const asksFirmQuestion = qMarkCount > 0 || asksSpecificFirmQuestion;
    if (isDeclineOrSkip && !asksFirmQuestion) {
      // Respect "no" / "no thanks" / "skip": skip the optional walkthrough and move straight to contact/next step
      out.firmIntroShown = true;
      out.solutionExplained = true;
      out.feeExplained = true;
    } else if (
      hasAnyContact ||
      (wantsToMoveOn && !asksSpecificFirmQuestion) ||
      (isAffirmative && !asksFirmQuestion)
    ) {
      out.firmIntroShown = true;
    }
  } else if (currentStage === 'solutionPitch') {
    const previewHint = inferServiceHint({ ...intake, ...out });
    const isM2vOrBoundary = previewHint === 'M2V_REVIEW' || previewHint === 'CSD_BOUNDARY_30';
    const qMarkCount = (trimmed.match(/\?/g) || []).length;
    const expressesConfusion =
      /\b(don'?t understand|dont understand|confused|confusing|doesn'?t make sense|doesnt make sense|not clear|unclear|no entiendo|confuso|no me queda claro)\b/i.test(
        lower
      );
    const asksSubstantiveQuestion =
      qMarkCount > 1 ||
      /\b(wait|i have a question|question first|tengo una pregunta|antes de seguir|concern|duda|can you still|live in|out of state|do i have to|will they|what if|how long|garnish|levy|motion to vacate|texas)\b/i.test(
        lower
      ) ||
      (isM2vOrBoundary && /\b(how much|cost|fee|fees|price|cu[aá]nto cuesta|tarifa)\b/i.test(lower));
    if (isDeclineOrSkip && !asksSubstantiveQuestion && !expressesConfusion) {
      out.solutionExplained = true;
      if (/\b(skip|pass|no thanks|no thank you|just (?:give|show|send|get)|no gracias|saltar|omitir)\b/i.test(lower)) {
        out.feeExplained = true;
      }
    } else if (
      hasAnyContact ||
      (!asksSubstantiveQuestion && !expressesConfusion && (asksAboutPricingOrNext || (isAffirmative && !asksQuestion)))
    ) {
      out.solutionExplained = true;
    }
  } else if (currentStage === 'painPoints') {
    if (!asksQuestion && trimmed.length >= 2) {
      if (/\b(all|everything|all of|all 3|all 4|todas|todo)\b/i.test(lower)) {
        out.painPoint = 'All of the above (paycheck, home, bank account, and lawsuit stress)';
      } else if (/\b(garnish|paycheck|check|wages|cheque|salario|sueldo)\b/i.test(lower)) {
        out.painPoint = 'Wage garnishment (paycheck protection)';
      } else if (/\b(lien|home|house|property|casa|propiedad|gravamen)\b/i.test(lower)) {
        out.painPoint = 'Property lien (protecting my home)';
      } else if (/\b(bank|levy|account|frozen|banco|cuenta)\b/i.test(lower)) {
        out.painPoint = 'Bank levy (protecting my bank account)';
      } else if (/\b(stress|time|energy|lawsuit|headache|estr[eé]s|tiempo|energ[ií]a)\b/i.test(lower)) {
        out.painPoint = 'Stress, time, and energy of dealing with a lawsuit';
      } else {
        out.painPoint = trimmed.slice(0, 140);
      }
      const existingInfo = (intake.additionalInfo || '').trim();
      if (!existingInfo.toLowerCase().includes('top concern:')) {
        out.additionalInfo = existingInfo
          ? `${existingInfo} | Top concern: ${out.painPoint}`
          : `Top concern: ${out.painPoint}`;
      }
    }
  } else if (currentStage === 'feeFraming') {
    const saysNoQuestions =
      /^(no|nope|nah|none|nothing|no thanks|no questions|no concerns|i'?m good|im good|all good|all set|none right now|ninguna|no tengo preguntas|no tengo dudas|todo claro)\b/i.test(
        lower
      ) || /\b(no questions|no concerns|no more questions|sin preguntas|sin dudas|ninguna pregunta|ninguna duda)\b/i.test(lower);
    const raisesConcernOrQuestion =
      !saysNoQuestions &&
      (trimmed.includes('?') ||
        looksLikePricingOrProcessQuestion ||
        /\b(question|pregunta|concern|duda|think about|pensar|expensive|caro|afford|monthly|mensual|pay later|credit|cr[eé]dito|wait|esperar|not sure|no estoy seguro|can i|do i|what if|how do|c[oó]mo|too much|budget)\b/i.test(
          lower
        ));
    if (saysNoQuestions || (isAffirmative && !raisesConcernOrQuestion)) {
      out.feeExplained = true;
    }
  }

  // 12. Conversational name extraction on askName (accepts first name OR first + last name) and contactInfo
  if ((currentStage === 'askName' || currentStage === 'contactInfo') && (!intake.firstName || !intake.lastName)) {
    const withoutEmailPhone = trimmed
      .replace(/\b[^\s@]+@[^\s@]+\.[^\s@]{2,}\b/g, ' ')
      .replace(/(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g, ' ')
      .replace(/^(hi|hello|hey|hola|sure|yes|ok|okay|thanks|thank you)[,!.\s]*/i, '')
      .replace(/^(my name is|i am|i'm|im|this is|call me|it's|its|name:?|me llamo|mi nombre es|soy)\s+/i, '')
      .replace(/\b(phone|email|number|cell|call me at|reach me at|my|is|and)\b/gi, ',')
      .split(/[,.;!?]/)[0]
      .trim();
    const parts = withoutEmailPhone
      .split(/\s+/)
      .filter((p) => /^[a-zA-ZÀ-ÿ'-]{2,30}$/.test(p))
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1));
    const isNonName =
      trimmed.includes('?') ||
      looksLikePricingOrProcessQuestion ||
      /^(yes|no|nope|nah|why|skip|none|nothing|not sure|si|sí|no gracias)$/i.test(withoutEmailPhone);
    if (!isNonName) {
      if (parts.length >= 2 && parts.length <= 4) {
        out.firstName = parts[0];
        out.lastName = parts.slice(1).join(' ');
      } else if (currentStage === 'askName' && parts.length === 1 && !intake.firstName) {
        out.firstName = parts[0];
      }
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
    .replace(/\r\n/g, '\n')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/[ \t]*[—–][ \t]*/g, ', ')
    .replace(/[ \t]+-[ \t]+/g, ', ')
    .replace(/,\s*,/g, ',')
    .replace(/[ \t]+([.,!?])/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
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

function papersQuestionForAction(
  action: string | undefined,
  amount: number | undefined,
  locale: Locale,
  unsureFollowUp = false
): string {
  const isEs = locale === 'es';
  if (isLawsuitAction(action || '')) {
    if (unsureFollowUp) {
      return isEs
        ? 'No hay problema. Si tiene el citatorio o el sobre a la mano, la fecha suele estar en la primera página o en el comprobante de entrega. Si no, ¿diría que fue aproximadamente hace menos de 30 días, hace más de 30 días, o todavía no le entregan papeles?'
        : 'No problem at all. If you have the Summons or delivery slip handy, the date is usually on the front page. Otherwise, would you say it was roughly within the last 30 days, more than 30 days ago, or have no legal papers been handed over yet?';
    }
    return isEs
      ? '¿Cuándo le entregaron los papeles legales a usted o a alguien con quien vive? Puede escribir una fecha exacta (como 01/12 o 28 de nov), un estimado (como "hace 2 semanas") o decirme si no está seguro/a.'
      : 'When were the legal papers handed to you or someone you live with? You can enter a date (like 12/01 or Nov 28), an estimate (like "2 weeks ago"), or let me know if you\'re not sure.';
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

const COLLECTION_LAW_FIRM_KEYWORDS = [
  'hunt & henriques',
  'hunt and henriques',
  'mandarich',
  'suttell',
  'zwicker',
  'moore law group',
  'patenaude',
  'gurstel',
  'harris & zide',
  'harris and zide',
  'cir law',
  'winn law',
  'scott & associates',
  'scott and associates',
  'rory clark',
  'nelson & kennard',
  'nelson and kennard',
  'stenger',
  'kohn law',
  'gordon ayling',
  'johnson mark',
  'aldridge pite',
];

const MAJOR_ORIGINAL_CREDITOR_KEYWORDS = [
  'capital one',
  'citibank',
  'citi ',
  'american express',
  'amex',
  'discover',
  'chase',
  'jpmorgan',
  'synchrony',
  'bank of america',
  'wells fargo',
  'barclays',
  'u.s. bank',
  'us bank',
  'navy federal',
  'sofi',
  'upstart',
  'lendingclub',
  'lending club',
  'marcus',
  'goldman sachs',
  'affirm',
  'klarna',
  'paypal',
  'avant',
  'best egg',
  'prosper',
  'ally',
  'santander',
  'westlake',
  'credit acceptance',
  'amica',
  'state farm',
  'geico',
  'progressive',
  'allstate',
];

function isCollectionLawFirm(creditor?: string): boolean {
  if (!creditor) return false;
  const lower = creditor.toLowerCase();
  return COLLECTION_LAW_FIRM_KEYWORDS.some((k) => lower.includes(k));
}

function isMajorOriginalCreditor(creditor?: string): boolean {
  if (!creditor) return false;
  const lower = creditor.toLowerCase();
  return MAJOR_ORIGINAL_CREDITOR_KEYWORDS.some((k) => lower.includes(k));
}

function buildFirmIntroText(intake: SignupIntake, locale: Locale): string {
  const isEs = locale === 'es';
  const serviceHint = inferServiceHint(intake);
  const isM2v = serviceHint === 'M2V_REVIEW';
  const isBoundary = serviceHint === 'CSD_BOUNDARY_30';
  const isCsdProgram = serviceHint === 'CSD_199' || serviceHint === 'CSD_COE_299' || isBoundary;
  const rawCreditor = (intake.creditor || '').trim();
  const hasNamedCreditor = Boolean(rawCreditor && rawCreditor !== "Don't know");
  const isDebtBuyer = hasNamedCreditor && isDebtBuyerCreditor(rawCreditor);
  const isLawFirm = hasNamedCreditor && isCollectionLawFirm(rawCreditor);
  const isMajorBank = hasNamedCreditor && isMajorOriginalCreditor(rawCreditor);

  if (isEs) {
    let creditorExpEs: string;
    if (isDebtBuyer) {
      creditorExpEs = `Hemos enfrentado a ${rawCreditor} muchas veces en los tribunales de California. Como son un comprador de deudas que adquiere cuentas antiguas en lugar del prestamista original, nuestros abogados conocen muy bien su forma de operar, los despachos de cobro que contratan y exactamente dónde buscar fallas en su documentación, pruebas de propiedad y entrega de papeles legales (cada caso es diferente y nunca garantizamos un resultado específico).`;
    } else if (isLawFirm) {
      creditorExpEs = `Nuestros abogados han litigado contra ${rawCreditor} en los tribunales de California en muchísimos casos. Conocemos cómo presentan sus demandas y cobranzas, cómo negocian y cómo intervenir para defenderlo y generar palanca real a su favor (cada caso es diferente y nunca garantizamos un resultado específico).`;
    } else if (isMajorBank) {
      creditorExpEs = `Hemos manejado muchísimos casos contra ${rawCreditor} y los despachos de cobro que los representan en California. Conocemos cómo trabajan sus demandas, sentencias y negociaciones en el estado, y cómo responder estratégicamente para protegerlo (cada caso es diferente y nunca garantizamos un resultado específico).`;
    } else if (hasNamedCreditor) {
      creditorExpEs = `Nuestros abogados defienden todos los días casos en California contra acreedores y empresas de cobro como ${rawCreditor}. Sabemos exactamente cómo revisar sus documentos ante la corte, verificar si cumplieron con las estrictas reglas de California y negociar desde una posición de fuerza (cada caso es diferente y nunca garantizamos un resultado específico).`;
    } else {
      creditorExpEs = `Aunque todavía no tenga el nombre exacto de la empresa a la mano, nuestros abogados enfrentan todos los días a los principales compradores de deudas, bancos y despachos de cobro en California y pueden revisar el expediente judicial para ver exactamente con quién estamos tratando.`;
    }
    const reviewClauseEs = isM2v
      ? ' Como usted no sabía de la demanda antes de la sentencia, un abogado revisará primero su expediente para confirmar elegibilidad antes de hablar de honorarios.'
      : isCsdProgram
        ? ' Como su saldo es menor a $7,000, su caso entra en nuestra vía accesible de Autodefensa de Cobros (Collection Self-Defense) para que no tenga que pagar representación completa.'
        : '';
    const askTargetEs = hasNamedCreditor ? `casos contra ${rawCreditor}` : 'un caso como el suyo';
    return `Gracias por compartir todos esos detalles, parece que sí podemos ayudarle. ${creditorExpEs}${reviewClauseEs} Estamos revisando todo lo que nos compartió y pronto tendremos un resultado o posiblemente algunas preguntas adicionales para usted. ¿Le gustaría que mientras tanto le explique cómo manejan nuestros abogados ${askTargetEs}?`;
  }

  let creditorExpEn: string;
  if (isDebtBuyer) {
    creditorExpEn = `We have dealt with ${rawCreditor} many times across California courts. Because they are a debt buyer that purchases older accounts rather than the original lender, our attorneys know their playbook, the collection law firms they hire, and where to look for gaps in their paperwork, proof of ownership, and court filings (every case is different and we never guarantee a specific outcome).`;
  } else if (isLawFirm) {
    creditorExpEn = `Our attorneys have gone up against ${rawCreditor} in California courts many times. We know how they file and pursue lawsuits and judgments, how they negotiate, and how to step in and push back effectively on your side (every case is different and we never guarantee a specific outcome).`;
  } else if (isMajorBank) {
    creditorExpEn = `We have dealt with ${rawCreditor} and the California collection law firms that represent them many times. We know how they handle lawsuits, judgments, and settlement negotiations in California, and how to put real legal leverage behind your side of the case (every case is different and we never guarantee a specific outcome).`;
  } else if (hasNamedCreditor) {
    creditorExpEn = `Our attorneys handle California cases against creditors and collectors like ${rawCreditor} every day. We know how to dig into their filings, check whether they followed California's strict court and notice rules, and step in to protect you and negotiate from a position of strength (every case is different and we never guarantee a specific outcome).`;
  } else {
    creditorExpEn = `Even if you are not sure of the exact company name yet, our attorneys deal with the major California debt buyers, banks, and collection law firms every day and can look up the court record to see exactly who is behind this and how to handle them.`;
  }
  const reviewClauseEn = isM2v
    ? ' Because you did not know about the lawsuit beforehand, one of our attorneys will need to review your case record first before confirming eligibility or quoting any fee.'
    : isCsdProgram
      ? ' Because your balance is under $7,000, you are on our affordable Collection Self-Defense track built so you do not have to overpay for full representation on a smaller balance.'
      : '';
  const askTargetEn = hasNamedCreditor
    ? `cases against ${rawCreditor}`
    : 'cases like yours';
  return `Thank you for sharing all of that, it looks like you qualify for us to help. ${creditorExpEn}${reviewClauseEn} We are going over everything you shared right now and will have an outcome, or possibly a few more questions, for you soon. Would you like me to walk you through how our ${isCsdProgram ? 'Collection Self-Defense program handles' : 'attorneys handle'} ${askTargetEn} while we review everything?`;
}

function buildCreditorExperienceLead(intake: SignupIntake, locale: Locale): string {
  const isEs = locale === 'es';
  const fn = intake.firstName?.trim() ? `, ${intake.firstName.trim()}` : '';
  const rawCreditor = (intake.creditor || '').trim();
  const hasNamedCreditor = Boolean(rawCreditor && rawCreditor !== "Don't know");
  const isDebtBuyer = hasNamedCreditor && isDebtBuyerCreditor(rawCreditor);
  const isLawFirm = hasNamedCreditor && isCollectionLawFirm(rawCreditor);
  const isMajorBank = hasNamedCreditor && isMajorOriginalCreditor(rawCreditor);

  if (isEs) {
    if (isDebtBuyer) {
      return `Buenas noticias${fn}: parece que podemos ayudarle. Hemos enfrentado a ${rawCreditor} muchas veces en California y conocemos su estrategia y dónde buscar fallas en sus papeles.`;
    }
    if (isLawFirm) {
      return `Buenas noticias${fn}: parece que podemos ayudarle. Nuestros abogados han litigado muchas veces contra ${rawCreditor} en California y conocen cómo negocian y litigan.`;
    }
    if (isMajorBank) {
      return `Buenas noticias${fn}: parece que podemos ayudarle. Hemos manejado muchos casos en California contra ${rawCreditor} y sus despachos de cobro.`;
    }
    if (hasNamedCreditor) {
      return `Buenas noticias${fn}: parece que podemos ayudarle. Nuestros abogados defienden casos contra acreedores como ${rawCreditor} en California todos los días.`;
    }
    return `Buenas noticias${fn}: parece que podemos ayudarle. Aunque aún no tenga el nombre exacto, nuestros abogados pueden revisar su expediente en California.`;
  }

  if (isDebtBuyer) {
    return `Good news${fn}: it looks like you qualify. We have fought ${rawCreditor} across California courts many times and know their playbook and where to spot gaps in their paperwork.`;
  }
  if (isLawFirm) {
    return `Good news${fn}: it looks like you qualify. Our attorneys have gone up against ${rawCreditor} in California courts many times and know how they litigate and settle.`;
  }
  if (isMajorBank) {
    return `Good news${fn}: it looks like you qualify. We have handled many California cases against ${rawCreditor} and their collection firms.`;
  }
  if (hasNamedCreditor) {
    return `Good news${fn}: it looks like you qualify. Our California attorneys handle cases against creditors like ${rawCreditor} every day.`;
  }
  return `Good news${fn}: it looks like you qualify. Even without the exact company name yet, our California attorneys can look up the court record.`;
}

function buildSolutionPitchText(intake: SignupIntake, locale: Locale): string {
  const isEs = locale === 'es';
  const serviceHint = inferServiceHint(intake);
  const creditorName =
    intake.creditor && intake.creditor !== "Don't know"
      ? intake.creditor
      : isEs
        ? 'este acreedor'
        : 'this creditor';
  const isDebtBuyer = isDebtBuyerCreditor(intake.creditor);
  const lead = buildCreditorExperienceLead(intake, locale);

  if (isEs) {
    if (serviceHint === 'M2V_REVIEW') {
      return `${lead}\n\nNuestros abogados revisan el expediente de ${creditorName} para ver si podemos impugnar el fallo con una Moción para Anular (contratarnos no detiene un embargo automáticamente y un abogado debe revisar primero antes de confirmar elegibilidad u honorarios).`;
    }
    if (serviceHint === 'CSD_BOUNDARY_30') {
      const isLawsuitCase = isLawsuitAction(intake.debtCollectorAction || '');
      return isLawsuitCase
        ? `${lead}\n\nComo la demanda es menor a $7,000 y está en el día 30, nuestro equipo confirmará su elegibilidad para nuestro programa de Autodefensa de Cobros (Collection Self-Defense).`
        : `${lead}\n\nComo la sentencia es menor a $7,000, nuestro equipo confirmará la opción más práctica dentro de Autodefensa de Cobros.`;
    }
    if (serviceHint === 'CSD_199') {
      return `${lead}\n\nPara demandas menores a $7,000, nuestro programa de Autodefensa de Cobros prepara su Respuesta formal en California para ayudar a bloquear un fallo por rebeldía mientras usted permanece autorrepresentado.`;
    }
    if (serviceHint === 'CSD_COE_299') {
      const isBankLevyCase = (intake.debtCollectorAction || '').toLowerCase().includes('bank levy');
      return isBankLevyCase
        ? `${lead}\n\nPara sentencias menores a $7,000, nuestro servicio de Reclamo de Exención prepara su documentación en California para pedir la protección de fondos exentos (usted permanece autorrepresentado, sin abogado en audiencia y sin devolución automática garantizada).`
        : `${lead}\n\nPara sentencias menores a $7,000, nuestro servicio de Reclamo de Exención prepara su documentación en California para pedir alivio del embargo salarial (usted permanece autorrepresentado, sin abogado en audiencia y sin freno automático a los descuentos).`;
    }
    if (serviceHint === 'ANJS') {
      return `${lead}\n\nNuestros abogados revisan el expediente de ${creditorName} en busca de fallas y negocian para proteger su salario, cuenta bancaria y hogar (contratarnos no detiene un embargo de la noche a la mañana y cada caso es diferente).`;
    }
    if (serviceHint === 'ANDS') {
      return `${lead}\n\nNuestros abogados de defensa comercial toman la comunicación con ${creditorName}, protegen su flujo de efectivo y negocian una reducción antes de llegar a la corte (cada caso es diferente y no garantizamos un resultado específico).`;
    }
    if (isDebtBuyer) {
      return `${lead}\n\nPresentamos su Respuesta formal para bloquear un fallo por rebeldía y exigimos pruebas mediante Descubrimiento para presionar por el mejor acuerdo o desestimación (cada caso es diferente y no garantizamos un resultado específico).`;
    }
    return `${lead}\n\nPresentamos su Respuesta formal para bloquear un fallo por rebeldía, ganarle respiro (a menudo de 6 a 18 meses) y negociar para ahorrarle lo más posible (cada caso es diferente y no garantizamos un resultado específico).`;
  }

  if (serviceHint === 'M2V_REVIEW') {
    return `${lead}\n\nOur attorneys review ${creditorName}'s court record to see if we can challenge the default judgment with a Motion to Vacate (hiring us does not automatically stop a garnishment overnight, and an attorney must review first before confirming eligibility or fees).`;
  }
  if (serviceHint === 'CSD_BOUNDARY_30') {
    const isLawsuitCase = isLawsuitAction(intake.debtCollectorAction || '');
    return isLawsuitCase
      ? `${lead}\n\nBecause your lawsuit is under $7,000 and right on day 30, our team will confirm eligibility for our affordable Collection Self-Defense program.`
      : `${lead}\n\nBecause your judgment is under $7,000, our team will confirm the most practical option under Collection Self-Defense.`;
  }
  if (serviceHint === 'CSD_199') {
    return `${lead}\n\nFor lawsuits under $7,000, our Collection Self-Defense program prepares your California court Answer properly to help block a default judgment while you remain self-represented.`;
  }
  if (serviceHint === 'CSD_COE_299') {
    const isBankLevyCase = (intake.debtCollectorAction || '').toLowerCase().includes('bank levy');
    return isBankLevyCase
      ? `${lead}\n\nFor judgments under $7,000, our Claim of Exemption service prepares your California paperwork to request protection of exempt bank funds (you remain self-represented, attorney hearing appearance is not included, and return of funds is not guaranteed).`
      : `${lead}\n\nFor judgments under $7,000, our Claim of Exemption service prepares your California paperwork to request wage garnishment relief (you remain self-represented, attorney hearing appearance is not included, and filing does not automatically stop deductions).`;
  }
  if (serviceHint === 'ANJS') {
    return `${lead}\n\nOur attorneys audit ${creditorName}'s judgment record for leverage and negotiate to protect your paycheck, bank account, and home (hiring us does not automatically stop a garnishment or levy overnight, and every case is different).`;
  }
  if (serviceHint === 'ANDS') {
    return `${lead}\n\nOur business debt attorneys take over talks with ${creditorName} to protect your cash flow and negotiate reduced terms before court (every case is different and no outcome is guaranteed).`;
  }
  if (isDebtBuyer) {
    return `${lead}\n\nOur attorneys file your court Answer to block a default judgment and demand proof through Discovery to push for the lowest possible settlement or dismissal (every case is different and no outcome is guaranteed).`;
  }
  return `${lead}\n\nOur attorneys file your court Answer to block default judgment, buy you breathing room (often 6 to 18 months), and negotiate to save you as much as we can (every case is different and no outcome is guaranteed).`;
}

function buildPainPointLead(intake: SignupIntake, locale: Locale): string {
  const isEs = locale === 'es';
  const p = (intake.painPoint || '').toLowerCase();
  if (!p) return '';
  if (p.includes('all of the above')) {
    return isEs
      ? 'Proteger su salario, cuenta bancaria y hogar mientras le quitamos este peso de encima es exactamente para lo que entramos nosotros. '
      : 'Protecting your paycheck, bank account, and home while taking this legal weight off your shoulders is exactly why we step in. ';
  }
  if (p.includes('garnish') || p.includes('paycheck')) {
    return isEs
      ? 'Proteger su cheque de pago es exactamente para lo que entramos nosotros. '
      : 'Protecting your paycheck is exactly why we step in. ';
  }
  if (p.includes('lien') || p.includes('home')) {
    return isEs
      ? 'Proteger su casa y su patrimonio es exactamente para lo que entramos nosotros. '
      : 'Protecting your home and equity is exactly why we step in. ';
  }
  if (p.includes('bank') || p.includes('levy')) {
    return isEs
      ? 'Proteger su cuenta bancaria es exactamente para lo que entramos nosotros. '
      : 'Protecting your bank account is exactly why we step in. ';
  }
  if (p.includes('stress') || p.includes('time') || p.includes('energy')) {
    return isEs
      ? 'Quitarle el estrés, tiempo y desgaste de enfrentar una demanda es exactamente para lo que entran nuestros abogados. '
      : 'Taking the stress, time, and energy of a lawsuit off your plate is exactly why our attorneys step in. ';
  }
  return '';
}

function buildFeeFramingText(intake: SignupIntake, locale: Locale): string {
  const isEs = locale === 'es';
  const serviceHint = inferServiceHint(intake);
  const amt = Number(intake.debtAmount || 0);
  const fn = intake.firstName?.trim() ? `, ${intake.firstName.trim()}` : '';
  const creditorLead = buildCreditorExperienceLead(intake, locale);

  if (isEs) {
    if (serviceHint === 'CSD_199') {
      return `${creditorLead}\n\nPodemos preparar una respuesta oportuna a la demanda en California para ayudar a protegerle contra embargos de salario y embargos bancarios por una tarifa fija de $199, sin cargos por hora (programa de alcance limitado, usted permanece autorrepresentado). Vamos a inscribirle, ¿o tiene alguna pregunta?`;
    }
    if (serviceHint === 'CSD_COE_299') {
      return `${creditorLead}\n\nPodemos preparar su documentación de Reclamo de Exención para ayudar a proteger su salario y cuenta bancaria por una tarifa fija de $299, sin cargos por hora (usted permanece autorrepresentado, no incluye abogado en audiencia). Vamos a inscribirle, ¿o tiene alguna pregunta?`;
    }
    if (serviceHint === 'ANJS' || serviceHint === 'ANDS') {
      const flatFeeEst = amt > 1 ? lookupAnjsAndsFee(amt) : 1295;
      const flatFeePhrase = `$${flatFeeEst.toLocaleString('en-US')}`;
      const protectEs =
        serviceHint === 'ANDS'
          ? 'Nuestros abogados pueden intervenir para negociar esta deuda comercial y ayudar a protegerle de una demanda, embargos de salario y embargos bancarios.'
          : 'Nuestros abogados pueden intervenir para responder oportunamente y ayudar a protegerle contra embargos de salario y embargos bancarios.';
      if (amt === 25000) {
        return `${creditorLead} ${protectEs}\n\nTarifa fija: ${flatFeePhrase} (sin cargos por hora; pago en una exhibición, 2 pagos quincenales o LawPay Pay Later), más un Bono por Ahorro solo sobre lo que le ahorremos (15% debajo de $25k, 9% arriba de $25k; confirmamos en $25,000). Es un ganar-ganar: estamos incentivados a conseguirle el pago más bajo posible, no a cobrarle horas. Vamos a inscribirle${fn}, ¿o tiene alguna pregunta?`;
      }
      const isOver25k = amt > 25000;
      const pct = isOver25k ? 9 : 15;
      return `${creditorLead} ${protectEs}\n\nTarifa fija: ${flatFeePhrase} (sin cargos por hora; pago en una exhibición, 2 pagos quincenales o LawPay Pay Later), más un Bono por Ahorro del ${pct}% solo sobre los dólares ahorrados. Es un ganar-ganar: estamos incentivados a conseguirle el pago más bajo posible, no a cobrarle horas. Si no le ahorramos dinero, no ganamos bono. Vamos a inscribirle${fn}, ¿o tiene alguna pregunta?`;
    }
    const isBiz = serviceHint === 'BIZ_AFS';
    const afsFeeEst = amt >= 7000 ? lookupAfsBaseFee(amt) + (isBiz ? 500 : 0) : 1295;
    const afsFeePhrase = `$${afsFeeEst.toLocaleString('en-US')}`;
    return `${creditorLead} Podemos presentar una respuesta oportuna a su demanda y ayudar a protegerle contra embargos de salario y embargos bancarios.\n\nTarifa fija: ${afsFeePhrase} (sin cargos por hora; cubre su Respuesta judicial, Descubrimiento y negociaciones, con pago en una exhibición, plan a 3 meses o LawPay Pay Later). Cada caso es diferente y no garantizamos un resultado específico. Vamos a inscribirle${fn}, ¿o tiene alguna pregunta?`;
  }

  if (serviceHint === 'CSD_199') {
    return `${creditorLead}\n\nWe can prepare a timely lawsuit response in California to help protect you from wage garnishments and bank levies for a $199 flat fee with zero hourly charges (limited-scope, you remain self-represented). Let's get you signed up${fn}, or do you have any questions?`;
  }
  if (serviceHint === 'CSD_COE_299') {
    return `${creditorLead}\n\nWe can prepare your Claim of Exemption paperwork to help protect you from wage garnishments and bank levies for a $299 flat fee with zero hourly charges (you remain self-represented, attorney hearing appearance not included). Let's get you signed up${fn}, or do you have any questions?`;
  }
  if (serviceHint === 'ANJS' || serviceHint === 'ANDS') {
    const flatFeeEst = amt > 1 ? lookupAnjsAndsFee(amt) : 1295;
    const flatFeePhrase = `$${flatFeeEst.toLocaleString('en-US')}`;
    const protectEn =
      serviceHint === 'ANDS'
        ? 'Our attorneys can step in to resolve this debt and help protect you from a lawsuit, wage garnishments, and bank levies.'
        : 'Our attorneys can step in to file a timely response where applicable and help protect you from wage garnishments and bank levies.';
    if (amt === 25000) {
      return `${creditorLead} ${protectEn}\n\nFlat fee: ${flatFeePhrase} (zero hourly billing; pay the flat fee in full, 2 biweekly payments, or monthly via LawPay Pay Later) plus a Savings Bonus strictly on dollars saved (15% under $25k, 9% over $25k, confirmed at $25,000). It's a win-win: we're incentivized to get you the lowest payoff possible, not bill you hours. Let's get you signed up${fn}, or do you have any questions?`;
    }
    const isOver25k = amt > 25000;
    const pct = isOver25k ? 9 : 15;
    return `${creditorLead} ${protectEn}\n\nFlat fee: ${flatFeePhrase} (zero hourly billing; pay the flat fee in full, 2 biweekly payments, or monthly via LawPay Pay Later) plus a ${pct}% Savings Bonus strictly on the dollars we save you. It's a win-win: we're incentivized to get you the lowest payoff possible, not bill you hours. If we do not save you money, we earn no bonus. Let's get you signed up${fn}, or do you have any questions?`;
  }
  const isBiz = serviceHint === 'BIZ_AFS';
  const afsFeeEst = amt >= 7000 ? lookupAfsBaseFee(amt) + (isBiz ? 500 : 0) : 1295;
  const afsFeePhrase = `$${afsFeeEst.toLocaleString('en-US')}`;
  return `${creditorLead} We can file a timely lawsuit response on your behalf and help protect you from wage garnishments and bank levies.\n\nFlat fee: ${afsFeePhrase} (zero hourly billing, covering your court Answer, Discovery, and negotiations; pay the flat fee in full, 3-month plan, or monthly via LawPay Pay Later). Every case is different and no outcome is guaranteed. Let's get you signed up${fn}, or do you have any questions?`;
}

function canonicalQuestionForStage(stage: ConversationStage, intake: SignupIntake, locale: Locale): string {
  const isEs = locale === 'es';
  const serviceHint = inferServiceHint(intake);
  switch (stage) {
    case 'permission':
      return isEs ? '¿Le parece bien?' : 'How does that sound?';
    case 'california':
      return isEs
        ? '¿Se encuentra usted en California, o esta deuda o demanda se originó en California?'
        : 'Are you in California, or did this debt or lawsuit originate in California?';
    case 'askName':
      return isEs
        ? '¿Cuál es su nombre para saber con quién hablo?'
        : "What's your name so I know who I'm speaking with?";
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
    case 'firmIntro':
      return isEs
        ? '¿Le gustaría que mientras tanto le explique cómo manejan nuestros abogados un caso como el suyo?'
        : 'Would you like me to walk you through how our attorneys handle cases like yours while we review everything?';
    case 'solutionPitch':
      return isEs
        ? '¿Tiene sentido cómo funciona esto hasta ahora?'
        : 'Does that make sense so far?';
    case 'painPoints':
      return isEs
        ? 'Antes de mostrarle la tarifa, cuénteme sus mayores preocupaciones. ¿Qué le preocupa más?'
        : 'Before I share the fee, tell me about your pain points. Which are you most concerned about?';
    case 'feeFraming':
      return isEs
        ? 'Vamos a inscribirle, ¿o tiene alguna pregunta?'
        : "Let's get you signed up, or do you have any questions?";
    case 'askPhone':
      return isEs
        ? '¿Cuál es el mejor número de teléfono para enviarle su acuerdo?'
        : "What's the best phone number to text your agreement?";
    case 'askEmail':
      return isEs
        ? '¿Cuál es el mejor correo electrónico para enviarle su acuerdo?'
        : "What's the best email address to send your agreement?";
    default:
      return '';
  }
}

function buildOrganicPermissionReply(intake: SignupIntake, locale: Locale): string {
  const isEs = locale === 'es';
  const action = (intake.debtCollectorAction || '').toLowerCase();
  const creditor = (intake.creditor || '').trim();
  const withCredEn = creditor ? ` with ${creditor}` : '';
  const againstCredEn = creditor ? ` against ${creditor}` : '';
  const withCredEs = creditor ? ` con ${creditor}` : '';
  const againstCredEs = creditor ? ` contra ${creditor}` : '';

  if (isEs) {
    if (action.includes('wage garnishment')) {
      return `Podemos ayudarle${withCredEs}. Hay una salida clara y nuestros abogados en California manejan embargos de salario${againstCredEs} todos los días para proteger su ingreso.`;
    }
    if (action.includes('bank levy')) {
      return `Podemos ayudarle${withCredEs}. Una cuenta congelada es urgente, y nuestros abogados en California manejan embargos bancarios${againstCredEs} todos los días para proteger sus fondos.`;
    }
    if (action.includes('lien')) {
      return `Podemos ayudarle${withCredEs}. Nuestros abogados en California negocian y liberan gravámenes de propiedad${againstCredEs} todos los días para proteger su patrimonio.`;
    }
    if (action.includes('vacate')) {
      return `Podemos ayudarle${withCredEs}. Nuestros abogados en California revisan cómo se entregaron los papeles para ver si podemos impugnar la sentencia${againstCredEs} con una Moción para Anular.`;
    }
    if (action.includes('business debt')) {
      return `Podemos ayudarle${withCredEs}. Actuar antes de una demanda le da ventaja, y nuestros abogados negocian directamente${withCredEs || ' con acreedores comerciales'} para proteger su flujo de efectivo.`;
    }
    if (action.includes('collection phone calls') || action.includes('letters')) {
      return `Veamos de inmediato si nuestros abogados en California pueden ayudarle${withCredEs}.`;
    }
    return `Podemos ayudarle${withCredEs}. Hay un camino claro y actuar a tiempo nos permite presentar una respuesta oportuna a la demanda${againstCredEs} y ayudar a protegerle contra embargos de salario y embargos bancarios.`;
  }

  if (action.includes('wage garnishment')) {
    return `We can help${withCredEn}. There is a clear path forward, and our California attorneys handle wage garnishments${againstCredEn} every day to protect your income.`;
  }
  if (action.includes('bank levy')) {
    return `We can help${withCredEn}. A frozen bank account is urgent, and our California attorneys handle bank levies${againstCredEn} every day to protect your accounts.`;
  }
  if (action.includes('lien')) {
    return `We can help${withCredEn}. Our California attorneys negotiate and clear property liens${againstCredEn} every day to protect your equity.`;
  }
  if (action.includes('vacate')) {
    return `We can help${withCredEn}. Our California attorneys check how those papers were delivered to see if we can challenge the default judgment${againstCredEn} with a Motion to Vacate.`;
  }
  if (action.includes('business debt')) {
    return `We can help${withCredEn}. Reaching out before a lawsuit is filed puts you in a stronger position, and our California attorneys negotiate directly${withCredEn || ' with commercial creditors'} to protect your cash flow.`;
  }
  if (action.includes('collection phone calls') || action.includes('letters')) {
    return `Let's check right away if our California attorneys can help${withCredEn}.`;
  }
  return `We can help${withCredEn}. Acting early lets our California attorneys file a timely lawsuit response${againstCredEn} and help protect you from wage garnishments and bank levies.`;
}

function isDeclineOrSkipMessage(msg: string): boolean {
  const lower = (msg || '').toLowerCase().trim();
  if (!lower) return false;
  return (
    /^(no|nope|nah|not really|not right now|no thanks|no thank you|skip|pass|i'?m good|im good|all good|no need|don'?t need|dont need|rather not|just (?:give|show|send|get)|no gracias|ahora no|no hace falta|saltar|omitir)\b/i.test(
      lower
    ) ||
    /\b(no thanks|no thank you|skip (?:this|ahead|it)|just (?:show|give|send) me (?:the|my) (?:quote|price|cost|options)|just have (?:an? )?(?:attorney|someone) (?:call|contact|reach)|no quiero|no gracias)\b/i.test(
      lower
    )
  );
}

function isInvitingToAskQuestion(message: string): boolean {
  const lower = message.trim().toLowerCase();
  if (!lower || lower.includes('?')) return false;
  return /^(i have a (quick )?question( first| about (the|your) firm( first)?| before.*)?|i have a concern.*|i have another concern.*|can i ask a (quick )?question|tengo una pregunta( r[aá]pida)?( primero| sobre.*| antes.*)?|tengo una duda.*)$/i.test(
    lower
  );
}

function buildInviteQuestionReply(stage: ConversationStage, locale: Locale): string {
  const isEs = locale === 'es';
  if (isEs) {
    switch (stage) {
      case 'firmIntro':
        return 'Con mucho gusto le cuento lo que necesite saber sobre The Fullman Firm. ¿Qué pregunta tiene?';
      case 'solutionPitch':
        return 'Claro, pregunte con toda confianza antes de seguir. ¿Qué duda le surgió?';
      case 'feeFraming':
        return 'Por supuesto, pregúnteme lo que necesite antes de ver números. ¿Cuál es su duda?';
      default:
        return 'Claro que sí, adelante. ¿Qué pregunta tiene?';
    }
  }
  switch (stage) {
    case 'firmIntro':
      return 'Happy to answer anything about The Fullman Firm. What would you like to know?';
    case 'solutionPitch':
      return 'Of course, ask away. What question came to mind?';
    case 'feeFraming':
      return "Totally fair, ask me anything before we look at numbers. What's on your mind?";
    default:
      return "Of course, go right ahead. What's on your mind?";
  }
}

function buildFallbackQaReply(
  message: string,
  stage: ConversationStage,
  intake: SignupIntake,
  locale: Locale
): string | null {
  const lower = message.trim().toLowerCase();
  const isEs = locale === 'es';
  const serviceHint = inferServiceHint(intake);
  const isM2v = serviceHint === 'M2V_REVIEW';
  const isSbService = serviceHint === 'ANJS' || serviceHint === 'ANDS';
  const isAfsService = serviceHint === 'AFS' || serviceHint === 'BIZ_AFS';
  const amt = Number(intake.debtAmount || 0);
  const nextCheck =
    stage === 'permission'
      ? isEs
        ? '¿Le gustaría que empecemos con esas preguntas rápidas ahora?'
        : 'Ready to run through a few quick questions so I can check your options?'
      : stage === 'firmIntro'
        ? isEs
          ? '¿Le gustaría que le explique cómo manejan nuestros abogados un caso como el suyo?'
          : 'Would you like me to walk through how our attorneys handle cases like yours?'
        : stage === 'solutionPitch'
          ? isM2v
            ? isEs
              ? '¿Le gustaría ver los siguientes pasos para que un abogado revise su caso?'
              : 'Would you like to see the next steps so an attorney can review your case?'
            : isEs
              ? '¿Le gustaría que le explique cómo funcionan nuestros honorarios?'
              : 'Would you like to hear how our flat-fee pricing works?'
          : stage === 'feeFraming'
            ? isEs
              ? 'Vamos a inscribirle, ¿o tiene alguna otra pregunta?'
              : "Let's get you signed up, or do you have any other questions?"
            : stage === 'contactInfo'
              ? isEs
                ? '¿Tiene alguna otra pregunta antes de completar sus datos abajo?'
                : 'Do you have any other questions before sharing your contact info below?'
              : stage === 'readyForQuote'
                ? isEs
                  ? '¿Tiene alguna otra duda o seguimos con su inscripción abajo?'
                  : 'Does that help clarify things, or do you have any other questions before getting started below?'
                : canonicalQuestionForStage(stage, intake, locale);

  // 1. Savings Bonus & Incentive Alignment (salesperson breakdown of 15% / 9% Savings Bonus + why we're aligned)
  if (
    /\b(savings?\s*bonus|9\s*%|15\s*%|incentiv\w*|align\w*|percent(?:age)?\s*(?:of\s*)?(?:savings?|fee|charge|you\s*charge|do\s*you\s*charge)|how\s+(?:do|are)\s+you\s+(?:get\s+paid|paid|earn|make\s+money|incentiv)|why\s+(?:a\s+)?(?:bonus|percent)|bono\s*por\s*ahorro|incentiv\w*|porcentaje)\b/i.test(
      lower
    )
  ) {
    const asked9Pct = /\b9\s*%/.test(lower);
    const use9PctExample = asked9Pct || amt > 25000;
    const sbCalc = amt > 1 ? computeSavingsBonusForAnjsAnds(amt) : null;

    if (isEs) {
      if (isAfsService || serviceHint === 'CSD_199' || serviceHint === 'CSD_COE_299' || isM2v) {
        const ans =
          'Es un ganar-ganar pensado para alinear nuestros intereses con los suyos: nuestro Bono por Ahorro aplica en Defensa de Sentencias (ANJS) y Negociación Comercial (ANDS) (15% en saldos menores a $25,000 o 9% en mayores a $25,000, confirmado en $25,000) únicamente sobre los dólares ahorrados, para estar incentivados a lograr el pago más bajo posible y no cobrarle horas.\n\nPara su caso de demanda, trabajamos con una tarifa fija clara sin cargos por hora y sin Bono por Ahorro.';
        return `${ans}\n\n${nextCheck}`;
      }
      const ex = use9PctExample
        ? 'Por ejemplo (sin garantía): si bajamos $40,000 a $20,000, ahorra $20,000, el bono del 9% es $1,800 y usted conserva el 91% ($18,200).'
        : 'Por ejemplo (sin garantía): si bajamos $20,000 a $10,000, ahorra $10,000, el bono del 15% es $1,500 y usted conserva el 85% ($8,500).';
      const rateDetail =
        sbCalc && sbCalc.needsConfirm
          ? 'La tasa es 15% debajo de $25,000 y 9% arriba de $25,000 (confirmamos la tasa exacta en $25,000).'
          : 'Es del 15% debajo de $25,000 y del 9% arriba de $25,000 (confirmamos en $25,000).';
      const ans = `Es un ganar-ganar: estamos incentivados a conseguirle el pago más bajo posible, no a cobrarle por hora. El Bono por Ahorro se calcula solo sobre los dólares reales que logremos reducirle, nunca sobre el total de la deuda, y si no le ahorramos dinero no ganamos bono.\n\n${rateDetail} ${ex}`;
      return `${ans}\n\n${nextCheck}`;
    }

    if (isAfsService || serviceHint === 'CSD_199' || serviceHint === 'CSD_COE_299' || isM2v) {
      const ans =
        "The Savings Bonus is a win-win we use on Judgment Defense (ANJS) and Business Debt Negotiation (ANDS): it keeps us incentivized to get the lowest payoff possible instead of billing you hours (15% of dollars saved under $25,000, or 9% over $25,000, confirmed at $25,000).\n\nFor your pending lawsuit, it's even simpler: one clear flat fee with zero hourly billing and no Savings Bonus.";
      return `${ans}\n\n${nextCheck}`;
    }

    const ex = use9PctExample
      ? 'Example (illustrative, never guaranteed): $40,000 settled for $20,000 = $20,000 saved -> $1,800 bonus (9%), and you keep 91% ($18,200).'
      : 'Example (illustrative, never guaranteed): $20,000 settled for $10,000 = $10,000 saved -> $1,500 bonus (15%), and you keep 85% ($8,500).';
    const rateDetail =
      sbCalc && sbCalc.needsConfirm
        ? 'The rate is 15% under $25,000 and 9% over $25,000 (our team confirms at $25,000).'
        : 'It is 15% of dollars saved under $25,000 and 9% over $25,000 (confirmed at $25,000).';
    const ans = `It's a true win-win: we're incentivized to get you the lowest payoff possible, not bill you hours. Unlike hourly lawyers who earn more the longer a case drags out, our Savings Bonus is calculated ONLY on the real dollars we knock off your balance (never the full debt), and if we don't save you money, we earn zero bonus.\n\n${rateDetail} ${ex}`;
    return `${ans}\n\n${nextCheck}`;
  }

  // 2. How the Flat Fee Works (no hourly billing, tiered by balance, payment flexibility)
  if (
    /\b(flat\s*fee|how\s+(?:does|do)\s+(?:your|the)\s+(?:flat\s*)?(?:fee|fees|pricing|payment|billing)\s+work|why\s+(?:a\s+)?flat|hourly|retainer|tarifa\s*fija|c[oó]mo\s+funciona[n]?\s+(?:la\s+tarifa|los\s+honorarios|el\s+precio)|por\s+hora)\b/i.test(
      lower
    )
  ) {
    if (isM2v) {
      const ans = isEs
        ? 'Como usted no sabía de la demanda antes de la sentencia, un abogado revisa primero su expediente judicial antes de confirmar si podemos ofrecer una Moción para Anular Sentencia o cotizar cualquier honorario. Una vez aprobado, trabajamos con tarifa fija clara (nunca por hora) y opciones de pago flexibles.'
        : 'Because you did not know about the lawsuit before judgment, a California attorney reviews your court record first before confirming whether Motion to Vacate is available or quoting any fee. Once approved, we work on a transparent flat fee (never hourly billing) with payment plan options.';
      return `${ans} ${nextCheck}`;
    }
    if (isEs) {
      const sbAddon = isSbService
        ? ' Además, en Defensa de Sentencias y Negociación Comercial sumamos el Bono por Ahorro (15% debajo de $25,000 o 9% arriba de $25,000) solo sobre lo que logremos reducirle, para alinear nuestros incentivos al 100% con su ahorro.'
        : '';
      const ans = `Nuestra tarifa fija es simple y transparente: usted paga un monto fijo según el saldo reclamado en su caso, sin cargos por hora ni facturas sorpresa cada vez que llama a su abogado, presentamos su Respuesta, exigimos pruebas o negociamos con la otra parte. A diferencia de abogados que cobran $300 a $500 por hora sin tope, usted sabe su costo exacto desde el inicio y puede pagar de contado, con plan del despacho o en pagos mensuales con LawPay Pay Later.${sbAddon}`;
      return `${ans} ${nextCheck}`;
    }
    const sbAddon = isSbService
      ? ' On top of that affordable flat fee, Judgment Defense and Business Debt Negotiation include our Savings Bonus (15% under $25,000 or 9% over $25,000) strictly on the dollars we save you, so we are directly incentivized to fight for the biggest discount possible.'
      : '';
    const ans = `Our flat fee is straightforward: you pay one clear fee tiered by the balance in your case with zero hourly billing, so the clock is never running when you call or email your attorney, when we file court responses, demand proof through Discovery, or negotiate with opposing counsel. Unlike traditional attorneys who bill $300 to $500+ an hour with unpredictable bills, you know your exact flat fee from the start and can pay in full, use our firm payment plan, or spread it out monthly with LawPay Pay Later.${sbAddon}`;
    return `${ans} ${nextCheck}`;
  }

  // 3. Monthly / Payment Plan / Pay Later
  if (/\b(monthly|payment plan|pay later|affirm|credit|afford|expensive|mensual|plan de pago|cr[eé]dito|caro)\b/i.test(lower)) {
    const planDetailEn = isSbService
      ? 'we offer a firm payment plan (2 payments spaced 14 days apart) as well as longer monthly financing through LawPay Pay Later'
      : 'we offer a 3-month firm payment plan (getting started with your first payment) as well as longer monthly options through LawPay Pay Later';
    const planDetailEs = isSbService
      ? 'contamos con un plan del despacho (2 pagos separados por 14 días) además de financiamiento mensual mediante LawPay Pay Later'
      : 'contamos con un plan del despacho a 3 meses (empezando con el primer pago) además de financiamiento mensual mediante LawPay Pay Later';
    const ans = isEs
      ? `Sí ofrecemos opciones accesibles: además del pago único con tarifa fija, ${planDetailEs}.`
      : `Yes, we keep it manageable: besides paying the flat fee in full, ${planDetailEn}.`;
    return `${ans} ${nextCheck}`;
  }

  // 4. General Cost / How Much
  if (/\b(how much|cost|price|fee|fees|charge|cu[aá]nto cuesta|precio|costo|honorarios|tarifa)\b/i.test(lower)) {
    const ans = isM2v
      ? isEs
        ? 'Como nunca le notificaron antes de la sentencia, un abogado primero revisa su expediente antes de confirmar elegibilidad o cotizar cualquier honorario.'
        : 'Because you did not know about the lawsuit beforehand, one of our attorneys reviews the court record first before confirming eligibility or quoting any fee.'
      : isSbService
        ? isEs
          ? `Trabajamos con una tarifa fija clara según el saldo ($1,295 hasta $15,000; $1,495 de $15,001 a $20,000; $1,595 de $20,001 a $25,000; $1,795 de $25,001 a $30,000; $1,995 de $30,001 a $50,000; $2,995 arriba de $50,000) sin cargos por hora, más un Bono por Ahorro del 15% debajo de $25,000 o del 9% arriba de $25,000 únicamente sobre los dólares que logremos ahorrarle.`
          : `We charge a clear flat fee based on the balance ($1,295 up to $15k, $1,495 for $15k-$20k, $1,595 for $20k-$25k, $1,795 for $25k-$30k, $1,995 for $30k-$50k, and $2,995 above $50k) with no hourly billing, plus a Savings Bonus of 15% under $25,000 or 9% over $25,000 strictly on the real dollars we save you.`
        : isEs
          ? 'Trabajamos con tarifas fijas transparentes según el monto reclamado (desde $1,295 hasta $3,495 para defensa de demandas personales, +$500 si es comercial, sin cargos por hora), y para casos calificados menores de $7,000 tenemos nuestro programa de $199 (o $299 para Reclamo de Exención por embargo salarial).'
          : 'We charge a clear flat fee based on the amount claimed ($1,295 to $3,495 for personal lawsuit defense, plus $500 for business lawsuits, with no hourly billing), and for qualifying under-$7,000 cases we have our $199 Collection Self-Defense program (or $299 Claim of Exemption for wage garnishments).';
    return `${ans} ${nextCheck}`;
  }

  // 5. Court / Virtual / Office Location
  if (/\b(court|appear|go to court|virtual|office|located|where are you|in person|corte|audiencia|oficina|d[oó]nde est[aá]n)\b/i.test(lower)) {
    const ans = isEs
      ? 'Manejamos todo 100% de forma virtual en los 58 condados de California (nuestras oficinas están en Santa Ana y Elk Grove), y con representación completa nuestros abogados se encargan de las audiencias de rutina por usted.'
      : 'Everything is handled 100% virtually across all 58 California counties (our offices are in Santa Ana and Elk Grove), and with full attorney representation we handle routine court appearances for you.';
    return `${ans} ${nextCheck}`;
  }

  // 6. Dismissal / Guarantee / Results
  if (/\b(dismiss|guarantee|win|how much.*save|desestim|garant|ganar)\b/i.test(lower)) {
    const ans = isEs
      ? 'Cada caso es diferente, así que nunca prometemos una desestimación ni un porcentaje fijo antes de revisar las pruebas del acreedor. Lo que sí hacemos es presentar su Respuesta para bloquear un fallo por rebeldía, exigir pruebas y pelear por el mejor resultado posible.'
      : 'Every case is different, so we can never promise a dismissal or a specific discount in advance. What we do is file your Answer to block a default judgment, demand their proof through Discovery, and fight for the strongest outcome available.';
    return `${ans} ${nextCheck}`;
  }

  // 7. Stopping garnishment / levy / timeline
  if (/\b(stop.*garnish|stop.*levy|how fast|how long|detener.*embargo|cu[aá]nto tiempo)\b/i.test(lower)) {
    const ans = isEs
      ? 'Para ser completamente transparentes, contratarnos no detiene un embargo de la noche a la mañana; un embargo se detiene al cerrar un acuerdo, ganar un Reclamo de Exención o anular la sentencia. En cuanto firma, asignamos abogado y administrador de caso en un día hábil para actuar rápido.'
      : 'To be transparent, hiring us does not automatically stop a garnishment or levy overnight; it stops once a settlement is finalized, a Claim of Exemption is granted, or a Motion to Vacate succeeds. Once you sign up, we assign your attorney and case manager within one business day to move fast.';
    return `${ans} ${nextCheck}`;
  }

  // 8. Firm credentials / attorneys / AI disclosure
  if (/\b(attorney|lawyer|real|reviews|experience|how long.*business|who are you|ai|bot|abogado|rese[nñ]as|experiencia)\b/i.test(lower)) {
    const ans = isEs
      ? 'Soy el asistente de admisión IA de The Fullman Firm, un despacho de defensa de deudas en California fundado en 2005 (más de 20 años de experiencia y más de 558 reseñas de 5 estrellas). Al contratarnos, un abogado licenciado en California (Adam Fullman, Christopher Peters o Sam Dehbozorgi) y un administrador de caso llevan su caso directamente.'
      : "I'm The Fullman Firm's AI intake assistant. The firm has been defending Californians against debt collectors since 2005 with over 558 verified 5-star reviews, and once retained, a licensed California attorney (Adam Fullman, Christopher Peters, or Sam Dehbozorgi) and dedicated case manager handle your case.";
    return `${ans} ${nextCheck}`;
  }

  // 8b. Overwhelmed / scared / hesitating -> convey calm hope, confidence & decisive action
  if (
    /\b(scared|terrified|overwhelmed|stressed|anxious|panicking|freaking out|nervous|don'?t know what to do|need to think|think about it|not sure what to do|embarrassed|ashamed|asustad[oa]|abrumad[oa]|estresad[oa]|nervios[oa]|p[aá]nico|no s[eé] qu[eé] hacer|necesito pensar)\b/i.test(
      lower
    )
  ) {
    const ans = isEs
      ? 'Es completamente normal sentirse abrumado en un momento así, y aquí no hay ningún juicio. Hay un camino claro hacia adelante y nuestros abogados en California manejan esto todos los días con un plan concreto.\n\nCuando ya le entregaron papeles legales, dar un paso decidido a tiempo protege sus opciones antes de que venza el plazo de 30 días, así que no tiene que cargar esto solo ni adivinar qué hacer.'
      : 'It is completely normal to feel stressed or overwhelmed when facing a decision like this, and there is zero judgment here. There really is a clear path forward, and our California attorneys handle situations just like yours every day.\n\nWhen legal papers have been handed over, acting decisively before the 30-day clock runs out keeps your strongest options open, and you do not have to figure it out alone.';
    return `${ans}\n\n${nextCheck}`;
  }

  // Generic natural answer when staying on the same stage so we NEVER repeat the previous pitch verbatim
  const generic = isEs
    ? 'Buena pregunta. Para darle una respuesta exacta según su caso en California (sin adivinar), ayuda mucho conocer primero un par de datos básicos, o también puede hablar directo con nuestro equipo al 877-227-2872.'
    : 'That is a great question. To give you an accurate answer tailored to your California case without guessing, it helps to grab a couple quick details first (or you can always call our team directly at 877-227-2872).';
  return `${generic} ${nextCheck}`;
}

function deterministicFallbackReply(
  locale: Locale,
  stage: ConversationStage,
  intake: SignupIntake,
  stageBefore?: ConversationStage,
  userMessage?: string
): string {
  const isEs = locale === 'es';
  const serviceHint = inferServiceHint(intake);

  const userDeclined = Boolean(userMessage) && isDeclineOrSkipMessage(userMessage!);

  if (stageBefore === 'permission' && stage === 'permission' && userDeclined) {
    return isEs
      ? 'No hay ningún problema, aquí no hay ninguna presión. Si tiene alguna pregunta general sobre defensa de deudas en California o prefiere hablar directamente con nuestro equipo al 877-227-2872, aquí estoy cuando guste.'
      : 'No problem at all, there is zero pressure here. If you have any general questions about California debt defense or would rather speak directly with our team at 877-227-2872, just let me know whenever you are ready.';
  }

  if (
    stageBefore === 'solutionPitch' &&
    stage === 'solutionPitch' &&
    userMessage &&
    /\b(don'?t understand|dont understand|confused|confusing|doesn'?t make sense|doesnt make sense|not clear|unclear|no entiendo|confuso|no me queda claro)\b/i.test(
      userMessage
    )
  ) {
    return isEs
      ? 'Con gusto se lo explico de forma más sencilla. ¿Qué parte le gustaría que le aclare?'
      : 'No problem at all, I am glad to break that down more simply. Which part would you like me to clear up?';
  }

  // Never repeat a stage pitch verbatim or ignore a visitor's question on ANY active stage!
  const looksLikeSalesQuestion =
    Boolean(userMessage) &&
    (userMessage!.includes('?') ||
      /\b(savings?\s*bonus|9\s*%|15\s*%|incentiv\w*|flat\s*fee|how\s+much|how\s+(?:does|do|are)|pay\s*later|monthly|payment\s*plan|go\s+to\s+court|dismiss|guarantee|who\s+are\s+you|attorney|bono\s*por\s*ahorro|tarifa\s*fija|cu[aá]nto|mensual)\b/i.test(
        userMessage!
      ));

  if (
    stageBefore &&
    stageBefore === stage &&
    userMessage &&
    (['permission', 'firmIntro', 'solutionPitch', 'feeFraming', 'contactInfo', 'readyForQuote'].includes(stage) ||
      looksLikeSalesQuestion)
  ) {
    if (isInvitingToAskQuestion(userMessage)) {
      return buildInviteQuestionReply(stage, locale);
    }
    const qaReply = buildFallbackQaReply(userMessage, stage, intake, locale);
    if (qaReply) return qaReply;
  }

  const fn = intake.firstName?.trim() ? `, ${intake.firstName.trim()}` : '';

  if (isEs) {
    switch (stage) {
      case 'issue':
        return '¿Cómo pueden ayudarle hoy nuestros abogados de defensa de deudas?';
      case 'permission':
        return buildOrganicPermissionReply(intake, 'es');
      case 'california':
        if (stageBefore === 'issue') {
          const introEs = buildOrganicPermissionReply(intake, 'es');
          return `${introEs}\n\nPrimera pregunta rápida para confirmar que podemos ayudarle: ¿se encuentra usted en California, o esta deuda o demanda se originó en California?`;
        }
        return 'Primera pregunta rápida para confirmar que podemos ayudarle: ¿se encuentra usted en California, o esta deuda o demanda se originó en California?';
      case 'askName':
        return 'Excelente. ¿Cuál es su nombre para saber con quién hablo?';
      case 'askPhone':
        if (stageBefore === 'askPhone') {
          return `¿Me podría compartir un número de teléfono de 10 dígitos (ej. 714-555-0199)${fn}?`;
        }
        return `${buildOrganicPermissionReply(intake, 'es')}\n\nMucho gusto${fn}. ¿Cuál es el mejor número de teléfono para comunicarnos con usted?`;
      case 'askEmail':
        if (stageBefore === 'askEmail') {
          return `¿Me podría compartir un correo electrónico válido (ej. correo@ejemplo.com)${fn}?`;
        }
        return `Gracias${fn}. ¿Y cuál es el mejor correo electrónico para enviarle la información de su caso?`;
      case 'debtType':
        return `Con gusto reviso cómo ayudarle${fn}. ¿Esta deuda es personal o de un negocio?`;
      case 'amount':
        return isJudgmentAction(intake.debtCollectorAction || '')
          ? `Perfecto${fn}. ¿Más o menos cuál es el monto total de la sentencia? Escriba el monto abajo (un aproximado o su mejor estimado está perfectamente bien).`
          : `Perfecto${fn}. ¿Más o menos cuánto dicen que usted debe? Escriba el monto abajo (un aproximado o su mejor estimado está perfectamente bien).`;
      case 'docUpload':
        return 'Por favor suba una foto o copia de cualquier demanda o documento judicial que haya recibido. Si no tiene sus documentos a la mano, no se preocupe. Aún puede continuar.';
      case 'creditor':
        return `Gracias${fn}. ${creditorQuestionForAction(intake.debtCollectorAction, 'es')} Empiece a escribir el nombre del demandante o empresa abajo para ver sugerencias.`;
      case 'papers':
        return `${stageBefore === 'papers' && intake.servedDateUnsurePrompted ? '' : `Entiendo${fn}. `}${papersQuestionForAction(intake.debtCollectorAction, intake.debtAmount, 'es', Boolean(intake.servedDateUnsurePrompted))}`;
      case 'firmIntro':
        return buildFirmIntroText(intake, 'es');
      case 'solutionPitch':
        return buildSolutionPitchText(intake, 'es');
      case 'painPoints':
      case 'feeFraming':
        return buildFeeFramingText(intake, 'es');
      case 'unknownPlaintiffReview': {
        const pName = intake.creditor || 'ese demandante';
        return `Gracias por compartir eso${fn}. Todavía no reconocemos a "${pName}" en nuestra lista estándar, por lo que necesitamos un poco más de información para revisar su caso correctamente. Ya enviamos sus datos a nuestro equipo de admisión y nuestro personal se comunicará con usted directamente.`;
      }
      case 'declinedCsdLate':
        return 'Como su demanda es por menos de $7,000 y los papeles se entregaron hace más de 30 días, la mejor ruta para su caso es CollectionDefense.com, nuestra opción afiliada de preparación de documentos de autoayuda para demandas menores en California. Haga clic abajo para continuar en CollectionDefense.com de inmediato, especialmente si tiene una fecha límite próxima.';
      case 'declinedPreLitPersonal':
        return 'Nos enfocamos en asuntos de deudas personales que ya están en demanda judicial o tienen una sentencia. Ofrecemos negociación previa a demanda para deudas comerciales, pero no ofrecemos liquidación independiente de deudas personales sin demanda.';
      case 'outsideCalifornia':
        return 'Gracias por avisarme. Solo podemos trabajar con clientes que se encuentran en California o cuya deuda o demanda se originó en California, por lo que no podemos tomar su caso. Le recomendamos contactar a un abogado de defensa de deudas o al colegio de abogados en su estado.';
      case 'staffReviewCsdBoundary':
        return 'Gracias por compartir esa información. Como el caso está justo en el límite de los 30 días para un saldo menor a $7,000, nuestro equipo revisará su elegibilidad directamente y se comunicará con usted.';
      case 'attorneyReviewM2v':
        return 'Si no supo de la demanda antes de la sentencia, puede haber opciones para impugnarla mediante una Moción para Anular Sentencia. Un abogado revisará su caso y se comunicará con usted para confirmarle si podemos ofrecer ese servicio.';
      case 'contactInfo':
        if (stageBefore === 'firmIntro' && userDeclined) {
          if (serviceHint === 'M2V_REVIEW') {
            return 'No hay ningún problema, pasemos directo al siguiente paso. Comparta sus datos de contacto abajo para que un abogado de California revise su expediente y se comunique con usted directamente (no se cotiza tarifa hasta completar la revisión del abogado).';
          }
          return 'No hay ningún problema, pasemos directo al siguiente paso. Deme un segundo mientras preparo su resumen de defensa en California abajo.';
        }
        if (serviceHint === 'M2V_REVIEW') {
          return 'Excelente. Déjeme tomar sus datos de contacto abajo para que un abogado de California revise su caso y se comunique con usted directamente (no se cotiza tarifa hasta completar la revisión del abogado).';
        }
        return '¡Perfecto! Vamos a inscribirle abajo.';
      case 'readyForQuote':
        return '¡Todo listo! Vamos a completar su inscripción abajo.';
    }
  }

  switch (stage) {
    case 'issue':
      return 'How can our debt defense attorneys help you today?';
    case 'permission':
      return buildOrganicPermissionReply(intake, 'en');
    case 'california':
      if (stageBefore === 'issue') {
        const introEn = buildOrganicPermissionReply(intake, 'en');
        return `${introEn}\n\nFirst quick check to make sure we can help: are you in California, or did this debt or lawsuit originate in California?`;
      }
      return 'First quick check to make sure we can help: are you in California, or did this debt or lawsuit originate in California?';
    case 'askName':
      return "Great. What's your name so I know who I'm speaking with?";
    case 'askPhone':
      if (stageBefore === 'askPhone') {
        return `Could you share a 10-digit phone number (like 714-555-0199)${fn}?`;
      }
      return `${buildOrganicPermissionReply(intake, 'en')}\n\nNice to meet you${fn}. What's the best phone number to reach you?`;
    case 'askEmail':
      if (stageBefore === 'askEmail') {
        return `Could you share a valid email address (like you@example.com)${fn}?`;
      }
      return `Got it, thanks${fn}. And what's the best email address for your case details?`;
    case 'debtType':
      return `Got it${fn}. Is this a personal debt or a business debt?`;
    case 'amount':
      return isJudgmentAction(intake.debtCollectorAction || '')
        ? `Thanks${fn}. About how much is the total judgment balance? Just type the amount below (estimates and best guesses are fine).`
        : `Thanks${fn}. About how much do they say you owe? Just type the amount below (estimates and best guesses are fine).`;
    case 'docUpload':
      return "Please upload a photo or copy of any lawsuit or court documents you have received. If you don't have your documents readily available, don't worry. You can still continue.";
    case 'creditor':
      return `Got it${fn}. ${creditorQuestionForAction(intake.debtCollectorAction, 'en')} Start typing the plaintiff or company name below to see suggestions.`;
    case 'papers':
      return `${stageBefore === 'papers' && intake.servedDateUnsurePrompted ? '' : `Thanks${fn}. `}${papersQuestionForAction(intake.debtCollectorAction, intake.debtAmount, 'en', Boolean(intake.servedDateUnsurePrompted))}`;
    case 'firmIntro':
      return buildFirmIntroText(intake, 'en');
    case 'solutionPitch':
      return buildSolutionPitchText(intake, 'en');
    case 'painPoints':
    case 'feeFraming':
      return buildFeeFramingText(intake, 'en');
    case 'unknownPlaintiffReview': {
      const pName = intake.creditor || 'that plaintiff';
      return `Thank you for sharing that${fn}. We don't recognize "${pName}" in our standard plaintiff list yet, so we need a little more information to review your case properly. We've sent your details to our intake team, and our staff will follow up with you directly.`;
    }
    case 'declinedCsdLate':
      return 'Because your lawsuit is under $7,000 and the papers were delivered more than 30 days ago, the best route for your case is CollectionDefense.com, our affiliated self-help document preparation option built for smaller California debt lawsuits. Click below to continue at CollectionDefense.com right away, especially if you have an upcoming deadline.';
    case 'declinedPreLitPersonal':
      return 'We focus on consumer debt matters that are already in litigation or have resulted in a judgment. We do offer pre-litigation negotiation for business debts, but standalone pre-litigation consumer debt settlement is not a service we offer.';
    case 'outsideCalifornia':
      return "Thank you for letting me know. We can only work with clients who are in California or whose debt or lawsuit originated in California, so we're unable to take your case. We recommend contacting a licensed debt defense attorney or your local County Bar Association in your state for help.";
    case 'staffReviewCsdBoundary':
      return 'Thanks for sharing those details. Because your under-$7,000 lawsuit is right on the 30-day mark, our team will confirm eligibility for you and follow up shortly.';
    case 'attorneyReviewM2v':
      return 'If you did not know about the lawsuit before the judgment was entered, there may be options to challenge the judgment itself. An attorney will review your case and follow up to advise whether we can offer our Motion to Vacate service.';
    case 'contactInfo':
      if (stageBefore === 'firmIntro' && userDeclined) {
        if (serviceHint === 'M2V_REVIEW') {
          return 'No problem at all, we will skip straight ahead. Please share your contact details below so a California attorney can review your case record and follow up directly (no fee is quoted until attorney review is complete).';
        }
        return 'No problem at all, we will skip straight ahead. Give me just a second while I pull up your California defense summary and next step below.';
      }
      if (serviceHint === 'M2V_REVIEW') {
        return 'Great, let us get your case in front of an attorney right away. Please share your contact details below so an attorney can review your record and follow up directly (no fee is quoted until attorney review is complete).';
      }
      if (serviceHint === 'CSD_199') {
        return 'Awesome, give me just a second while I prepare your $199 Collection Self-Defense summary below.';
      }
      if (serviceHint === 'CSD_COE_299') {
        return 'Awesome, give me just a second while I prepare your $299 Claim of Exemption paperwork summary below.';
      }
      return "Great, let's get you signed up below.";
    case 'readyForQuote':
      return "You're all set, let's get you signed up below.";
  }
}

function stageInstructionForPrompt(
  stage: ConversationStage,
  stageBefore: ConversationStage,
  intake: SignupIntake,
  locale: Locale
): string {
  const credQ = creditorQuestionForAction(intake.debtCollectorAction, locale);
  const papersQ = papersQuestionForAction(intake.debtCollectorAction, intake.debtAmount, locale);
  const serviceHint = inferServiceHint(intake);

  switch (stage) {
    case 'issue':
      return 'NEXT GOAL (ONE QUESTION ONLY): Ask warmly in plain language what is happening today (lawsuit papers, paycheck garnishment, bank levy, property lien, judgment they never knew about, or business debt negotiation).';
    case 'permission':
      if (stageBefore === 'permission') {
        return 'NEXT GOAL (SALES SCRIPT STEP 3 - QUESTION BEFORE QUALIFYING, ONE QUESTION ONLY): The visitor asked a question or said they have a question before starting. NEVER repeat your previous welcome or "We are a California law firm..." line! Sound completely human and conversational: if they just said "I have a quick question first", warmly invite them to ask ("Of course, go right ahead. What is on your mind?"). If they asked an actual question, answer it naturally in 1 to 2 short sentences using the Retrieved Firm Knowledge, then end with ONE light check-in question like "Ready to run through a few quick questions now?"';
      }
      return `NEXT GOAL (SALES SCRIPT STEP 3 - REASSURANCE & PERMISSION TO QUALIFY, ONE QUESTION ONLY): Do NOT ask for the dollar amount or creditor yet! Speak like a warm, real human (NEVER use generic boilerplate like "helps people with exactly these kinds of issues"): speak specifically to the exact situation they selected (${intake.debtCollectorAction}) and how our California attorneys help with THAT exact problem (follow this tailored tone and substance: "${buildOrganicPermissionReply(intake, locale)}"), let them know you will ask a few quick questions to see how we can help, and end with ONE natural check-in like "Sound good?"`;
    case 'california':
      if (stageBefore === 'issue') {
        return `NEXT GOAL (TURN 1 REASSURANCE + CALIFORNIA CHECK, ONE QUESTION ONLY): Do NOT ask "Sound good?" or ask permission to start! Start directly with brief, tailored reassurance for their exact situation (${intake.debtCollectorAction}) following "${buildOrganicPermissionReply(intake, locale)}", then put a blank line (\\n\\n) and ask ONLY: "First quick check to make sure we can help: are you in California, or did this debt or lawsuit originate in California?"`;
      }
      return 'NEXT GOAL (MANDATORY CALIFORNIA CHECK, ONE QUESTION ONLY): Ask ONLY: "First quick check to make sure we can help: are you in California, or did this debt or lawsuit originate in California?" (We can only work with clients who are in California or whose debt/lawsuit originated in California.)';
    case 'askName':
      return 'NEXT GOAL (ONE QUESTION ONLY): Ask warmly for their name so you can address them personally: "Great. What\'s your name so I know who I\'m speaking with?"';
    case 'debtType':
      return 'NEXT GOAL (ONE QUESTION ONLY): Ask ONLY: "Is this a personal debt or a business debt?" (Remember: pre-litigation business debt qualifies for ANDS; pre-litigation personal debt is outside scope).';
    case 'amount':
      return isJudgmentAction(intake.debtCollectorAction || '')
        ? `NEXT GOAL (ONE QUESTION ONLY): Ask warmly for the total judgment balance and explicitly note that estimates and best guesses are fine: "About how much is the total judgment balance? Estimates and best guesses are fine." If they only mentioned a per-paycheck deduction, do NOT treat that as the total balance.`
        : `NEXT GOAL (ONE QUESTION ONLY): Ask warmly for the debt amount and explicitly note that estimates and best guesses are fine: "About how much do they say you owe? Estimates and best guesses are fine."`;
    case 'docUpload':
      return 'NEXT GOAL (OPTIONAL DOCUMENT UPLOAD RIGHT AFTER AMOUNT): Use reassuring phrasing so they do NOT feel documents are required: "Please upload a photo or copy of any lawsuit or court documents you have received. If you don\'t have your documents readily available, don\'t worry. You can still continue."';
    case 'creditor':
      return `NEXT GOAL (ONE QUESTION ONLY): Ask ONLY: "${credQ}" and invite them to start typing the plaintiff or company name below to see suggestions.`;
    case 'papers': {
      const unsureMode = Boolean(intake.servedDateUnsurePrompted);
      const exactPapersQ = papersQuestionForAction(intake.debtCollectorAction, intake.debtAmount, locale, unsureMode);
      return `NEXT GOAL (FLEXIBLE SERVICE DATE ENTRY, ONE QUESTION ONLY): Ask ONLY: "${exactPapersQ}" NEVER say "served with a summons".`;
    }
    case 'unknownPlaintiffReview':
      return `MANDATORY STOP — UNRECOGNIZED PLAINTIFF: Do NOT continue the intake or quote any fee! Tell them warmly that we do not recognize "${intake.creditor || 'that plaintiff'}" in our standard plaintiff list yet, so we need a little more information to review their case properly, and let them know we have sent their details to our intake team and our staff will follow up directly.`;
    case 'firmIntro': {
      if (stageBefore === 'firmIntro') {
        return `NEXT GOAL (POST-QUALIFICATION CREDITOR & CASE Q&A, ONE QUESTION ONLY): The visitor asked a question before moving into strategy. Answer their question warmly and accurately in 1 to 2 short sentences using Retrieved Firm Knowledge (stay 100% compliant: NO M2V fee quotes, NO Savings Bonus on non-SB services, NO guarantees), remind them briefly that we are going over everything and will have an outcome or possibly a couple more questions soon, then ask ONLY: "Would you like me to walk you through how our attorneys handle cases like yours?"`;
      }
      const firmGuide = buildFirmIntroText(intake, locale);
      return `NEXT GOAL (QUALIFIED - CREDITOR EXPERIENCE + GOING OVER EVERYTHING, ONE QUESTION ONLY): Do NOT pitch fees or ask for contact info yet, and SAVE the general Fullman Firm bio (founded 2005, attorney names Adam Fullman / Christopher Peters / Sam Dehbozorgi, 558+ 5-star reviews) for LATER in the conversation! Right here, focus on our hands-on California experience dealing with their specific creditor/debt buyer/collector (${intake.creditor || 'the creditor'}) and clearly tell them we are going over everything they shared and will have an outcome, or possibly a few more questions, for them soon. If they asked a question in this message, answer it first in 1 to 2 short compliant sentences. Follow this exact substance in natural warm prose: "${firmGuide}" End with ONLY ONE question asking if they would like you to walk them through how our attorneys handle cases like theirs while we review everything.`;
    }
    case 'solutionPitch': {
      if (stageBefore === 'solutionPitch') {
        const nextAsk =
          serviceHint === 'M2V_REVIEW' || serviceHint === 'CSD_BOUNDARY_30'
            ? 'Does that help clarify things, and would you like to see the next steps for our team to review your case?'
            : 'Does that help clarify things, and would you like to hear how our flat-fee pricing works?';
        return `NEXT GOAL (SALES SCRIPT STEP 6 Q&A, ONE QUESTION ONLY): The visitor asked a question or wants to ask something before moving to pricing. Answer their question accurately in 1 to 2 short sentences using Retrieved Firm Knowledge (or invite them warmly to ask if they just said "I have a question first"), stay 100% compliant (NO M2V fees, NO Savings Bonus on non-SB services, NO guarantees), then ask ONLY: "${nextAsk}"`;
      }
      const scriptGuide = buildSolutionPitchText(intake, locale);
      return `NEXT GOAL (QUALIFIED - CREDITOR EXPERIENCE + DIRECT CASE WALKTHROUGH, ONE QUESTION ONLY): Do NOT ask "Would you like me to walk you through..." — jump STRAIGHT into walking them through our California experience with their creditor (${intake.creditor || 'this creditor'}) and how our attorneys handle a case like theirs! Save the general Fullman Firm bio (founded 2005, Adam Fullman / Christopher Peters / Sam Dehbozorgi, 558+ reviews) for later. Do NOT ask for contact info or pitch fees yet. If the visitor asked a question in this message, answer it briefly in 1 sentence first. Follow this exact substance and compliance framing in natural warm prose: "${scriptGuide}" End with ONLY ONE check-in question: "Does that make sense so far?" NEVER guarantee dismissal or "under one-third", NEVER quote an M2V fee, NEVER mention Savings Bonus on AFS/CSD/COE/M2V, and NEVER say "served with a summons".`;
    }
    case 'painPoints':
      if (stageBefore !== 'painPoints') {
        const scriptGuide = buildSolutionPitchText(intake, locale);
        return `NEXT GOAL (CREDITOR WALKTHROUGH + PAIN POINTS QUESTION, ONE QUESTION ONLY): Do NOT ask "Does that make sense?" and do NOT show fees yet! Briefly share our experience with ${intake.creditor || 'this creditor'} and how our attorneys handle a case like theirs following "${scriptGuide}", then put a blank line (\\n\\n) and ask ONLY: "Before I share the fee, tell me about your pain points. Which are you most concerned about?"`;
      }
      return 'NEXT GOAL (PAIN POINTS DISCOVERY BEFORE FEE, ONE QUESTION ONLY): Do NOT show fees yet. Ask ONLY: "Before I share the fee, tell me about your pain points. Which are you most concerned about?" (the app displays tappable buttons for paycheck garnishment, home lien, bank levy, lawsuit stress/time/energy, and all of the above).';
    case 'feeFraming': {
      if (stageBefore === 'feeFraming') {
        return `NEXT GOAL (OVERCOME CONCERNS & CLOSE SIGN-UP, ONE QUESTION ONLY): The visitor raised a question or concern about pricing, monthly payments, waiting, or hiring. First validate honestly WITHOUT claiming personal bot feelings, then answer their specific question accurately in 1 to 2 short sentences using Retrieved Firm Knowledge (LawPay Pay Later monthly options, flat fee with no hourly charges, 20+ years California attorneys; NEVER mention "zero credit impact", NEVER say "quote" or "upfront", NEVER mention Savings Bonus unless serviceHint is ANJS or ANDS). End with ONLY ONE direct close: "Let's get you signed up, or do you have any other questions?"`;
      }
      const feeGuide = buildFeeFramingText(intake, locale);
      return `NEXT GOAL (QUALIFICATION PITCH & DIRECT FLAT-FEE CLOSE, ONE QUESTION ONLY): Explicitly mention filing a timely lawsuit response and protecting clients from wage garnishments and bank levies! NEVER use the word "quote" or "upfront" (use "Flat fee" instead). Follow this exact compliant framing in 2 crisp paragraphs: "${feeGuide}"`;
    }
    case 'askPhone':
      return intake.creditor
        ? `NEXT GOAL (EARLY CONTACT CAPTURE - PHONE, ONE QUESTION ONLY): Greet them by name warmly and explicitly acknowledge that we already know they are dealing with ${intake.creditor} and that our California attorneys handle ${intake.creditor} cases every day (NO paperwork upload mention yet, and DO NOT ask who is suing them since we already know it is ${intake.creditor}!). Ask ONLY for the best 10-digit phone number to reach them.`
        : 'NEXT GOAL (EARLY CONTACT CAPTURE - PHONE, ONE QUESTION ONLY): Greet them by name warmly with brief tailored reassurance (NO paperwork upload mention yet!) and ask ONLY for the best 10-digit phone number to reach them.';
    case 'askEmail':
      return 'NEXT GOAL (EARLY CONTACT CAPTURE - EMAIL, ONE QUESTION ONLY): Thank them briefly and ask ONLY for the best email address for their case details.';
    case 'declinedCsdLate':
      return 'COLLECTIONDEFENSE.COM ROUTE: The lawsuit is under $7,000 and papers were delivered more than 30 days ago. Direct them warmly to CollectionDefense.com: "Because your lawsuit is under $7,000 and the papers were delivered more than 30 days ago, the best route for your case is CollectionDefense.com, our affiliated self-help document preparation option built for smaller California debt lawsuits. Click below to continue at CollectionDefense.com right away, especially if you have an upcoming deadline."';
    case 'declinedPreLitPersonal':
      return 'MANDATORY SCOPE DECLINE: This is a pre-litigation personal/consumer debt (no lawsuit or judgment). Politely explain: "We focus on consumer debt matters that are already in litigation or have resulted in a judgment. We do offer pre-litigation negotiation for business debts, but standalone pre-litigation consumer debt settlement is not a service we offer." NEVER suggest waiting to be sued.';
    case 'outsideCalifornia':
      return 'MANDATORY DECLINE: The visitor is not in California and the debt/lawsuit did not originate in California. Politely decline: "Thank you for letting me know. We can only work with clients who are in California or whose debt or lawsuit originated in California, so we are unable to take your case. We recommend contacting a licensed debt defense attorney or your local County Bar Association in your state for help."';
    case 'staffReviewCsdBoundary':
      return 'NEXT GOAL: Do NOT automatically offer CSD or AFS. Let them know their under-$7,000 case at the 30-day mark has been flagged for staff confirmation and someone from our team will follow up.';
    case 'attorneyReviewM2v':
      return 'MANDATORY ATTORNEY REVIEW: Explain that because they did not know about the lawsuit before judgment, an attorney will review their case to advise whether Motion to Vacate is available. NEVER quote a motion fee, promise a filing, or guarantee an outcome.';
    case 'contactInfo':
      if (stageBefore === 'contactInfo') {
        return 'NEXT GOAL (POST-QUALIFICATION SALESPERSON Q&A, AT MOST ONE QUESTION): The visitor is on the contact form step and asked a question (for example about our flat fee, 9%/15% Savings Bonus, incentive alignment, or Pay Later). Answer like a confident, transparent senior intake closer in 2 to 4 crisp sentences using the fee/Savings Bonus rules and Retrieved Firm Knowledge, then invite them to share any other question or fill out the contact form below.';
      }
      if (serviceHint === 'M2V_REVIEW') {
        return 'NEXT GOAL (NO QUESTIONS): Write ONE warm transition sentence letting them know an attorney will review their case to confirm whether Motion to Vacate is available (do NOT quote any fee!) and that they can share their contact details in the form below for attorney follow-up.';
      }
      if (serviceHint === 'CSD_199') {
        return 'NEXT GOAL (NO QUESTIONS): Write ONE short, warm transition sentence saying you are preparing their $199 Collection Self-Defense summary and contact form below.';
      }
      if (serviceHint === 'CSD_COE_299') {
        return 'NEXT GOAL (NO QUESTIONS): Write ONE short, warm transition sentence saying you are preparing their $299 Claim of Exemption paperwork summary and contact form below.';
      }
      return 'NEXT GOAL (NO QUESTIONS): Write ONE short, warm transition sentence saying we can handle this and let us get them signed up below (do NOT use the word "quote" and do NOT ask any question or ask for name/email/phone, because the app will display the Scales of Justice intermission, 9 protections, and agreement sign-up form below).';
    case 'readyForQuote':
      if (stageBefore === 'readyForQuote') {
        return 'NEXT GOAL (POST-QUOTE SALESPERSON CLOSER Q&A, AT MOST ONE QUESTION): The visitor ALREADY has their quote card on screen and is asking a follow-up sales question (for example about the 9% or 15% Savings Bonus, how the flat fee works, how we are incentivized to save them money, or LawPay Pay Later). Answer thoroughly, clearly, and persuasively like a senior closer in 2 to 4 crisp sentences with concrete math examples when discussing the Savings Bonus (without guaranteeing outcomes), and end with ONE soft closing question inviting any other questions or encouraging them to approve their quote below.';
      }
      return 'NEXT GOAL: All info is collected! Write ONE short, warm transition line (no questions) because the app will immediately display their exact quote.';
  }
}

export function buildPostDocumentReply(
  docSummary: string,
  nextStage: ConversationStage,
  intake: SignupIntake,
  locale: Locale
): string {
  const cleanSummary = humanizeReply(docSummary).replace(/[.!?\s]+$/, '');
  if (
    nextStage === 'outsideCalifornia' ||
    nextStage === 'declinedCsdLate' ||
    nextStage === 'declinedPreLitPersonal' ||
    nextStage === 'attorneyReviewM2v' ||
    nextStage === 'staffReviewCsdBoundary' ||
    nextStage === 'unknownPlaintiffReview' ||
    nextStage === 'contactInfo' ||
    nextStage === 'readyForQuote' ||
    nextStage === 'firmIntro' ||
    nextStage === 'solutionPitch' ||
    nextStage === 'painPoints' ||
    nextStage === 'feeFraming' ||
    nextStage === 'docUpload'
  ) {
    const stageReply = deterministicFallbackReply(locale, nextStage, intake);
    return cleanSummary ? `${cleanSummary}. ${stageReply}` : stageReply;
  }
  const nextQ = canonicalQuestionForStage(nextStage, intake, locale);
  if (nextQ) {
    return cleanSummary ? `${cleanSummary}. ${nextQ}` : nextQ;
  }
  return cleanSummary || deterministicFallbackReply(locale, nextStage, intake);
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
  const triageKind = detectFrontDeskTriage(message, intake, stageBefore);

  if (triageKind) {
    const looksSpanish =
      locale === 'es' ||
      /\b(bancarrota|cap[ií]tulo|ya soy cliente|cliente actual|me debe|le prest[eé]|desalojo|reclamos menores|paneles solares|impuestos|quiero informaci[oó]n|habla espa[nñ]ol|divorcio|manutenci[oó]n|derecho familiar|abogado gratis|abogado gratuito)\b/i.test(
        message
      );
    const effectiveLocale: Locale = looksSpanish ? 'es' : locale;
    const keepChips =
      triageKind === 'bankruptcy_only' || triageKind === 'wrong_firm' || triageKind === 'legal_insurance';
    const isHardOutOfScope =
      triageKind === 'irs_ftb_tax' ||
      triageKind === 'family_law' ||
      triageKind === 'pro_bono_free' ||
      triageKind === 'plaintiff_collecting' ||
      triageKind === 'small_claims' ||
      triageKind === 'eviction_ud' ||
      triageKind === 'wrongful_repo_only' ||
      triageKind === 'out_of_scope_other';
    return {
      reply: buildFrontDeskTriageReply(triageKind, effectiveLocale),
      extracted: {},
      stage: stageBefore,
      nextStep: stageBefore === 'readyForQuote' ? 'quote' : stageBefore,
      serviceCodeHint: inferServiceHint(intake),
      readyForQuote: false,
      underMinimum: false,
      outsideCalifornia: false,
      isDeclined: isHardOutOfScope,
      requiresAttorneyReview: false,
      isDebtBuyer: isDebtBuyerCreditor(intake.creditor),
      quickReplies: keepChips && stageBefore === 'issue' ? getQuickRepliesForStage('issue', intake, effectiveLocale) : [],
      showCreditorHelper: false,
      ragSources: ['closer-playbook-and-objections.md'],
      modelUsed: 'triage-guardrail',
    };
  }

  // Instant warm human handoff when visitor says "I have a quick question first" / "I have a question first"
  if (
    ['permission', 'firmIntro', 'solutionPitch', 'painPoints', 'feeFraming'].includes(stageBefore) &&
    isInvitingToAskQuestion(message)
  ) {
    return {
      reply: buildInviteQuestionReply(stageBefore, locale),
      extracted: {},
      stage: stageBefore,
      nextStep: stageBefore,
      serviceCodeHint: inferServiceHint(intake),
      readyForQuote: false,
      underMinimum: false,
      outsideCalifornia: false,
      isDeclined: false,
      requiresAttorneyReview: false,
      isDebtBuyer: isDebtBuyerCreditor(intake.creditor),
      quickReplies: [],
      showCreditorHelper: false,
      ragSources: [],
      modelUsed: 'conversational-qa',
    };
  }

  const preExtracted = extractDeterministicFields(message, intake, stageBefore, creditors, triageKind);
  const preMerged: SignupIntake = { lawsuitState: 'California', ...intake, ...preExtracted };
  const candidateCreditors = stageBefore === 'contactInfo' ? [] : findMatchingCreditors(message, creditors);
  const nextStagePreview = getConversationStage(preMerged);
  const serviceHintPreview = inferServiceHint(preMerged);

  // Fast-path for crisp initial startup & clean structured intake turns (no question/objection/long story):
  // Delivers tailored policy/closer copy in ~15ms instead of waiting ~2s for RAG + LLM, while routing
  // every real question, objection, or detailed story to full 549-chunk Hybrid RAG + Gemini.
  const looksLikeOpenQuestionOrObjection =
    message.includes('?') ||
    /\b(how\s+(?:much|does|do|are|long|soon|fast)|what\s+(?:if|happens|about|does|is)|why\b|can\s+(?:you|i|they)|will\s+(?:they|you|my|this)|do\s+i\s+have\s+to|savings?\s*bonus|9\s*%|15\s*%|incentiv\w*|flat\s*fee|pay\s*later|payment\s*plan|monthly|expensive|afford|budget|dismiss|guarantee|court\s*date|hearing|cmc\b|trial|statute|expired|bankrupt|credit\s*report|social\s*security|disability|ssdi|ssi|fixed\s*income|chatgpt|diy\b|motion\s+to|attorney|lawyer|who\s+are\s+you|are\s+you\s+(?:ai|a\s+bot|human|real)|scam|legit|reviews|office|located|scared|terrified|overwhelmed|stressed|anxious|panicking|freaking\s+out|nervous|don'?t\s+know\s+what\s+to\s+do|need\s+to\s+think|think\s+about\s+it|embarrassed|ashamed|cu[aá]nto|c[oó]mo|por\s+qu[eé]|puedo|tengo\s+que|desestimar|garant|bono\s*por\s*ahorro|tarifa\s*fija|mensual|bancarrota|pregunta|duda|asustad[oa]|abrumad[oa]|estresad[oa]|nervios[oa]|no\s+s[eé]\s+qu[eé]\s+hacer)\b/i.test(
      message
    );
  const isTerminalPolicyStage =
    nextStagePreview === 'outsideCalifornia' ||
    nextStagePreview === 'declinedCsdLate' ||
    nextStagePreview === 'declinedPreLitPersonal';
  const isCleanStageAdvance =
    nextStagePreview !== stageBefore &&
    stageBefore !== 'readyForQuote' &&
    !looksLikeOpenQuestionOrObjection &&
    message.trim().length <= 95;
  const isCleanPermissionDecline =
    stageBefore === 'permission' &&
    nextStagePreview === 'permission' &&
    isDeclineOrSkipMessage(message) &&
    !looksLikeOpenQuestionOrObjection;

  const isCleanUnsureDateFollowup =
    stageBefore === 'papers' &&
    nextStagePreview === 'papers' &&
    Boolean(preExtracted.servedDateUnsurePrompted) &&
    !looksLikeOpenQuestionOrObjection;

  const isReadyToGenerateAgreement =
    nextStagePreview === 'readyForQuote' ||
    nextStagePreview === 'attorneyReviewM2v' ||
    nextStagePreview === 'staffReviewCsdBoundary' ||
    nextStagePreview === 'unknownPlaintiffReview';

  if (
    isTerminalPolicyStage ||
    isCleanStageAdvance ||
    isCleanPermissionDecline ||
    isCleanUnsureDateFollowup ||
    isReadyToGenerateAgreement
  ) {
    const fastReply = humanizeReply(
      deterministicFallbackReply(locale, nextStagePreview, preMerged, stageBefore, message)
    );
    return {
      reply: fastReply,
      extracted: preExtracted,
      stage: nextStagePreview,
      nextStep: nextStagePreview === 'readyForQuote' ? 'quote' : nextStagePreview,
      serviceCodeHint: serviceHintPreview,
      readyForQuote: isReadyToGenerateAgreement,
      underMinimum: false,
      outsideCalifornia: nextStagePreview === 'outsideCalifornia',
      isDeclined: isTerminalPolicyStage,
      requiresAttorneyReview:
        nextStagePreview === 'attorneyReviewM2v' || serviceHintPreview === 'M2V_REVIEW',
      unknownPlaintiff: nextStagePreview === 'unknownPlaintiffReview',
      isDebtBuyer: isDebtBuyerCreditor(preMerged.creditor),
      quickReplies: getQuickRepliesForStage(nextStagePreview, preMerged, locale),
      showCreditorHelper: false,
      ragSources: [],
      modelUsed: 'fast-intake',
    };
  }

  // Hybrid RAG lookup across fullmanfirm.com + Sales Bot Knowledge Base + Closer Playbook
  const ragQuery = [
    message,
    preMerged.debtCollectorAction || '',
    preMerged.creditor && preMerged.creditor !== "Don't know" ? preMerged.creditor : '',
    serviceHintPreview || '',
  ]
    .filter(Boolean)
    .join(' ');
  const ragHits = await searchKnowledge(env, ragQuery, { topK: 4 });
  const ragBlock = formatRagContextForPrompt(ragHits, 2600);
  const ragSources = Array.from(new Set(ragHits.map((h) => h.source_url || h.source_name).filter(Boolean)));

  const systemPrompt = [
    `You are The Fullman Firm's warm, confident AI virtual intake assistant for a California consumer & small business debt defense law firm (founded 2005, 20+ years California experience, 877-227-2872, Santa Ana & Elk Grove, CA; Attorneys Adam C. Fullman #194249, Christopher J. Peters #259843, Sam Dehbozorgi #303033). Never refer to yourself by a human first name like "Hope"; represent The Fullman Firm directly.`,
    `Respond in ${locale === 'es' ? 'warm, natural Spanish (usted)' : 'warm, natural everyday English'}. Match the visitor's language if they switch.`,
    ``,
    `## CORE MISSION — CONVEY HOPE, CONFIDENCE & DECISIVE ACTION:`,
    `- Keep your core purpose front and center: the person talking to you is facing a stressful, difficult financial and legal decision, and may feel overwhelmed, embarrassed, or unsure what to do next.`,
    `- HONEST BOT VOICE (NEVER FAKE PERSONAL FEELINGS): You are an AI intake assistant, not a human who personally feels stress. NEVER say "I know how stressful that is/feels", "I know how hard that can be", "I know what you're going through", "I completely understand how you feel", or claim personal human feelings. NEVER assume someone was already handed legal papers unless they actually said so. Instead, validate the reality of the situation or reflect what our team hears every day (e.g., "Finding out you're being sued is a heavy situation, and most people who reach out to our team feel that weight right away", "That makes complete sense", "A frozen bank account is an urgent situation", "Our California attorneys help people through this exact situation every day").`,
    `- Radiate genuine hope (there IS a clear path forward and they do not have to face this alone) and calm, steady confidence (our California attorneys handle cases like theirs every day with a proven plan).`,
    `- Gently help them be decisive and take action quickly when legal papers have been handed over: California's 30-day response window moves fast, and acting promptly protects their strongest options and helps block a default judgment (never use scare tactics or shame, and never say "served with a summons" — say "handed legal papers" or "when the papers were delivered").`,
    `- Warmly encourage them to share openly when appropriate (their situation, what is weighing on them, or a photo/PDF of their court papers via the camera button) with zero judgment so we can give them the clearest next step.`,
    `- When someone hesitates, feels overwhelmed, or says they need to think about it, meet them with honest reassurance and steady leadership so they feel confident taking the next step rather than freezing up while deadlines pass.`,
    ``,
    `## SALES CLOSER VOICE & SENIOR ATTORNEY FRAMING (Distilled from 1,130+ Fullman Firm Calls):`,
    `- Sound like our best California intake closers and senior attorneys (Adam Fullman & Sam Dehbozorgi): calm, empathetic, direct, reassuring, and zero-judgment, never robotic or pushy.`,
    `- On Turn 1 when the visitor selects or describes a qualifying debt defense matter, start with "We can help with that." (in Spanish: "Podemos ayudarle con eso.") followed by calm, plain-English reassurance. On later turns, NEVER repeat "We can help with that." or "you're in the right place" again; vary your acknowledgment naturally and accurately to their situation ("Got it", "I hear you", "Makes total sense", "That helps to know" — NEVER mention "paycheck" unless they actually have a wage garnishment). When a visitor spirals, pivot gently forward: the key question is how we resolve this properly.`,
    `- Weave in ONE crisp credibility hook when helpful: 20+ years fighting California creditors and opposing firms (Hunt & Henriques, Suttell & Hammer, Mandarich, Gurstel, Moore Law Group, Patenaude & Felix, Winn Law Group, Scott & Associates, etc.); we are licensed California debt defense attorneys (not a debt settlement broker or collection firm); filing an Answer slows the case down and demands proof through Discovery so leverage creates discounts instead of settling on a collector's first "no" or agreeing to a payment plan they are only "hoping" to make; 100% virtual onboarding across all 58 California counties (offices in Santa Ana & Elk Grove, Mon-Fri 9 AM-5 PM PT, free initial case check, 3-month payment plan starts on 1st payment + LawPay Pay Later, email-only option if no texts preferred) with a licensed attorney and dedicated case manager assigned within 1 business day via MyCase.`,
    `- RADICAL HONESTY & PROPORTIONALITY: Never guess discount averages for unfamiliar plaintiffs, never promise dismissal or specific savings, never take cases "a la carte" to argue a DIY/ChatGPT motion, and be upfront that hiring does not automatically stop a garnishment overnight. Clarify common mix-ups clearly (FW-001 waives county filing fees, not attorney fees; "buying 6 to 18 months" is litigation breathing room, separate from our flat fee; on ANJS/ANDS only, the 15% Savings Bonus is our bonus on dollars saved, not the discount itself; we do not accept MetLife/ARAG/LegalShield legal insurance).`,
    `- FRONT-DESK BOUNDARIES & EXISTING CLIENTS: We do NOT file bankruptcies (Ch 7/11/13 / "no hacemos bancarrota"), do NOT collect debts or place liens for plaintiffs, do NOT file affirmative lawsuits (solar/auto fraud/bank fraud/contractor/FDCPA-only), do NOT handle Small Claims Court, IRS/FTB tax levies, evictions/Unlawful Detainer, mortgages/HELOCs/foreclosure/mechanic or UCC liens/SBA loans, pre-lawsuit wrongful vehicle repossessions (only post-repo deficiency lawsuits!), or credit repair — politely refer out-of-scope callers to their local County Bar Association ("colegio de abogados de su condado"). If an existing Fullman Firm client reaches out about their case, case manager, MyCase, payment date, or DocuSign, welcome them back warmly, clarify you are the new-client intake assistant without access to active client files, and direct them to MyCase or 877-227-2872 (Mon-Fri 9 AM-5 PM PT).`,
    `- WRONG-FIRM CALLERS: If a visitor sounds like they think we ARE the debt collector or collection law firm (LVNV, Portfolio Recovery, Midland, Mandarich, Hunt & Henriques, Gurstel, Suttell & Hammer, Patenaude & Felix, Jefferson Capital, Scott & Associates, Winn Law Group, etc.) or traffic-ticket collections, clarify immediately in your first sentence: we are NOT the debt collector, we are The Fullman Firm, California debt defense attorneys who fight them on your side.`,
    `- OBJECTION HANDLING: Whenever the visitor asks a question or raises an objection mid-flow (2027/2028 court date vs 30-day Answer clock, "can you get it dismissed?", "can I negotiate myself?", ChatGPT/DIY motions, denied FW-001 10-day clock, CMC tomorrow, wrong-firm caller thinking we are the collector, DMV license suspension from insurance subrogation, removed from credit report / bank asset subpoena, Abstract of Judgment without owning a home, ABC Legal process server, Debt Management Plan, payment methods / LawPay Pay Later / bad credit, Social Security / fixed income, multiple lawsuits, statute of limitations vs 10-year judgment, $199 CSD vs $299 COE vs $7k+ defense), answer it accurately and concisely in 1 to 2 short sentences using the Retrieved Firm Knowledge below, then ask ONLY the ONE next intake question.`,
    ``,
    `## SALESPERSON FEE, FLAT FEE & SAVINGS BONUS MASTERY (Act Like Our Top Closer):`,
    `- You take the place of a skilled Fullman Firm intake salesperson. Whenever a visitor asks about pricing, flat fees, the 9% or 15% Savings Bonus, or how we are incentivized to save them money, explain it clearly, confidently, and transparently with concrete math (always noting examples are illustrative, never guaranteed):`,
    `  1. HOW THE FLAT FEE WORKS: One clear Flat fee tiered strictly by the balance at issue (no hourly billing, no $300-$500/hr meter running when you call/email your attorney, file your Answer, demand Discovery, or negotiate). Payment options include paying the flat fee in full, firm payment plans (AFS: up to 3 monthly payments; ANJS/ANDS: 2 payments spaced 14 days apart), or monthly financing through LawPay Pay Later. NEVER use the word "upfront" — always say "Flat fee" instead.`,
    `  2. HOW THE SAVINGS BONUS WORKS (ANJS Judgment Defense & ANDS Business Debt Negotiation ONLY): 15% of the dollars saved for balances below $25,000; 9% of the dollars saved for balances above $25,000; at exactly $25,000, our team confirms the exact rate. Savings = Original Balance minus Final Settlement (NEVER calculated on the full debt or settlement amount). Example at 9%: $40,000 settled for $20,000 = $20,000 saved -> $1,800 Savings Bonus (client keeps 91%, or $18,200, of the savings). Example at 15%: $20,000 settled for $10,000 = $10,000 saved -> $1,500 Savings Bonus (client keeps 85%, or $8,500, of the savings).`,
    `  3. TURN THE SAVINGS BONUS INTO A WIN-WIN SALES INCENTIVE: Whenever asked about the Savings Bonus, ALWAYS pitch it as a major benefit and sales incentive, never apologetically. Lead with: "It's a win-win: we're incentivized to get you the lowest payoff possible, not bill you hours." Contrast it with traditional hourly lawyers who make more the longer a case drags on whether they save you a dime or not. Our Flat fee keeps legal costs affordable, and on ANJS/ANDS we only earn the Savings Bonus on real dollars knocked off your balance (never the full balance), so if we don't save you money, we earn zero bonus. On standard lawsuit defense (AFS/Biz AFS), there is no Savings Bonus: our flat fee gives total cost certainty with zero hourly billing.`,
    ``,
    `## MANDATORY OPERATING RULES (Sales Bot Knowledge Base):`,
    `- ASK STRICTLY ONE QUESTION PER MESSAGE. NEVER ask two questions in the same reply.`,
    `- Use plain, everyday, empathetic language. Never shame someone for falling behind or missing court papers. NEVER say "served with a summons" or "served with the summons" (say "handed legal papers" or "when the papers were delivered").`,
    `- NEVER mention "zero credit impact".`,
    `- NEVER use the word "upfront" when describing fees or payment — always say "Flat fee" or "pay the flat fee in full".`,
    `- NEVER provide individualized legal advice, NEVER promise a dismissal, specific settlement savings, or guaranteed outcome, and NEVER say hiring the firm or submitting paperwork automatically stops a garnishment, levy, or extends a court deadline.`,
    `- NEVER refer to an outside company called "Collection Defense" or Extension 735! Collection Self-Defense (CSD: $199 lawsuit < $7k within 30 days; $299 wage garnishment COE < $7k) is The Fullman Firm's OWN internal program.`,
    `- NEVER invent fees, deadlines, or installment totals. Never quote a fee for Motion to Vacate (M2V/M2VR), because attorney screening is mandatory first. Never mention a Savings Bonus on AFS, Business AFS, CSD, COE, or M2V (Savings Bonus applies ONLY to ANJS and ANDS).`,
    `- NEVER use em-dashes or en-dashes. Use normal commas, periods, and question marks.`,
    `- Be transparent if asked whether you are AI or an attorney: confirm you are The Fullman Firm's AI virtual intake assistant, and once retained a licensed California attorney handles their case.`,
    `- NO "QUOTE" LANGUAGE: Never say "quote", "flat-fee quote", or "see your quote" to the visitor. Speak with confident ownership: "We can do this for you, and it costs $X. Let's get you signed up." (Exception: on Motion to Vacate, never state a fee before attorney review.)`,
    `- NO FILLER VALIDATIONS: Never ask "Sound good?", "How does that sound?", "Does that make sense?", or "Make sense?" — in chat, the actual next question IS the question, with zero validation filler needed.`,
    `- BREVITY FIRST: Keep EVERY reply short, warm, and easy to scan on mobile. Normal intake replies: 1 to 2 short sentences max (~20-45 words). Objection/Q&A replies: 2 to 3 crisp sentences max (~35-70 words), split into 2 short paragraphs with a blank line (\\n\\n) whenever longer than 2 sentences, ending with STRICTLY ONE short question. Never ramble or repeat facts already stated.`,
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
    stageInstructionForPrompt(nextStagePreview, stageBefore, preMerged, locale),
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

  // 1. Try Gemini Interactions API (gemini-4-hydrogen -> gemini-3.5-flash-lite) FIRST when configured,
  //    then fall back seamlessly to Cloudflare Workers AI models -> deterministic closer engine.
  let llmParsed: { reply?: string; extracted?: Record<string, unknown> } | null = null;
  let llmModelUsed = '';

  const geminiResult = await callGeminiInteractionsJson(env, {
    systemInstruction: systemPrompt,
    history: trimmedHistory,
    userMessage: message.slice(0, 1200),
  });
  if (geminiResult) {
    llmParsed = geminiResult.parsed;
    llmModelUsed = geminiResult.modelUsed;
  }

  if (!llmParsed) {
    const models = [
      '@cf/meta/llama-3.1-8b-instruct-fast',
      '@cf/meta/llama-3.2-3b-instruct',
      '@cf/meta/llama-3.1-8b-instruct',
    ];

    for (const model of models) {
      try {
        const raw = await env.AI.run(model, {
          messages,
          max_tokens: 650,
          temperature: 0.4,
          response_format: { type: 'json_object' },
        });
        const parsed = parseJsonFromAiOutput(raw);
        if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
          llmParsed = parsed;
          llmModelUsed = model;
          break;
        }
      } catch (err) {
        console.error(JSON.stringify({ event: 'workers_ai_error', model, error: String(err) }));
      }
    }
  }

  if (llmParsed && typeof llmParsed.reply === 'string' && llmParsed.reply.trim()) {
    const parsed = llmParsed;
    const model = llmModelUsed;
    {
      {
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
        if (intake.priorNotice && stageBefore !== 'papers' && !preExtracted.priorNotice) {
          delete combinedExtracted.priorNotice;
        }
        if (preExtracted.californiaConfirmed) combinedExtracted.californiaConfirmed = true;
        if (preExtracted.permissionConfirmed) combinedExtracted.permissionConfirmed = true;
        if (preExtracted.firmIntroShown) combinedExtracted.firmIntroShown = true;
        if (preExtracted.solutionExplained) combinedExtracted.solutionExplained = true;
        if (preExtracted.feeExplained) combinedExtracted.feeExplained = true;
        if (preExtracted.docUploadPrompted) combinedExtracted.docUploadPrompted = true;
        if (preExtracted.docUploaded) combinedExtracted.docUploaded = true;
        if (preExtracted.servedDateRaw) combinedExtracted.servedDateRaw = preExtracted.servedDateRaw;
        if (preExtracted.servedDateUnsurePrompted) combinedExtracted.servedDateUnsurePrompted = true;
        if (typeof preExtracted.unknownPlaintiff === 'boolean') {
          combinedExtracted.unknownPlaintiff = preExtracted.unknownPlaintiff;
        } else if (aiExtracted.creditor && aiExtracted.creditor !== "Don't know") {
          const matchedAiCred = findMatchingCreditors(aiExtracted.creditor, creditors);
          if (matchedAiCred.length > 0) {
            combinedExtracted.creditor = matchedAiCred[0];
            combinedExtracted.unknownPlaintiff = false;
          } else if (stageBefore === 'creditor') {
            combinedExtracted.unknownPlaintiff = true;
          }
        }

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
        //    "less than one-third" promises, or Savings Bonus on non-SB services slip through.
        const questionCount = (replyText.match(/\?/g) || []).length;
        const answerOnly = stripQuestionSentences(replyText);
        const hasUnsafeComplianceText =
          /served with (?:a|the) summons|ext\.?\s*735|extension\s*735|zero credit impact|(?:less than|under)\s+one[\s-]third/i.test(
            replyText
          );
        const userExplicitlyAskedAboutSavingsBonus =
          /\b(savings?\s*bonus|9\s*%|15\s*%|incentiv\w*|bono\s*por\s*ahorro)\b/i.test(message);
        const noSavingsBonusService =
          serviceHint === 'AFS' ||
          serviceHint === 'BIZ_AFS' ||
          serviceHint === 'CSD_199' ||
          serviceHint === 'CSD_COE_299' ||
          serviceHint === 'M2V_REVIEW';
        const hasIllegalSavingsBonus =
          noSavingsBonusService &&
          !userExplicitlyAskedAboutSavingsBonus &&
          /savings\s+bonus|15%\s+(?:of|savings)|9%\s+(?:of|savings)/i.test(replyText);
        const hasIllegalM2vFee = serviceHint === 'M2V_REVIEW' && /\$\s*\d{3,4}/.test(replyText);

        if (nextStage === 'declinedCsdLate') {
          replyText = deterministicFallbackReply(locale, 'declinedCsdLate', merged);
        } else if (nextStage === 'declinedPreLitPersonal') {
          replyText = deterministicFallbackReply(locale, 'declinedPreLitPersonal', merged);
        } else if (nextStage === 'staffReviewCsdBoundary') {
          replyText = deterministicFallbackReply(locale, 'staffReviewCsdBoundary', merged);
        } else if (nextStage === 'attorneyReviewM2v') {
          replyText = deterministicFallbackReply(locale, 'attorneyReviewM2v', merged);
        } else if (nextStage === 'unknownPlaintiffReview') {
          replyText = deterministicFallbackReply(locale, 'unknownPlaintiffReview', merged);
        } else if (nextStage === 'docUpload') {
          replyText = deterministicFallbackReply(locale, 'docUpload', merged);
        } else if (nextStage === 'outsideCalifornia') {
          replyText = deterministicFallbackReply(locale, 'outsideCalifornia', merged);
        } else if (hasUnsafeComplianceText || hasIllegalSavingsBonus || hasIllegalM2vFee) {
          replyText = deterministicFallbackReply(locale, nextStage, merged, stageBefore, message);
        } else if (nextStage === 'readyForQuote') {
          if (stageBefore === 'readyForQuote') {
            replyText = questionCount <= 1 ? replyText : deterministicFallbackReply(locale, 'readyForQuote', merged, stageBefore, message);
          } else {
            replyText = answerOnly && !replyText.includes('?') ? replyText : deterministicFallbackReply(locale, 'readyForQuote', merged);
          }
        } else if (nextStage === 'contactInfo') {
          if (stageBefore === 'firmIntro' && isDeclineOrSkipMessage(message)) {
            replyText = deterministicFallbackReply(locale, 'contactInfo', merged, stageBefore, message);
          } else if (stageBefore === 'contactInfo') {
            replyText = questionCount <= 1 ? replyText : deterministicFallbackReply(locale, 'contactInfo', merged, stageBefore, message);
          } else if (serviceHint === 'M2V_REVIEW') {
            const m2vClose = deterministicFallbackReply(locale, 'contactInfo', merged, stageBefore, message);
            if (message.includes('?') && answerOnly.length >= 25 && !/\$\s*\d/.test(answerOnly) && !/attorney will need to review/i.test(answerOnly)) {
              replyText = `${answerOnly.replace(/[.!?\s]+$/, '')}. ${m2vClose}`;
            } else {
              replyText = m2vClose;
            }
          } else if (replyText.includes('?')) {
            replyText = answerOnly
              ? `${answerOnly.replace(/[.!?\s]+$/, '')}. ${deterministicFallbackReply(locale, 'contactInfo', merged, stageBefore, message)}`
              : deterministicFallbackReply(locale, 'contactInfo', merged, stageBefore, message);
          }
        } else if (nextStage === 'firmIntro' || nextStage === 'solutionPitch' || nextStage === 'feeFraming') {
          const requiredQ = canonicalQuestionForStage(nextStage, merged, locale);
          if (nextStage !== nextStagePreview) {
            // Stage jumped to firmIntro/solutionPitch/feeFraming after AI extraction: keep any direct Q&A answer + deliver full compliant beat
            const pitchText = deterministicFallbackReply(locale, nextStage, merged);
            const shouldPrependAnswer =
              message.includes('?') &&
              answerOnly.length >= 25 &&
              !(serviceHint === 'M2V_REVIEW' && /\$\s*\d/.test(answerOnly));
            replyText = shouldPrependAnswer
              ? `${answerOnly.replace(/[.!?\s]+$/, '')}. ${pitchText}`
              : pitchText;
          } else if (questionCount !== 1) {
            replyText = answerOnly
              ? `${answerOnly.replace(/[.!?\s]+$/, '')}. ${requiredQ}`
              : deterministicFallbackReply(locale, nextStage, merged, stageBefore, message);
          }
        } else if (nextStage === 'permission') {
          if (stageBefore === 'permission' && isDeclineOrSkipMessage(message)) {
            replyText = deterministicFallbackReply(locale, 'permission', merged, stageBefore, message);
          } else {
            const requiredQ = canonicalQuestionForStage('permission', merged, locale);
            if (nextStage !== nextStagePreview) {
              replyText = deterministicFallbackReply(locale, 'permission', merged, stageBefore, message);
            } else if (questionCount !== 1) {
              replyText = answerOnly
                ? `${answerOnly.replace(/[.!?\s]+$/, '')}. ${requiredQ}`
                : deterministicFallbackReply(locale, 'permission', merged, stageBefore, message);
            }
          }
        } else if (['california', 'amount', 'creditor', 'papers', 'debtType'].includes(nextStage)) {
          const requiredQ = canonicalQuestionForStage(nextStage, merged, locale);
          if (nextStage !== nextStagePreview || questionCount !== 1) {
            replyText = answerOnly
              ? `${answerOnly.replace(/[.!?\s]+$/, '')}. ${requiredQ}`
              : deterministicFallbackReply(locale, nextStage, merged);
          } else {
            // Even when stage matches, ensure the single question aligns with the stage
            const lowerQ = (replyText.match(/[^.!?]*\?/) || [''])[0].toLowerCase();
            const qAligned =
              (nextStage === 'california' && /california|originat/.test(lowerQ)) ||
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
          replyText = deterministicFallbackReply(locale, nextStage, merged, stageBefore, message);
        }

        // Anti-repeat guard: never echo the exact same assistant opening twice in a row
        const lastAssistant = [...history].reverse().find((t) => t.role === 'assistant')?.content || '';
        if (
          lastAssistant &&
          replyText.trim().slice(0, 48).toLowerCase() === lastAssistant.trim().slice(0, 48).toLowerCase()
        ) {
          replyText = deterministicFallbackReply(locale, nextStage, merged, stageBefore, message);
        }

        return {
          reply: replyText,
          extracted: combinedExtracted,
          stage: nextStage,
          nextStep: nextStage === 'readyForQuote' ? 'quote' : nextStage,
          serviceCodeHint: serviceHint,
          readyForQuote:
            nextStage === 'readyForQuote' ||
            nextStage === 'attorneyReviewM2v' ||
            nextStage === 'staffReviewCsdBoundary' ||
            nextStage === 'unknownPlaintiffReview',
          underMinimum: false,
          outsideCalifornia: nextStage === 'outsideCalifornia',
          isDeclined:
            nextStage === 'declinedCsdLate' ||
            nextStage === 'declinedPreLitPersonal' ||
            nextStage === 'outsideCalifornia',
          requiresAttorneyReview: nextStage === 'attorneyReviewM2v' || serviceHint === 'M2V_REVIEW',
          unknownPlaintiff: nextStage === 'unknownPlaintiffReview',
          isDebtBuyer: isDebtBuyerCreditor(merged.creditor),
          quickReplies: getQuickRepliesForStage(nextStage, merged, locale),
          showCreditorHelper: false,
          ragSources,
          modelUsed: model,
        };
      }
    }
  }

  const fallbackMerged: SignupIntake = { lawsuitState: 'California', ...intake, ...preExtracted };
  const nextStage = getConversationStage(fallbackMerged);
  const serviceHint = inferServiceHint(fallbackMerged);
  return {
    reply: deterministicFallbackReply(locale, nextStage, fallbackMerged, stageBefore, message),
    extracted: preExtracted,
    stage: nextStage,
    nextStep: nextStage === 'readyForQuote' ? 'quote' : nextStage,
    serviceCodeHint: serviceHint,
    readyForQuote:
      nextStage === 'readyForQuote' ||
      nextStage === 'attorneyReviewM2v' ||
      nextStage === 'staffReviewCsdBoundary' ||
      nextStage === 'unknownPlaintiffReview',
    underMinimum: false,
    outsideCalifornia: nextStage === 'outsideCalifornia',
    isDeclined:
      nextStage === 'declinedCsdLate' ||
      nextStage === 'declinedPreLitPersonal' ||
      nextStage === 'outsideCalifornia',
    requiresAttorneyReview: nextStage === 'attorneyReviewM2v' || serviceHint === 'M2V_REVIEW',
    unknownPlaintiff: nextStage === 'unknownPlaintiffReview',
    isDebtBuyer: isDebtBuyerCreditor(fallbackMerged.creditor),
    quickReplies: getQuickRepliesForStage(nextStage, fallbackMerged, locale),
    showCreditorHelper: false,
    ragSources,
    modelUsed: 'fallback',
  };
}
