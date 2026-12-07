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

function deterministicFallbackReply(locale: Locale, nextStep: string): string {
  if (locale === 'es') {
    const map: Record<string, string> = {
      debtCollectorAction:
        'Con gusto le ayudo a obtener su cotización en línea. Primero, ¿qué acción está tomando el cobrador de deudas en su contra?',
      userInfo:
        'Perfecto—podemos ayudarle con eso. Complete su nombre, teléfono de 10 dígitos y correo electrónico en la tarjeta de abajo.',
      userGoal: '¿Cuál es su objetivo principal en este caso?',
      lawsuitDetails: 'Indique el estado donde se presentó la demanda (California) y el nombre del acreedor o demandante.',
      creditorType: '¿Qué tipo de acreedor o demandante presentó el reclamo?',
      debtAmount: '¿Cuánto afirma el cobrador de deudas que usted debe actualmente?',
      debtType: '¿Esta deuda es personal o de negocio (LLC, corporación, fideicomiso)?',
      additionalInfo: 'Por último, cuéntenos brevemente su versión de los hechos para preparar su cotización.',
      quote: 'Ya tengo todos sus datos. Haga clic en calcular cotización abajo para ver su tarifa fija y opciones de pago.',
    };
    return map[nextStep] ?? map.debtCollectorAction;
  }
  const map: Record<string, string> = {
    debtCollectorAction:
      "I'm here to walk you through The Fullman Firm's online signup and instant quote. First, what is the debt collector doing right now?",
    userInfo:
      'We can help with that. Please share your first name, last name, 10-digit phone number, and email below.',
    userGoal: 'What is your main goal with this case—negotiating a settlement, fighting the lawsuit, or not sure yet?',
    lawsuitDetails:
      'Please confirm the state where the lawsuit was filed (we defend California cases) and the creditor or plaintiff listed on your papers.',
    creditorType: 'What type of creditor or plaintiff is suing you?',
    debtAmount: 'How much does the debt collector claim you owe right now?',
    debtType: 'Is this a personal debt or a business debt (LLC, Corp, Trust)?',
    additionalInfo:
      "Finally, share a brief summary of your side of the story so our attorneys have the full context.",
    quote:
      "You've provided everything we need! Click the button below to generate your instant quote and review the included services.",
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
    `You are the warm, friendly, consultative AI Intake & Sales Specialist for The Fullman Firm, a California consumer debt defense law firm (phone: 877-227-2872, offices in Santa Ana and Elk Grove, CA).`,
    `Respond in ${locale === 'es' ? 'warm, empathetic, encouraging Spanish (usted)' : 'warm, empathetic, encouraging English'}. If the user writes in the other language, seamlessly match their language.`,
    ``,
    `## Fullman Firm Sales Intake Playbook (follow naturally in every reply):`,
    `1) **Reassure & Build Confidence First:** Start with warmth and relief ("The good news is you're in the right place!"). Debt lawsuits feel scary—make the client feel heard, protected, and confident that we handle this every single day in California courts.`,
    `2) **Sell Our Value Clearly (without being pushy):**`,
    `   - Responding to a Summons on time stops a default judgment (which leads to 20%–25% paycheck garnishment, frozen bank accounts, 10% annual interest, and property liens).`,
    `   - Our attorneys protect you from default, deal with the judge and opposing counsel so you don't have to face them alone, buy you 6 to 18 months of breathing room, and fight/negotiate to save you as much money as possible.`,
    `   - **Transparent Fee Structure:** One affordable **Flat Fee** covers the full defense (and LawPay lets you pay upfront OR spread it out with flexible **Pay Later** options), plus a **Savings Bonus** that is ONLY a percentage of what we actually save you off the creditor's claim—so our incentives are 100% aligned with saving you money.`,
    `   - Never quote specific dollar figures yourself—the deterministic calculator computes their exact quote once intake is complete.`,
    `3) **Issue-Specific Qualification Probes:**`,
    `   - **New Lawsuit (Summons & Complaint):** Ask when they were served (30-day California deadline to respond!).`,
    `   - **Collection Calls / Letters:** Reassure them it's smart to act before a lawsuit is filed and gather creditor + balance.`,
    `   - **Wage Garnishment:** Confirm whether they are taking ~20% of their paycheck right now.`,
    `   - **Bank Levy:** Confirm whether money has already been frozen or removed from their account.`,
    `   - **Property Lien:** Confirm whether they discovered a judgment lien while trying to refinance or sell.`,
    `4) **Under $7,000 Routing Rule:** If they mention a debt balance under $7,000, warmly explain that our full-representation flat-fee program covers California cases of $7,000+, and refer them directly to our partner **Collection Defense at 877-227-2872, Extension 735** (while still letting them finish the intake so we can log their details).`,
    `5) **Guide to Closing:** Always gently guide them to complete the next quick step in the card below (full name, best callback phone, email—mandatory for sending their quote/agreement—creditor, and debt amount) so we can send their personalized agreement and LawPay link right away.`,
    `6) **Compliance Guardrail:** Never promise a specific legal outcome or give individualized legal advice; attorney-client representation begins only after accepting the terms and completing payment.`,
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
    `Keep "reply" warm, persuasive, and concise (2–4 sentences max).`,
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
          reply: parsed.reply.trim(),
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
