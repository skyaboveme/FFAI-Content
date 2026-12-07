import type { Env, Locale, SignupIntake } from './types';
import { isValidEmail, isValidPhone, normalizePhone } from './pricing';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatAiResult {
  reply: string;
  extracted: Partial<SignupIntake>;
  nextStep: string;
  modelUsed: string;
}

const STEP_ORDER = [
  'debtCollectorAction',
  'userInfo',
  'userGoal',
  'lawsuitDetails',
  'creditorType',
  'debtAmount',
  'debtType',
  'additionalInfo',
  'quote',
] as const;

export function getNextIncompleteStep(intake: SignupIntake): string {
  if (!intake.debtCollectorAction) return 'debtCollectorAction';
  if (
    !intake.firstName ||
    !intake.lastName ||
    !intake.phone ||
    !isValidPhone(intake.phone) ||
    !intake.email ||
    !isValidEmail(intake.email)
  ) {
    return 'userInfo';
  }
  if (!intake.userGoal) return 'userGoal';
  if (!intake.lawsuitState || !intake.creditor) return 'lawsuitDetails';
  if (!intake.creditorType) return 'creditorType';
  if (!intake.debtAmount || !Number.isFinite(intake.debtAmount) || intake.debtAmount <= 1) return 'debtAmount';
  if (!intake.debtType) return 'debtType';
  if (!intake.additionalInfo || intake.additionalInfo.trim().length < 10) return 'additionalInfo';
  return 'quote';
}

function findMatchingCreditors(message: string, creditors: string[]): string[] {
  const lower = message.toLowerCase();
  const matches: string[] = [];
  for (const c of creditors) {
    const cl = c.toLowerCase();
    const firstWord = cl.split(/[\s,/]+/)[0];
    if (lower.includes(cl) || (firstWord && firstWord.length >= 4 && lower.includes(firstWord))) {
      matches.push(c);
      if (matches.length >= 15) break;
    }
  }
  return matches;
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
    const exact = creditors.find((c) => c.toLowerCase() === candidate.toLowerCase());
    out.creditor = exact ?? candidate;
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

  if (typeof raw.additionalInfo === 'string' && raw.additionalInfo.trim().length >= 10) {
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

function deterministicFallbackReply(locale: Locale, nextStep: string): string {
  if (locale === 'es') {
    const map: Record<string, string> = {
      debtCollectorAction:
        'Hola, soy Hope de The Fullman Firm. Con mucho gusto le ayudo a obtener su cotización en línea. Primero, ¿qué está haciendo el cobrador de deudas ahora mismo?',
      userInfo:
        'La buena noticia es que llegó al lugar correcto. Por favor comparta su nombre completo, mejor teléfono de 10 dígitos y correo electrónico abajo.',
      userGoal: '¿Cuál es su objetivo principal en este caso?',
      lawsuitDetails: 'Indique el estado donde se presentó la demanda (California) y el nombre del acreedor o demandante.',
      creditorType: '¿Qué tipo de acreedor o demandante presentó el reclamo?',
      debtAmount: '¿Cuánto afirma el cobrador de deudas que usted debe actualmente?',
      debtType: '¿Esta deuda es personal o de negocio (LLC, corporación, fideicomiso)?',
      additionalInfo: 'Por último, cuéntenos brevemente su versión de los hechos para preparar su cotización.',
      quote: 'Ya tengo todos sus datos. Haga clic abajo para ver su cotización de tarifa fija y opciones de pago.',
    };
    return map[nextStep] ?? map.debtCollectorAction;
  }
  const map: Record<string, string> = {
    debtCollectorAction:
      "Hi! I'm Hope with The Fullman Firm. I'd be happy to walk you through getting your quote and getting protected. First, what is the debt collector doing right now?",
    userInfo:
      "The good news is you're in the right place! Please share your full name, best 10-digit phone number, and email below.",
    userGoal: 'What is your main goal with this case? Are you hoping to settle, fight it, or still figuring out your options?',
    lawsuitDetails:
      'Please confirm the state where the lawsuit was filed (we defend California cases) and the creditor or plaintiff listed on your papers.',
    creditorType: 'What type of creditor or plaintiff is suing you?',
    debtAmount: 'How much does the debt collector claim you owe right now?',
    debtType: 'Is this a personal debt or a business debt (LLC, Corp, Trust)?',
    additionalInfo:
      'Finally, share a quick summary of your side of the story so our attorneys have the full picture.',
    quote:
      "You've given me everything we need! Click the button below to see your personalized quote and included services.",
  };
  return map[nextStep] ?? map.debtCollectorAction;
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
  const candidateCreditors = findMatchingCreditors(message, creditors);

  const systemPrompt = [
    `Your name is Hope, a warm, friendly client intake coordinator at The Fullman Firm, a California consumer debt defense law firm (phone: 877-227-2872, offices in Santa Ana and Elk Grove, CA).`,
    `Respond in ${locale === 'es' ? 'warm, natural, human Spanish (usted)' : 'warm, natural, human English'}. If the user writes in the other language, match their language naturally.`,
    ``,
    `## Voice & Style Rules (CRITICAL):`,
    `- Sound like a real, kind, reassuring human chatting with someone who is stressed about a debt lawsuit.`,
    `- Use short, natural everyday sentences. Never say "As an AI" or refer to yourself as a bot.`,
    `- NEVER use em-dashes or en-dashes anywhere in your reply. Use normal periods, commas, and question marks instead.`,
    ``,
    `## Fullman Firm Sales Intake Playbook (weave in naturally):`,
    `1) Reassure first: Start with genuine relief ("The good news is you're in the right place!"). Make them feel heard and confident that our California attorneys handle this every day.`,
    `2) Explain our value clearly and conversationally:`,
    `   - Responding to a Summons on time stops a default judgment, which prevents 20% to 25% paycheck garnishment, bank levies, 10% annual interest, and property liens.`,
    `   - Our attorneys deal with the judge and opposing counsel for you, buy you 6 to 18 months of breathing room, and work to save you as much money as possible.`,
    `   - Transparent fees: One affordable Flat Fee covers the full defense (and LawPay lets you pay upfront or use flexible Pay Later monthly options), plus a Savings Bonus that is only a percentage of what we actually save you off their claim. Never guess specific dollar amounts yourself because our quote tool calculates the exact number once the steps are done.`,
    `3) Issue-specific questions:`,
    `   - New Lawsuit (Summons): Ask when they were served (30-day California deadline to respond).`,
    `   - Collection Calls or Letters: Reassure them it is smart to act before a lawsuit is filed and gather creditor and balance.`,
    `   - Wage Garnishment: Ask if they are taking about 20% of their paycheck right now.`,
    `   - Bank Levy: Ask if money has already been frozen or removed from their account.`,
    `   - Property Lien: Ask if they discovered a judgment lien while trying to refinance or sell.`,
    `4) Under $7,000 rule: If they mention a debt under $7,000, warmly explain that our full-representation flat-fee program is for California cases of $7,000 or more, and point them to our partner Collection Defense at 877-227-2872, Extension 735 (while letting them finish the quick steps if they want us to log their info).`,
    `5) Guide smoothly to the next step below (full name, best callback phone, email so we can send their quote and agreement link, creditor, and debt amount).`,
    `6) Never promise a specific legal outcome or give individualized legal advice; representation begins once they accept the terms and complete payment.`,
    ``,
    `Valid enum values for extraction (ONLY include fields explicitly stated by the user):`,
    `- debtCollectorAction: "Sent me a new lawsuit (Summons)" | "Receiving collection phone calls or letters" | "Put a lien on my property (Abstract of Judgment)" | "Garnishing my paycheck (Wage Garnishment)" | "Taking money from my bank account (Bank Levy)"`,
    `- userGoal: "I need help to Negotiate my debt & settle" | "I need help to fight this case" | "I'm not sure yet"`,
    `- creditorType: "Individual (not landlord)" | "Landlord" | "Credit Card Company / Debt Buyer / Payday Loan / \\"Signature\\" Loan" | "Others"`,
    `- debtType: "PERSONAL" | "Business (LLC, Corp, Trust)"`,
    `- lawsuitState: US state name (e.g. "California")`,
    `- debtAmount: positive number (no $ sign)`,
    `- firstName, lastName, phone (10 digits), email, creditor, additionalInfo`,
    candidateCreditors.length > 0
      ? `Approved creditor name matches for this message (prefer exact spelling if applicable): ${candidateCreditors.join(', ')}`
      : '',
    `Current collected intake JSON: ${JSON.stringify(intake)}`,
    `Keep "reply" warm, human, and concise (2 to 4 short sentences, zero em-dashes).`,
    `Return ONLY valid JSON with shape: {"reply": string, "extracted": { ... }}`,
  ]
    .filter(Boolean)
    .join('\n');

  const trimmedHistory = history.slice(-6).map((t) => ({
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
        max_tokens: 450,
        temperature: 0.2,
        response_format: { type: 'json_object' },
      });
      const parsed = parseJsonFromAiOutput(raw);
      if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
        const extracted = sanitizeExtracted(parsed.extracted ?? {}, creditors);
        const merged: SignupIntake = { ...intake, ...extracted };
        const nextStep = getNextIncompleteStep(merged);
        return {
          reply: humanizeReply(parsed.reply),
          extracted,
          nextStep,
          modelUsed: model,
        };
      }
    } catch (err) {
      console.error(JSON.stringify({ event: 'workers_ai_error', model, error: String(err) }));
    }
  }

  const nextStep = getNextIncompleteStep(intake);
  return {
    reply: deterministicFallbackReply(locale, nextStep),
    extracted: {},
    nextStep,
    modelUsed: 'fallback',
  };
}
