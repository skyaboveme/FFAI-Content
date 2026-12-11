import type { Env, Locale, SignupIntake } from './types';

const INTERACTIONS_ENDPOINT = 'https://generativelanguage.googleapis.com/v1/interactions';
const API_REVISION = '2026-05-20';

export interface GeminiChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface GeminiParsedChat {
  reply?: string;
  extracted?: Record<string, unknown>;
}

export interface CourtDocumentAnalysis {
  ok: boolean;
  documentType: string;
  summary: string;
  extracted: Partial<SignupIntake>;
  opposingLawFirm?: string;
  county?: string;
  serviceDate?: string;
  modelUsed: string;
}

interface InteractionStep {
  type?: string;
  content?: Array<{ type?: string; text?: string }>;
}

interface InteractionResponse {
  id?: string;
  status?: string;
  steps?: InteractionStep[];
  output_text?: string;
  error?: { message?: string };
}

function extractTextFromInteraction(payload: InteractionResponse): string {
  if (typeof payload.output_text === 'string' && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  if (!Array.isArray(payload.steps)) return '';
  const texts: string[] = [];
  for (let i = payload.steps.length - 1; i >= 0; i--) {
    const step = payload.steps[i];
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const part of step.content) {
        if (part?.type === 'text' && typeof part.text === 'string') {
          texts.unshift(part.text);
        }
      }
      if (texts.length > 0) break;
    }
  }
  return texts.join('').trim();
}

function parseJsonObject<T>(rawText: string): T | null {
  if (!rawText) return null;
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

export async function callGeminiInteractionsJson(
  env: Env,
  params: {
    systemInstruction: string;
    history: GeminiChatTurn[];
    userMessage: string;
    timeoutMs?: number;
  }
): Promise<{ parsed: GeminiParsedChat; modelUsed: string } | null> {
  const apiKey = (env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const primaryModel = (env.GEMINI_MODEL || '').trim() || 'gemini-3.5-flash-lite';
  const models = Array.from(new Set([primaryModel, 'gemini-4-hydrogen']));

  const historyLines = params.history
    .slice(-10)
    .map((t) => `${t.role === 'assistant' ? 'The Fullman Firm' : 'Visitor'}: ${t.content.slice(0, 600)}`)
    .join('\n');

  const promptText = historyLines
    ? `Recent conversation:\n${historyLines}\n\nLatest visitor message:\n${params.userMessage.slice(0, 1200)}\n\nRespond with ONLY valid JSON: {"reply": string, "extracted": { ... }}`
    : `Visitor message:\n${params.userMessage.slice(0, 1200)}\n\nRespond with ONLY valid JSON: {"reply": string, "extracted": { ... }}`;

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 12000);
    try {
      const res = await fetch(INTERACTIONS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
          'Api-Revision': API_REVISION,
        },
        body: JSON.stringify({
          model,
          store: false,
          system_instruction: params.systemInstruction,
          generation_config: {
            thinking_level: 'minimal',
          },
          input: [{ type: 'text', text: promptText }],
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        console.error(
          JSON.stringify({ event: 'gemini_interactions_http_error', model, status: res.status, body: errBody.slice(0, 300) })
        );
        continue;
      }

      const data = (await res.json()) as InteractionResponse;
      const text = extractTextFromInteraction(data);
      const parsed = parseJsonObject<GeminiParsedChat>(text);
      if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
        return { parsed, modelUsed: `gemini:${model}` };
      }
    } catch (err) {
      console.error(JSON.stringify({ event: 'gemini_interactions_error', model, error: String(err) }));
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

function matchCreditorFromList(rawName: string, creditors: string[]): string {
  const trimmed = rawName.trim();
  if (!trimmed) return '';
  const norm = trimmed.toLowerCase();
  const exact = creditors.find((c) => c.toLowerCase() === norm);
  if (exact) return exact;
  const starts = creditors.find((c) => c.toLowerCase().startsWith(norm) || norm.startsWith(c.toLowerCase().split(',')[0]));
  return starts || trimmed;
}

function mapRawAction(rawAction: string): string | undefined {
  const lower = rawAction.toLowerCase();
  if (lower.includes('vacate') || lower.includes('set aside')) return 'Vacate a default judgment (Motion to Vacate)';
  if (lower.includes('garnish') || lower.includes('earnings withholding')) return 'Garnishing my paycheck (Wage Garnishment)';
  if (lower.includes('bank levy') || lower.includes('levy') || lower.includes('frozen')) return 'Taking money from my bank account (Bank Levy)';
  if (lower.includes('lien') || lower.includes('abstract of judgment')) return 'Put a lien on my property (Abstract of Judgment)';
  if (lower.includes('summons') || lower.includes('complaint') || lower.includes('lawsuit')) return 'Sent me a new lawsuit (Summons)';
  if (lower.includes('collection') || lower.includes('letter') || lower.includes('demand')) return 'Receiving collection phone calls or letters';
  return undefined;
}

function base64ToUint8Array(base64: string): number[] {
  const bin = atob(base64);
  const bytes = new Array<number>(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export async function analyzeCourtPaperDocument(
  env: Env,
  params: {
    base64Data: string;
    mimeType: string;
    locale: Locale;
    creditors: string[];
  }
): Promise<CourtDocumentAnalysis> {
  const { base64Data, mimeType, locale, creditors } = params;
  const isEs = locale === 'es';
  const isPdf = mimeType === 'application/pdf';

  const systemPrompt = [
    `You are a legal document intake extractor for The Fullman Firm, a California debt defense law firm.`,
    `Inspect the uploaded photo or PDF of a court notice, summons, complaint, wage garnishment (Earnings Withholding Order), bank levy notice, Abstract of Judgment, or debt collection letter.`,
    `SECURITY & PRIVACY: NEVER output Social Security numbers, full bank account numbers, driver's license numbers, or full street addresses.`,
    `Return ONLY valid JSON with these keys (omit any field that is not clearly visible on the document):`,
    `{`,
    `  "documentType": "Summons & Complaint" | "Wage Garnishment / Earnings Withholding Order" | "Bank Levy Notice" | "Abstract of Judgment / Property Lien" | "Collection Letter" | "Other",`,
    `  "debtCollectorAction": "Sent me a new lawsuit (Summons)" | "Garnishing my paycheck (Wage Garnishment)" | "Taking money from my bank account (Bank Levy)" | "Put a lien on my property (Abstract of Judgment)" | "Receiving collection phone calls or letters",`,
    `  "creditor": string (plaintiff / creditor / debt buyer name),`,
    `  "opposingLawFirm": string (plaintiff's law firm if shown, e.g. Hunt & Henriques, Mandarich, Suttell & Hammer),`,
    `  "debtAmount": number (total claimed lawsuit balance or total judgment balance ONLY, no $ sign),`,
    `  "lawsuitState": string (e.g. "California" if Superior Court of California or a California county is visible),`,
    `  "county": string (e.g. "Orange County", "Los Angeles County"),`,
    `  "debtType": "PERSONAL" | "Business (LLC, Corp, Trust)" (only if clearly a business entity defendant like LLC/Inc/Corp),`,
    `  "serviceDate": string (date filed, issued, or served if visible, e.g. "2026-11-28"),`,
    `  "servedDaysBucket": "under_30" | "exact_30" | "over_30" | "unknown",`,
    `  "summary": string (1-2 warm, plain-language sentences in ${isEs ? 'Spanish (usted)' : 'English'} summarizing ONLY the non-sensitive facts spotted on the document: document type, creditor, amount, and county/state if visible)`,
    `}`,
  ].join('\n');

  interface RawDocJson {
    documentType?: string;
    debtCollectorAction?: string;
    creditor?: string;
    opposingLawFirm?: string;
    debtAmount?: number | string;
    lawsuitState?: string;
    county?: string;
    debtType?: string;
    serviceDate?: string;
    servedDaysBucket?: string;
    summary?: string;
  }

  let parsed: RawDocJson | null = null;
  let modelUsed = 'none';

  // 1. Primary: Gemini Interactions API (handles both images AND PDFs with high OCR accuracy)
  const apiKey = (env.GEMINI_API_KEY || '').trim();
  if (apiKey) {
    const primaryModel = (env.GEMINI_MODEL || '').trim() || 'gemini-3.5-flash-lite';
    const models = Array.from(new Set([primaryModel, 'gemini-4-hydrogen']));
    for (const model of models) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 18000);
      try {
        const res = await fetch(INTERACTIONS_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
            'Api-Revision': API_REVISION,
          },
          body: JSON.stringify({
            model,
            store: false,
            system_instruction: systemPrompt,
            generation_config: {
              thinking_level: 'low',
            },
            input: [
              {
                type: 'text',
                text: 'Extract the non-sensitive debt defense intake fields from this document and return ONLY valid JSON.',
              },
              {
                type: isPdf ? 'document' : 'image',
                data: base64Data,
                mime_type: mimeType,
              },
            ],
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errBody = await res.text().catch(() => '');
          console.error(JSON.stringify({ event: 'gemini_doc_http_error', model, status: res.status, body: errBody.slice(0, 260) }));
          continue;
        }
        const data = (await res.json()) as InteractionResponse;
        const text = extractTextFromInteraction(data);
        const obj = parseJsonObject<RawDocJson>(text);
        if (obj) {
          parsed = obj;
          modelUsed = `gemini:${model}`;
          break;
        }
      } catch (err) {
        console.error(JSON.stringify({ event: 'gemini_doc_error', model, error: String(err) }));
      } finally {
        clearTimeout(timer);
      }
    }
  }

  // 2. Fallback for images: Cloudflare Workers AI Vision (@cf/meta/llama-3.2-11b-vision-instruct)
  if (!parsed && !isPdf && env.AI) {
    try {
      const visionRaw = await env.AI.run('@cf/meta/llama-3.2-11b-vision-instruct', {
        prompt: `${systemPrompt}\n\nExtract the non-sensitive debt defense intake fields from this image and return ONLY valid JSON.`,
        image: base64ToUint8Array(base64Data),
        max_tokens: 550,
      });
      const text =
        typeof visionRaw === 'string'
          ? visionRaw
          : typeof (visionRaw as { response?: unknown })?.response === 'string'
            ? String((visionRaw as { response: string }).response)
            : '';
      const obj = parseJsonObject<RawDocJson>(text);
      if (obj) {
        parsed = obj;
        modelUsed = '@cf/meta/llama-3.2-11b-vision-instruct';
      }
    } catch (err) {
      console.error(JSON.stringify({ event: 'workers_ai_vision_error', error: String(err) }));
    }
  }

  if (!parsed) {
    return {
      ok: false,
      documentType: 'Unreadable Document',
      summary: isEs
        ? 'No pude leer con claridad el texto de ese archivo. Puede intentar subir una foto más nítida o escribirme el monto y el nombre de la empresa directamente aquí.'
        : "I couldn't read the text on that file clearly. Try snapping a brighter, closer photo — or just type the balance and company name right here and I'll take it from there.",
      extracted: {},
      modelUsed: 'fallback',
    };
  }

  const extracted: Partial<SignupIntake> = {};
  const mappedAction =
    (typeof parsed.debtCollectorAction === 'string' && mapRawAction(parsed.debtCollectorAction)) ||
    (typeof parsed.documentType === 'string' && mapRawAction(parsed.documentType)) ||
    undefined;
  if (mappedAction) {
    extracted.debtCollectorAction = mappedAction;
    extracted.permissionConfirmed = true;
  }

  if (typeof parsed.creditor === 'string' && parsed.creditor.trim().length >= 2) {
    extracted.creditor = matchCreditorFromList(parsed.creditor, creditors);
  }

  const amtNum =
    typeof parsed.debtAmount === 'number'
      ? parsed.debtAmount
      : typeof parsed.debtAmount === 'string'
        ? Number(parsed.debtAmount.replace(/[$,\s]/g, ''))
        : NaN;
  if (Number.isFinite(amtNum) && amtNum > 1 && amtNum <= 10_000_000) {
    extracted.debtAmount = Math.round(amtNum * 100) / 100;
  }

  if (typeof parsed.lawsuitState === 'string' && parsed.lawsuitState.trim().length >= 2) {
    const st = parsed.lawsuitState.trim();
    if (st.toLowerCase() === 'ca' || st.toLowerCase() === 'california') {
      extracted.lawsuitState = 'California';
      extracted.californiaConfirmed = true;
    } else {
      extracted.lawsuitState = st;
    }
  } else if (typeof parsed.county === 'string' && /california|orange|los angeles|san diego|sacramento|riverside|san bernardino|santa clara|alameda|fresno/i.test(parsed.county)) {
    extracted.lawsuitState = 'California';
    extracted.californiaConfirmed = true;
  }

  if (typeof parsed.debtType === 'string') {
    const dt = parsed.debtType.toLowerCase();
    if (dt.includes('business') || dt.includes('llc') || dt.includes('corp')) {
      extracted.debtType = 'Business (LLC, Corp, Trust)';
    } else if (dt.includes('personal')) {
      extracted.debtType = 'PERSONAL';
    }
  }

  if (
    typeof parsed.servedDaysBucket === 'string' &&
    ['under_30', 'exact_30', 'over_30', 'none', 'unknown'].includes(parsed.servedDaysBucket)
  ) {
    extracted.servedDaysBucket = parsed.servedDaysBucket as SignupIntake['servedDaysBucket'];
  }

  const noteParts: string[] = [];
  if (parsed.documentType) noteParts.push(`Uploaded document: ${parsed.documentType}`);
  if (parsed.opposingLawFirm) noteParts.push(`Opposing firm: ${parsed.opposingLawFirm}`);
  if (parsed.county) noteParts.push(`County: ${parsed.county}`);
  if (parsed.serviceDate) noteParts.push(`Date on paper: ${parsed.serviceDate}`);
  if (noteParts.length > 0 && extracted.servedDaysBucket && extracted.servedDaysBucket !== 'unknown') {
    extracted.additionalInfo = noteParts.join(' · ').slice(0, 1500);
  }

  const fallbackSummary = isEs
    ? `Revisé el documento que subió${parsed.documentType ? ` (${parsed.documentType})` : ''}${extracted.creditor ? ` de ${extracted.creditor}` : ''}${extracted.debtAmount ? ` por $${extracted.debtAmount.toLocaleString('en-US')}` : ''}.`
    : `I looked over your uploaded document${parsed.documentType ? ` (${parsed.documentType})` : ''}${extracted.creditor ? ` involving ${extracted.creditor}` : ''}${extracted.debtAmount ? ` for $${extracted.debtAmount.toLocaleString('en-US')}` : ''}.`;

  return {
    ok: true,
    documentType: parsed.documentType || 'Court Document',
    summary: typeof parsed.summary === 'string' && parsed.summary.trim() ? parsed.summary.trim() : fallbackSummary,
    extracted,
    opposingLawFirm: typeof parsed.opposingLawFirm === 'string' ? parsed.opposingLawFirm.trim() : undefined,
    county: typeof parsed.county === 'string' ? parsed.county.trim() : undefined,
    serviceDate: typeof parsed.serviceDate === 'string' ? parsed.serviceDate.trim() : undefined,
    modelUsed,
  };
}
