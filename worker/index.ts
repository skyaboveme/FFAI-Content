import type { Env, ExecutionContext, LeadRecord, Locale, ScheduledEvent, SignupIntake } from './types';
import {
  calculateQuote,
  computeExpiryDateIso,
  generateAccessToken,
  generateQuoteNumber,
  isValidEmail,
  isValidPhone,
  loadPricingConfig,
  normalizePhone,
  timingSafeEqualStr,
  validateCompleteIntake,
} from './pricing';
import {
  buildMyCaseAuthorizeUrl,
  consumeOAuthState,
  createOAuthState,
  exchangeMyCaseCode,
  getMyCaseConnectionStatus,
  isMyCaseConfigured,
  syncLeadToMyCase,
} from './mycase';
import {
  buildPostDocumentReply,
  findMatchingCreditors,
  getConversationStage,
  getQuickRepliesForStage,
  inferServiceHint,
  isDebtBuyerCreditor,
  runHybridSignupChat,
  type ChatTurn,
  type ConversationStage,
} from './ai';
import { analyzeCourtPaperDocument } from './gemini';
import {
  decodeBase64ToBytes,
  deleteLeadDocuments,
  linkSessionDocumentsToLead,
  listDocumentsMetaByLeadIds,
  loadDocumentBase64,
  saveLeadDocument,
} from './documents';
import {
  getChatAnalytics,
  getChatSessionsByLeadIds,
  getChatSessionTranscript,
  linkChatSessionToLead,
  recordChatTurn,
} from './chatLog';
import { buildTrainingInsightsReport, generateAiTrainingSuggestions } from './trainingInsights';
import {
  requestAdminLoginCode,
  revokeAdminSessionToken,
  verifyAdminLoginCode,
  verifyAdminSessionToken,
} from './adminAuth';
import {
  getSinchConfigStatus,
  handleSinchWebhook,
  isSinchSmsConfigured,
  listRecentSmsLogs,
  sendSinchSms,
} from './sinch';
import { getKnowledgeStats, syncBundledKnowledgeBatch, upsertKnowledgeChunks, type KnowledgeChunk } from './rag';
import { renderQuoteSummaryHtml } from './summaryHtml';
import { runFollowUpSweep, sendManualIntakeHandoff, sendQuoteNotifications } from './notifications';
import { handlePublicAgentApi, isPublicAgentRoute } from './agentApi';

const JSON_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

async function parseJsonBody<T>(request: Request, maxBytes = 64 * 1024): Promise<T | null> {
  const len = Number(request.headers.get('content-length') ?? '0');
  if (len > maxBytes) return null;
  try {
    const text = await request.text();
    if (text.length > maxBytes) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

let leadSchemaReady = false;

async function ensureLeadSchemaColumns(env: Env): Promise<void> {
  if (leadSchemaReady || !env.DB) return;
  try {
    const info = await env.DB.prepare('PRAGMA table_info(signup_leads)').all<{ name: string }>();
    const existing = new Set((info.results ?? []).map((c) => String(c.name || '').toLowerCase()));
    if (existing.size === 0) return;

    const needed: Array<[string, string]> = [
      ['last_step', "TEXT NOT NULL DEFAULT 'quote'"],
      ['email_sent_at', 'TEXT'],
      ['sms_sent_at', 'TEXT'],
      ['firm_notified_at', 'TEXT'],
      ['followup_24h_sent_at', 'TEXT'],
      ['lawpay_paid_at', 'TEXT'],
      ['lawpay_transaction_id', 'TEXT'],
      ['contacted_at', 'TEXT'],
      ['admin_notes', 'TEXT'],
      ['service_code', 'TEXT'],
      ['review_flag', 'TEXT'],
      ['served_days_bucket', 'TEXT'],
      ['prior_notice', 'TEXT'],
    ];

    for (const [col, def] of needed) {
      if (!existing.has(col)) {
        await env.DB.prepare(`ALTER TABLE signup_leads ADD COLUMN ${col} ${def}`).run().catch(() => {});
      }
    }
    leadSchemaReady = true;
  } catch (err) {
    console.error(JSON.stringify({ event: 'ensure_lead_schema_error', error: String(err) }));
  }
}

async function checkAdminAuth(
  request: Request,
  env: Env
): Promise<'ok' | 'missing_secret' | 'unauthorized'> {
  const auth = request.headers.get('authorization') ?? '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const urlToken = (new URL(request.url).searchParams.get('admin_token') ?? '').trim();
  const supplied = bearer || urlToken;

  // 1. Check 7-day email-verified admin session token (ffadm_...)
  if (supplied && supplied.startsWith('ffadm_')) {
    const sess = await verifyAdminSessionToken(env, supplied);
    return sess.valid ? 'ok' : 'unauthorized';
  }

  // 2. Fallback: static ADMIN_TOKEN secret
  const expected = (env.ADMIN_TOKEN ?? '').trim();
  if (!expected && !(env.RESEND_API_KEY || '').trim()) return 'missing_secret';
  if (!expected || !supplied) return 'unauthorized';
  return (await timingSafeEqualStr(supplied, expected)) ? 'ok' : 'unauthorized';
}

async function isAdminAuthorized(request: Request, env: Env): Promise<boolean> {
  return (await checkAdminAuth(request, env)) === 'ok';
}

function adminAuthErrorResponse(status: 'missing_secret' | 'unauthorized'): Response {
  if (status === 'missing_secret') {
    return jsonResponse(
      {
        error:
          'ADMIN_TOKEN is not configured on this Cloudflare Worker yet. Add a Secret named ADMIN_TOKEN under Workers & Pages → ffai-content → Settings → Variables and Secrets, then click Deploy.',
        code: 'ADMIN_TOKEN_MISSING',
      },
      503
    );
  }
  return jsonResponse({ error: 'Invalid admin token. Please check your password and try again.', code: 'INVALID_TOKEN' }, 401);
}

function normalizeLocale(raw: unknown): Locale {
  return raw === 'es' ? 'es' : 'en';
}

function wantsMarkdownResponse(acceptHeader: string): boolean {
  const lower = acceptHeader.toLowerCase();
  if (!lower.includes('text/markdown')) return false;
  if (!lower.includes('text/html')) return true;
  const parts = lower.split(',').map((p) => p.trim());
  let mdQ = -1;
  let htmlQ = -1;
  for (const part of parts) {
    const [media, ...params] = part.split(';').map((x) => x.trim());
    const qParam = params.find((p) => p.startsWith('q='));
    const q = qParam ? Number.parseFloat(qParam.slice(2)) : 1;
    const val = Number.isFinite(q) ? q : 1;
    if (media === 'text/markdown') mdQ = Math.max(mdQ, val);
    if (media === 'text/html') htmlQ = Math.max(htmlQ, val);
  }
  return mdQ > htmlQ;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // Public Agent API & Remote MCP Server (/api/deadline, /api/collectors, /api/intake, /mcp)
    if (isPublicAgentRoute(pathname)) {
      return handlePublicAgentApi(request, env, ctx, ensureLeadSchemaColumns);
    }

    // Serve pre-built static .md Markdown twins with clean Content-Type & CORS headers
    if (request.method === 'GET' && pathname.endsWith('.md') && !pathname.startsWith('/admin')) {
      const mdRes = await env.ASSETS.fetch(request);
      if (mdRes.ok) {
        const headers = new Headers(mdRes.headers);
        headers.set('Content-Type', 'text/markdown; charset=utf-8');
        headers.set('Access-Control-Allow-Origin', '*');
        headers.set('Cache-Control', 'public, max-age=3600');
        return new Response(mdRes.body, { status: 200, headers });
      }
      return mdRes;
    }

    // Content negotiation: serve pre-built Markdown twins when agents request Accept: text/markdown
    if (
      request.method === 'GET' &&
      !pathname.startsWith('/api/') &&
      !pathname.startsWith('/admin') &&
      !pathname.endsWith('.md') &&
      wantsMarkdownResponse(request.headers.get('accept') || '')
    ) {
      const mdPath = pathname === '/' ? '/index.md' : `${pathname.replace(/\/$/, '')}.md`;
      const mdRes = await env.ASSETS.fetch(new Request(new URL(mdPath, request.url).toString(), { method: 'GET' }));
      if (mdRes.ok) {
        const headers = new Headers(mdRes.headers);
        headers.set('Content-Type', 'text/markdown; charset=utf-8');
        headers.set('Vary', 'Accept');
        headers.set('Access-Control-Allow-Origin', '*');
        return new Response(mdRes.body, { status: 200, headers });
      }
    }

    if (
      !pathname.startsWith('/api/signup/') &&
      !pathname.startsWith('/api/mycase/') &&
      !pathname.startsWith('/api/admin/') &&
      !pathname.startsWith('/api/sinch/') &&
      !pathname.startsWith('/api/webhooks/')
    ) {
      return env.ASSETS.fetch(request);
    }

    // 1. GET /api/signup/config — public config (approved creditors, min amount, options)
    if (pathname === '/api/signup/config' && request.method === 'GET') {
      const config = await loadPricingConfig(env);
      return jsonResponse({
        minAmount: config.minAmount,
        creditors: config.creditors,
        phoneDisplay: '877-227-2872',
        phoneTel: 'tel:+18772272872',
      });
    }

    // 2. POST /api/signup/chat — Hybrid conversational assistant (Gemini primary -> Workers AI -> Closer fallback)
    if (pathname === '/api/signup/chat' && request.method === 'POST') {
      const body = await parseJsonBody<{
        message?: string;
        history?: ChatTurn[];
        intake?: SignupIntake;
        locale?: Locale;
        fromStage?: ConversationStage;
        sessionId?: string;
        sourcePage?: string;
      }>(request);

      if (!body || typeof body.message !== 'string' || !body.message.trim()) {
        return jsonResponse({ error: 'Message is required.' }, 400);
      }

      const config = await loadPricingConfig(env);
      const locale = normalizeLocale(body.locale);
      const intakeIn = body.intake && typeof body.intake === 'object' ? body.intake : {};
      const stageBefore = body.fromStage || getConversationStage(intakeIn);
      const result = await runHybridSignupChat(env, {
        message: body.message.trim(),
        history: Array.isArray(body.history) ? body.history : [],
        intake: intakeIn,
        locale,
        creditors: config.creditors,
        fromStage: stageBefore,
      });

      const mergedForLog: SignupIntake = { ...intakeIn, ...result.extracted };
      const sessionId =
        typeof body.sessionId === 'string' && body.sessionId.trim().length >= 4
          ? body.sessionId.trim().slice(0, 80)
          : '';

      // Progressively hydrate D1 + Vectorize AND log anonymized chat analytics in background
      ctx.waitUntil(
        Promise.all([
          syncBundledKnowledgeBatch(env, 25).catch(() => {}),
          sessionId
            ? recordChatTurn(env, {
                sessionId,
                locale,
                sourcePage: typeof body.sourcePage === 'string' ? body.sourcePage : null,
                stageBefore,
                stageAfter: result.stage,
                userMessage: body.message.trim(),
                assistantReply: result.reply,
                modelUsed: result.modelUsed,
                serviceCodeHint: result.serviceCodeHint,
                intake: mergedForLog,
                extractedKeys: Object.keys(result.extracted),
                outsideCalifornia: result.outsideCalifornia,
                isDeclined: result.isDeclined,
                readyForQuote: result.readyForQuote,
                hadDocument: false,
              })
            : Promise.resolve(),
        ])
      );

      console.log(
        JSON.stringify({
          event: 'signup_chat',
          locale,
          modelUsed: result.modelUsed,
          nextStep: result.nextStep,
          serviceCodeHint: result.serviceCodeHint,
          ragSourcesCount: result.ragSources.length,
          extractedKeys: Object.keys(result.extracted),
        })
      );

      return jsonResponse(result);
    }

    // 2a. POST /api/signup/upload-doc — Multimodal court paper photo/PDF extraction (Gemini Vision -> Workers AI Vision)
    if (pathname === '/api/signup/upload-doc' && request.method === 'POST') {
      const body = await parseJsonBody<{
        dataUrl?: string;
        base64Data?: string;
        mimeType?: string;
        fileName?: string;
        intake?: SignupIntake;
        locale?: Locale;
        fromStage?: ConversationStage;
        sessionId?: string;
        sourcePage?: string;
        leadId?: string;
        accessToken?: string;
      }>(request, 6 * 1024 * 1024);

      if (!body) {
        return jsonResponse({ error: 'File is too large or invalid payload (max 4 MB).' }, 400);
      }

      let mimeType = (body.mimeType || '').trim().toLowerCase();
      let base64Data = (body.base64Data || '').trim();
      if (typeof body.dataUrl === 'string' && body.dataUrl.startsWith('data:')) {
        const m = body.dataUrl.match(/^data:([^;]+);base64,(.+)$/s);
        if (m) {
          mimeType = m[1].trim().toLowerCase();
          base64Data = m[2].trim();
        }
      }

      const ALLOWED_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']);
      if (!ALLOWED_MIMES.has(mimeType) || !base64Data) {
        return jsonResponse({ error: 'Please upload a JPG, PNG, WebP photo, or PDF document.' }, 400);
      }
      if (mimeType === 'image/jpg') mimeType = 'image/jpeg';

      const config = await loadPricingConfig(env);
      const locale = normalizeLocale(body.locale);
      const intakeIn = body.intake && typeof body.intake === 'object' ? body.intake : {};
      const stageBefore = body.fromStage || getConversationStage(intakeIn);

      // Verify optional leadId + accessToken so the saved document attaches directly to the lead
      const incomingLeadId = (body.leadId ?? '').trim();
      const incomingToken = (body.accessToken ?? '').trim();
      let verifiedLead: LeadRecord | null = null;
      if (incomingLeadId && incomingToken) {
        const candidate = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?')
          .bind(incomingLeadId)
          .first<LeadRecord>();
        if (candidate && (await timingSafeEqualStr(candidate.access_token, incomingToken))) {
          verifiedLead = candidate;
        }
      }

      const doc = await analyzeCourtPaperDocument(env, {
        base64Data,
        mimeType,
        locale,
        creditors: config.creditors,
      });

      const docExtractedWithFlags: Partial<SignupIntake> = {
        ...doc.extracted,
        docUploadPrompted: true,
        docUploaded: true,
      };
      if (docExtractedWithFlags.creditor && docExtractedWithFlags.creditor.trim().length >= 2) {
        const credMatches = findMatchingCreditors(docExtractedWithFlags.creditor, config.creditors);
        if (credMatches.length > 0) {
          docExtractedWithFlags.creditor = credMatches[0];
          docExtractedWithFlags.unknownPlaintiff = false;
        } else {
          docExtractedWithFlags.unknownPlaintiff = true;
        }
      }

      const merged: SignupIntake = { lawsuitState: 'California', ...intakeIn, ...docExtractedWithFlags };
      const nextStage = getConversationStage(merged);
      const serviceHint = inferServiceHint(merged);
      const isPostSignupUpload = verifiedLead?.status === 'accepted';
      const reply = isPostSignupUpload
        ? locale === 'es'
          ? '¡Listo! Adjuntamos su documento a su expediente y lo enviamos directamente a nuestro equipo legal. Puede subir páginas adicionales o continuar al pago en LawPay abajo.'
          : "Got it — we've attached your document to your case file and sent it directly to our legal team. You can upload additional pages anytime or proceed to LawPay below."
        : doc.ok
          ? buildPostDocumentReply(doc.summary, nextStage, merged, locale)
          : doc.summary;

      const sessionId =
        typeof body.sessionId === 'string' && body.sessionId.trim().length >= 4
          ? body.sessionId.trim().slice(0, 80)
          : '';

      // Persist the uploaded photo/PDF in D1 so it can be attached to staff emails and downloaded in /admin/leads
      const savedDoc = await saveLeadDocument(env, {
        leadId: verifiedLead?.id ?? null,
        sessionId: sessionId || null,
        fileName: body.fileName,
        mimeType,
        base64Data,
        documentType: doc.documentType,
        extractedSummary: doc.summary,
      });

      const readyForQuoteNow =
        nextStage === 'readyForQuote' ||
        nextStage === 'attorneyReviewM2v' ||
        nextStage === 'staffReviewCsdBoundary' ||
        nextStage === 'unknownPlaintiffReview';

      if (verifiedLead && savedDoc) {
        // Keep partial lead fields fresh with any OCR-extracted data before sending document notification
        if (verifiedLead.status === 'partial') {
          const ocrAmt =
            typeof merged.debtAmount === 'number' && Number.isFinite(merged.debtAmount) && merged.debtAmount > 0
              ? merged.debtAmount
              : 0;
          const ocrCred = (merged.creditor ?? '').trim().slice(0, 140);
          const ocrAction = (merged.debtCollectorAction ?? '').trim().slice(0, 140);
          const ocrInfo = (merged.additionalInfo ?? '').trim().slice(0, 1500);
          await env.DB.prepare(
            `UPDATE signup_leads
             SET debt_collector_action = CASE WHEN ? != '' THEN ? ELSE debt_collector_action END,
                 creditor = CASE WHEN ? != '' THEN ? ELSE creditor END,
                 debt_amount = CASE WHEN ? > 0 THEN ? ELSE debt_amount END,
                 additional_info = CASE WHEN ? != '' THEN ? ELSE additional_info END,
                 updated_at = datetime('now')
             WHERE id = ?`
          )
            .bind(
              ocrAction,
              ocrAction,
              ocrCred,
              ocrCred,
              ocrAmt,
              ocrAmt,
              ocrInfo,
              ocrInfo,
              verifiedLead.id
            )
            .run();
        }
        // Send a staff email with the attachment immediately for pre-quote uploads OR post-signup document uploads
        if (!readyForQuoteNow || isPostSignupUpload) {
          const refreshedLead = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?')
            .bind(verifiedLead.id)
            .first<LeadRecord>();
          if (refreshedLead) {
            ctx.waitUntil(
              sendQuoteNotifications(env, refreshedLead, env.PUBLIC_BASE_URL || url.origin, 'document')
            );
          }
        }
      }

      if (sessionId) {
        ctx.waitUntil(
          recordChatTurn(env, {
            sessionId,
            locale,
            sourcePage: typeof body.sourcePage === 'string' ? body.sourcePage : null,
            stageBefore,
            stageAfter: nextStage,
            userMessage: `[Uploaded court document: ${doc.documentType}${body.fileName ? ` (${body.fileName.slice(0, 60)})` : ''}]`,
            assistantReply: reply,
            modelUsed: doc.modelUsed,
            serviceCodeHint: serviceHint,
            intake: merged,
            extractedKeys: Object.keys(doc.extracted),
            outsideCalifornia: nextStage === 'outsideCalifornia',
            isDeclined:
              nextStage === 'declinedCsdLate' ||
              nextStage === 'declinedPreLitPersonal' ||
              nextStage === 'outsideCalifornia',
            readyForQuote: nextStage === 'readyForQuote',
            hadDocument: true,
          })
        );
      }

      return jsonResponse({
        ok: doc.ok,
        documentId: savedDoc?.id ?? null,
        documentSaved: Boolean(savedDoc),
        fileName: savedDoc?.file_name ?? body.fileName ?? null,
        documentType: doc.documentType,
        reply,
        extracted: docExtractedWithFlags,
        stage: nextStage,
        nextStep: nextStage === 'readyForQuote' ? 'quote' : nextStage,
        serviceCodeHint: serviceHint,
        readyForQuote: readyForQuoteNow,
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
        modelUsed: doc.modelUsed,
      });
    }

    // 2b. POST /api/signup/partial — early lead capture right after Step 2 (name/phone/email)
    if (pathname === '/api/signup/partial' && request.method === 'POST') {
      await ensureLeadSchemaColumns(env);
      const body = await parseJsonBody<{
        intake?: SignupIntake;
        locale?: Locale;
        sourcePage?: string;
        leadId?: string;
        accessToken?: string;
        sessionId?: string;
      }>(request);

      if (!body?.intake || typeof body.intake !== 'object') {
        return jsonResponse({ error: 'Intake payload is required.' }, 400);
      }

      const firstName = (body.intake.firstName ?? '').trim().slice(0, 80);
      const lastName = (body.intake.lastName ?? '').trim().slice(0, 80);
      const rawPhone = (body.intake.phone ?? '').trim();
      const rawEmail = (body.intake.email ?? '').trim().slice(0, 160);
      const email = rawEmail && isValidEmail(rawEmail) ? rawEmail : '';
      const action = (body.intake.debtCollectorAction ?? '').trim().slice(0, 140);
      const creditor = (body.intake.creditor ?? '').trim().slice(0, 140);
      const debtType = (body.intake.debtType ?? '').trim().slice(0, 80);
      const lawsuitState = (body.intake.lawsuitState ?? 'California').trim().slice(0, 60) || 'California';
      const additionalInfo = (body.intake.additionalInfo ?? '').trim().slice(0, 1500);
      const debtAmount =
        typeof body.intake.debtAmount === 'number' && Number.isFinite(body.intake.debtAmount) && body.intake.debtAmount > 0
          ? body.intake.debtAmount
          : 0;

      if (!firstName || !isValidPhone(rawPhone)) {
        return jsonResponse({ error: 'Valid name and 10-digit phone are required.' }, 422);
      }

      const phone = normalizePhone(rawPhone);
      const locale = normalizeLocale(body.locale);
      const sourcePage = typeof body.sourcePage === 'string' ? body.sourcePage.slice(0, 300) : null;

      // Update existing partial record in place if leadId + accessToken match
      const incomingLeadId = (body.leadId ?? '').trim();
      const incomingToken = (body.accessToken ?? '').trim();
      let existing: LeadRecord | null = null;
      if (incomingLeadId && incomingToken) {
        const candidate = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?')
          .bind(incomingLeadId)
          .first<LeadRecord>();
        if (candidate && (await timingSafeEqualStr(candidate.access_token, incomingToken))) {
          existing = candidate;
        }
      }

      if (existing && existing.status === 'partial') {
        const hadDebtBefore = Number(existing.debt_amount || 0) > 0;
        const shouldAutoNotifyNow = debtAmount > 0 && (!hadDebtBefore || !existing.firm_notified_at);

        await env.DB.prepare(
          `UPDATE signup_leads
           SET locale = ?,
               debt_collector_action = CASE WHEN ? != '' THEN ? ELSE debt_collector_action END,
               first_name = ?,
               last_name = ?,
               phone = ?,
               email = CASE WHEN ? != '' THEN ? ELSE email END,
               lawsuit_state = CASE WHEN ? != '' THEN ? ELSE lawsuit_state END,
               creditor = CASE WHEN ? != '' THEN ? ELSE creditor END,
               debt_amount = CASE WHEN ? > 0 THEN ? ELSE debt_amount END,
               debt_type = CASE WHEN ? != '' THEN ? ELSE debt_type END,
               additional_info = CASE WHEN ? != '' THEN ? ELSE additional_info END,
               source_page = COALESCE(?, source_page),
               last_step = 'partial_chat',
               updated_at = datetime('now')
           WHERE id = ?`
        )
          .bind(
            locale,
            action,
            action,
            firstName,
            lastName,
            phone,
            email,
            email,
            lawsuitState,
            lawsuitState,
            creditor,
            creditor,
            debtAmount,
            debtAmount,
            debtType,
            debtType,
            additionalInfo,
            additionalInfo,
            sourcePage,
            existing.id
          )
          .run();

        const updated = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?')
          .bind(existing.id)
          .first<LeadRecord>();
        if (updated) {
          if (typeof body.sessionId === 'string' && body.sessionId.trim().length >= 4) {
            const sid = body.sessionId.trim().slice(0, 80);
            await Promise.all([
              linkSessionDocumentsToLead(env, sid, updated.id),
              linkChatSessionToLead(env, sid, updated.id),
            ]);
          }
          ctx.waitUntil(
            Promise.all([
              syncLeadToMyCase(env, updated),
              shouldAutoNotifyNow
                ? sendQuoteNotifications(env, updated, env.PUBLIC_BASE_URL || url.origin, 'partial')
                : Promise.resolve(),
            ])
          );
        }

        return jsonResponse({
          leadId: existing.id,
          quoteNumber: existing.quote_number,
          accessToken: existing.access_token,
        });
      }

      const id = crypto.randomUUID();
      const quoteNumber = generateQuoteNumber();
      const accessToken = generateAccessToken();
      const quoteExpiresAt = computeExpiryDateIso(7);

      await env.DB.prepare(
        `INSERT INTO signup_leads (
          id, quote_number, access_token, locale, status, disqualification_reason,
          debt_collector_action, first_name, last_name, phone, email, user_goal,
          lawsuit_state, creditor, creditor_type, debt_amount, debt_type, additional_info,
          flat_fee, business_surcharge, installment_fee, court_fee, total_fee,
          savings_bonus_pct, quote_expires_at, lawpay_url, mycase_sync_status, source_page, last_step
        ) VALUES (?, ?, ?, ?, 'partial', NULL, ?, ?, ?, ?, ?, '', ?, ?, '', ?, ?, ?, 0, 0, 0, 0, 0, 0, ?, NULL, 'pending', ?, 'userInfo')`
      )
        .bind(
          id,
          quoteNumber,
          accessToken,
          locale,
          action,
          firstName,
          lastName,
          phone,
          email,
          lawsuitState,
          creditor,
          debtAmount,
          debtType,
          additionalInfo,
          quoteExpiresAt,
          sourcePage
        )
        .run();

      const saved = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?')
        .bind(id)
        .first<LeadRecord>();

      if (saved) {
        if (typeof body.sessionId === 'string' && body.sessionId.trim().length >= 4) {
          const sid = body.sessionId.trim().slice(0, 80);
          await Promise.all([
            linkSessionDocumentsToLead(env, sid, saved.id),
            linkChatSessionToLead(env, sid, saved.id),
          ]);
        }
        // Wait to fire routed staff email until debtAmount is known so <$7k goes to Danny and $7k+ goes to info@fullmanfirm.com
        ctx.waitUntil(
          Promise.all([
            syncLeadToMyCase(env, saved),
            debtAmount > 0
              ? sendQuoteNotifications(env, saved, env.PUBLIC_BASE_URL || url.origin, 'partial')
              : Promise.resolve(),
          ])
        );
      }

      console.log(JSON.stringify({ event: 'signup_partial_captured', quoteNumber, locale }));

      return jsonResponse({
        leadId: id,
        quoteNumber,
        accessToken,
      });
    }

    // 3. POST /api/signup/quote — deterministic validation, pricing, D1 save/upgrade, MyCase sync & quote delivery
    if (pathname === '/api/signup/quote' && request.method === 'POST') {
      await ensureLeadSchemaColumns(env);
      const body = await parseJsonBody<{
        intake?: SignupIntake;
        locale?: Locale;
        sourcePage?: string;
        leadId?: string;
        accessToken?: string;
        sessionId?: string;
      }>(request);

      if (!body?.intake || typeof body.intake !== 'object') {
        return jsonResponse({ error: 'Intake payload is required.' }, 400);
      }

      const validated = validateCompleteIntake(body.intake);
      if (!validated.ok) {
        return jsonResponse({ error: 'Validation failed.', fieldErrors: validated.errors }, 422);
      }

      const intake = validated.data;
      const locale = normalizeLocale(body.locale);
      const config = await loadPricingConfig(env);
      const sourcePage = typeof body.sourcePage === 'string' ? body.sourcePage.slice(0, 300) : null;

      // Upgrade existing partial lead in place if valid leadId + accessToken were supplied
      const incomingLeadId = (body.leadId ?? '').trim();
      const incomingToken = (body.accessToken ?? '').trim();
      let existing: LeadRecord | null = null;
      if (incomingLeadId && incomingToken) {
        const candidate = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?')
          .bind(incomingLeadId)
          .first<LeadRecord>();
        if (candidate && (await timingSafeEqualStr(candidate.access_token, incomingToken))) {
          existing = candidate;
        }
      }

      const id = existing ? existing.id : crypto.randomUUID();
      const quoteNumber = existing ? existing.quote_number : generateQuoteNumber();
      const accessToken = existing ? existing.access_token : generateAccessToken();
      const quote = calculateQuote(intake, config, env.LAWPAY_OPERATING_URL, quoteNumber);

      if (existing) {
        await env.DB.prepare(
          `UPDATE signup_leads
           SET locale = ?,
               status = ?,
               disqualification_reason = ?,
               service_code = ?,
               review_flag = ?,
               served_days_bucket = ?,
               prior_notice = ?,
               debt_collector_action = ?,
               first_name = ?,
               last_name = ?,
               phone = ?,
               email = ?,
               user_goal = ?,
               lawsuit_state = ?,
               creditor = ?,
               creditor_type = ?,
               debt_amount = ?,
               debt_type = ?,
               additional_info = ?,
               flat_fee = ?,
               business_surcharge = ?,
               installment_fee = ?,
               court_fee = ?,
               total_fee = ?,
               savings_bonus_pct = ?,
               quote_expires_at = ?,
               lawpay_url = ?,
               source_page = COALESCE(?, source_page),
               last_step = 'quote',
               updated_at = datetime('now')
           WHERE id = ?`
        )
          .bind(
            locale,
            quote.status,
            quote.disqualificationReason,
            quote.serviceCode,
            quote.reviewFlag,
            intake.servedDaysBucket ?? null,
            intake.priorNotice ?? null,
            intake.debtCollectorAction,
            intake.firstName,
            intake.lastName,
            intake.phone,
            intake.email,
            intake.userGoal,
            intake.lawsuitState,
            intake.creditor,
            intake.creditorType,
            intake.debtAmount,
            intake.debtType,
            intake.additionalInfo,
            quote.flatFee,
            quote.businessSurcharge,
            quote.installmentFee,
            quote.courtFee,
            quote.totalFee,
            quote.savingsBonusPct,
            quote.quoteExpiresAt,
            quote.lawpayUrl,
            sourcePage,
            id
          )
          .run();
      } else {
        await env.DB.prepare(
          `INSERT INTO signup_leads (
            id, quote_number, access_token, locale, status, disqualification_reason,
            service_code, review_flag, served_days_bucket, prior_notice,
            debt_collector_action, first_name, last_name, phone, email, user_goal,
            lawsuit_state, creditor, creditor_type, debt_amount, debt_type, additional_info,
            flat_fee, business_surcharge, installment_fee, court_fee, total_fee,
            savings_bonus_pct, quote_expires_at, lawpay_url, mycase_sync_status, source_page, last_step
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, 'quote')`
        )
          .bind(
            id,
            quoteNumber,
            accessToken,
            locale,
            quote.status,
            quote.disqualificationReason,
            quote.serviceCode,
            quote.reviewFlag,
            intake.servedDaysBucket ?? null,
            intake.priorNotice ?? null,
            intake.debtCollectorAction,
            intake.firstName,
            intake.lastName,
            intake.phone,
            intake.email,
            intake.userGoal,
            intake.lawsuitState,
            intake.creditor,
            intake.creditorType,
            intake.debtAmount,
            intake.debtType,
            intake.additionalInfo,
            quote.flatFee,
            quote.businessSurcharge,
            quote.installmentFee,
            quote.courtFee,
            quote.totalFee,
            quote.savingsBonusPct,
            quote.quoteExpiresAt,
            quote.lawpayUrl,
            sourcePage
          )
          .run();
      }

      const savedLead = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?')
        .bind(id)
        .first<LeadRecord>();

      if (savedLead) {
        if (typeof body.sessionId === 'string' && body.sessionId.trim().length >= 4) {
          const sid = body.sessionId.trim().slice(0, 80);
          await Promise.all([
            linkSessionDocumentsToLead(env, sid, savedLead.id),
            linkChatSessionToLead(env, sid, savedLead.id),
          ]);
        }
        ctx.waitUntil(
          Promise.all([
            syncLeadToMyCase(env, savedLead),
            sendQuoteNotifications(env, savedLead, env.PUBLIC_BASE_URL || url.origin, 'quote'),
          ])
        );
      }

      console.log(
        JSON.stringify({
          event: 'signup_quote_created',
          quoteNumber,
          upgradedPartial: Boolean(existing),
          status: quote.status,
          qualified: quote.qualified,
          totalFee: quote.totalFee,
          locale,
        })
      );

      return jsonResponse({
        leadId: id,
        quoteNumber,
        accessToken,
        isDebtBuyer: isDebtBuyerCreditor(intake.creditor),
        summaryUrl: `/api/signup/summary/${quoteNumber}?token=${accessToken}`,
        ...quote,
      });
    }

    // 3b. POST /api/signup/send-quote — on-demand Email/SMS delivery of a generated quote
    if (pathname === '/api/signup/send-quote' && request.method === 'POST') {
      const body = await parseJsonBody<{
        quoteNumber?: string;
        accessToken?: string;
      }>(request);

      const quoteNumber = (body?.quoteNumber ?? '').trim();
      const accessToken = (body?.accessToken ?? '').trim();
      if (!quoteNumber || !accessToken) {
        return jsonResponse({ error: 'Quote number and access token are required.' }, 400);
      }

      const lead = await env.DB.prepare('SELECT * FROM signup_leads WHERE quote_number = ?')
        .bind(quoteNumber)
        .first<LeadRecord>();

      if (!lead || !(await timingSafeEqualStr(lead.access_token, accessToken))) {
        return jsonResponse({ error: 'Quote not found or invalid access token.' }, 404);
      }

      const baseUrl = env.PUBLIC_BASE_URL || url.origin;
      const result = await sendQuoteNotifications(env, lead, baseUrl, 'quote');
      return jsonResponse({
        ok: true,
        ...result,
        summaryUrl: `${baseUrl.replace(/\/$/, '')}/api/signup/summary/${quoteNumber}?token=${accessToken}`,
      });
    }

    // 4. POST /api/signup/accept — record digital signature acceptance, sync MyCase, return LawPay URL
    if (pathname === '/api/signup/accept' && request.method === 'POST') {
      const body = await parseJsonBody<{
        quoteNumber?: string;
        accessToken?: string;
        acceptedName?: string;
      }>(request);

      const quoteNumber = (body?.quoteNumber ?? '').trim();
      const accessToken = (body?.accessToken ?? '').trim();
      const acceptedName = (body?.acceptedName ?? '').trim();

      if (!quoteNumber || !accessToken || acceptedName.length < 2) {
        return jsonResponse({ error: 'Please enter your full name to accept the terms.' }, 400);
      }

      const lead = await env.DB.prepare('SELECT * FROM signup_leads WHERE quote_number = ?')
        .bind(quoteNumber)
        .first<LeadRecord>();

      if (!lead || !(await timingSafeEqualStr(lead.access_token, accessToken))) {
        return jsonResponse({ error: 'Quote not found or invalid access token.' }, 404);
      }

      if (lead.status !== 'qualified' && lead.status !== 'accepted') {
        return jsonResponse({ error: 'This quote requires manual attorney review before payment.' }, 409);
      }

      const acceptedAt = new Date().toISOString();
      const acceptedIp = request.headers.get('cf-connecting-ip') ?? 'unknown';
      const acceptedUserAgent = (request.headers.get('user-agent') ?? '').slice(0, 300);

      await env.DB.prepare(
        `UPDATE signup_leads
         SET status = 'accepted',
             accepted_name = ?,
             accepted_at = ?,
             accepted_ip = ?,
             accepted_user_agent = ?,
             last_step = 'accepted',
             updated_at = datetime('now')
         WHERE id = ?`
      )
        .bind(acceptedName.slice(0, 120), acceptedAt, acceptedIp, acceptedUserAgent, lead.id)
        .run();

      const updatedLead = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?')
        .bind(lead.id)
        .first<LeadRecord>();

      if (updatedLead) {
        ctx.waitUntil(
          Promise.all([
            syncLeadToMyCase(env, updatedLead),
            sendQuoteNotifications(env, updatedLead, env.PUBLIC_BASE_URL || url.origin, 'accepted'),
          ])
        );
      }

      console.log(
        JSON.stringify({
          event: 'signup_terms_accepted',
          quoteNumber,
          acceptedAt,
        })
      );

      return jsonResponse({
        accepted: true,
        quoteNumber,
        acceptedAt,
        lawpayUrl: lead.lawpay_url,
        summaryUrl: `/api/signup/summary/${quoteNumber}?token=${accessToken}`,
      });
    }

    // 5. GET /api/signup/summary/:quoteNumber — printable/save-as-PDF quote & terms sheet
    const summaryMatch = pathname.match(/^\/api\/signup\/summary\/(\d{6,12})$/);
    if (summaryMatch && request.method === 'GET') {
      const quoteNumber = summaryMatch[1];
      const token = url.searchParams.get('token') ?? '';
      if (!token) {
        return new Response('Missing access token.', { status: 401 });
      }

      const lead = await env.DB.prepare('SELECT * FROM signup_leads WHERE quote_number = ?')
        .bind(quoteNumber)
        .first<LeadRecord>();

      if (!lead || !(await timingSafeEqualStr(lead.access_token, token))) {
        return new Response('Quote not found.', { status: 404 });
      }

      return new Response(renderQuoteSummaryHtml(lead), {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      });
    }

    // 6. MyCase OAuth 2.0 & Admin endpoints (protected by ADMIN_TOKEN secret)
    if (pathname === '/api/mycase/status' && request.method === 'GET') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized. Provide Authorization: Bearer <ADMIN_TOKEN>.' }, 401);
      }
      const status = await getMyCaseConnectionStatus(env);
      return jsonResponse(status);
    }

    if (pathname === '/api/mycase/authorize' && request.method === 'GET') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized. Provide ?admin_token=<ADMIN_TOKEN> or Bearer header.' }, 401);
      }
      if (!isMyCaseConfigured(env)) {
        return jsonResponse(
          {
            error:
              'MyCase OAuth credentials are not configured yet. Set MYCASE_CLIENT_ID and MYCASE_CLIENT_SECRET via Wrangler secrets.',
          },
          503
        );
      }
      const state = await createOAuthState(env);
      const authUrl = buildMyCaseAuthorizeUrl(env, url, state);
      return Response.redirect(authUrl, 302);
    }

    if (pathname === '/api/mycase/callback' && request.method === 'GET') {
      const code = url.searchParams.get('code') ?? '';
      const state = url.searchParams.get('state') ?? '';
      const errParam = url.searchParams.get('error');

      if (errParam) {
        return jsonResponse({ error: `MyCase authorization denied: ${errParam}` }, 400);
      }
      if (!code || !state) {
        return jsonResponse({ error: 'Missing OAuth code or state parameter.' }, 400);
      }
      const validState = await consumeOAuthState(env, state);
      if (!validState) {
        return jsonResponse({ error: 'Invalid or expired OAuth state.' }, 400);
      }

      try {
        const saved = await exchangeMyCaseCode(env, url, code);
        console.log(JSON.stringify({ event: 'mycase_oauth_connected', firmUuid: saved.firm_uuid }));
        return new Response(
          `<!doctype html><html><body style="font-family:sans-serif;max-width:560px;margin:60px auto;padding:20px;">
            <h2 style="color:#084b52;">MyCase Connected Successfully</h2>
            <p>The Fullman Firm signup bot is now authorized to sync new client leads and signed quotes into MyCase automatically.</p>
            <p>Token expires: ${saved.expires_at} (auto-refreshed automatically).</p>
          </body></html>`,
          { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      } catch (err) {
        console.error(JSON.stringify({ event: 'mycase_oauth_callback_error', error: String(err) }));
        return jsonResponse({ error: 'MyCase token exchange failed.' }, 502);
      }
    }

    if (pathname === '/api/admin/auth/status' && request.method === 'GET') {
      return jsonResponse({
        emailLoginEnabled: Boolean((env.RESEND_API_KEY || '').trim()),
        tokenLoginEnabled: Boolean((env.ADMIN_TOKEN || '').trim()),
      });
    }

    if (pathname === '/api/admin/auth/request-code' && request.method === 'POST') {
      const body = await parseJsonBody<{ email?: string }>(request);
      const email = String(body?.email || '').trim();
      if (!email) {
        return jsonResponse({ ok: false, message: 'Please enter your email address.' }, 400);
      }
      const res = await requestAdminLoginCode(env, email);
      return jsonResponse(res, res.httpStatus);
    }

    if (pathname === '/api/admin/auth/verify-code' && request.method === 'POST') {
      const body = await parseJsonBody<{ email?: string; code?: string }>(request);
      const email = String(body?.email || '').trim();
      const code = String(body?.code || '').trim();
      const res = await verifyAdminLoginCode(env, email, code);
      return jsonResponse(res, res.httpStatus);
    }

    if (pathname === '/api/admin/auth/logout' && request.method === 'POST') {
      const auth = request.headers.get('authorization') ?? '';
      const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
      if (bearer) {
        await revokeAdminSessionToken(env, bearer);
      }
      return jsonResponse({ ok: true });
    }

    if (pathname === '/api/admin/auth-check' && request.method === 'GET') {
      const authStatus = await checkAdminAuth(request, env);
      if (authStatus !== 'ok') return adminAuthErrorResponse(authStatus);
      return jsonResponse({ ok: true });
    }

    if (pathname === '/api/admin/leads' && request.method === 'GET') {
      const authStatus = await checkAdminAuth(request, env);
      if (authStatus !== 'ok') {
        return adminAuthErrorResponse(authStatus);
      }
      try {
        await ensureLeadSchemaColumns(env);
        const rows = await env.DB.prepare(
          `SELECT id, quote_number, access_token, lawpay_url, locale, status, last_step, disqualification_reason,
                  service_code, review_flag, served_days_bucket, prior_notice, lawsuit_state,
                  debt_collector_action, first_name, last_name, email, phone,
                  creditor, debt_amount, debt_type, additional_info, flat_fee, total_fee, savings_bonus_pct,
                  source_page, accepted_name, accepted_at, lawpay_paid_at, lawpay_transaction_id,
                  contacted_at, admin_notes, email_sent_at, sms_sent_at, firm_notified_at, followup_24h_sent_at,
                  mycase_lead_id, mycase_sync_status, mycase_sync_error, created_at, updated_at
           FROM signup_leads
           ORDER BY created_at DESC
           LIMIT 250`
        ).all<Record<string, unknown>>();
        const rawLeads = rows.results ?? [];
        const leadIds = rawLeads.map((r) => String(r.id || '')).filter(Boolean);
        const [docsByLead, chatsByLead] = await Promise.all([
          listDocumentsMetaByLeadIds(env, leadIds),
          getChatSessionsByLeadIds(env, leadIds),
        ]);
        const leadsWithDocs = rawLeads.map((lead) => {
          const lid = String(lead.id || '');
          const chatMeta = chatsByLead[lid];
          return {
            ...lead,
            documents: docsByLead[lid] ?? [],
            chat_session_id: chatMeta?.session_id ?? null,
            chat_last_stage: chatMeta?.last_stage ?? null,
            chat_furthest_stage: chatMeta?.furthest_stage ?? null,
            chat_turns_count: chatMeta?.turns_count ?? 0,
          };
        });
        return jsonResponse({
          leads: leadsWithDocs,
          lawpayWebhookConfigured: Boolean(env.LAWPAY_WEBHOOK_SECRET),
          emailConfigured: Boolean(env.RESEND_API_KEY),
          smsConfigured: Boolean(
            isSinchSmsConfigured(env) ||
              (env.PLIVO_AUTH_ID && env.PLIVO_AUTH_TOKEN && env.PLIVO_FROM_NUMBER) ||
              (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER)
          ),
          sinchStatus: getSinchConfigStatus(env),
          mycaseConfigured: isMyCaseConfigured(env),
        });
      } catch (err) {
        console.error(JSON.stringify({ event: 'admin_leads_query_error', error: String(err) }));
        return jsonResponse({ error: `Dashboard query error: ${String(err).slice(0, 220)}`, code: 'SERVER_ERROR' }, 500);
      }
    }

    const adminSendIntakeMatch = pathname.match(/^\/api\/admin\/leads\/([a-zA-Z0-9-]+)\/send-intake$/);
    if (adminSendIntakeMatch && request.method === 'POST') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      const leadId = adminSendIntakeMatch[1];
      const body =
        (await parseJsonBody<{
          target?: 'auto' | 'intake' | 'danny';
          staffNote?: string;
          stageLabel?: string;
        }>(request)) ?? {};

      const lead = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?')
        .bind(leadId)
        .first<LeadRecord>();
      if (!lead) {
        return jsonResponse({ error: 'Lead not found.' }, 404);
      }

      // Attach recent chat transcript excerpt if a chat session is linked
      let transcriptSummary = '';
      try {
        const chatMap = await getChatSessionsByLeadIds(env, [leadId]);
        const linked = chatMap[leadId];
        if (linked?.session_id) {
          const tr = await getChatSessionTranscript(env, linked.session_id);
          if (tr.turns.length > 0) {
            transcriptSummary = tr.turns
              .slice(-8)
              .map(
                (t) =>
                  `Turn ${t.turn_index} [${t.stage_before} -> ${t.stage_after}]\n  Visitor: ${t.user_message}\n  Bot: ${t.assistant_reply}`
              )
              .join('\n');
          }
        }
      } catch {}

      const result = await sendManualIntakeHandoff(env, lead, {
        target: body.target === 'danny' || body.target === 'intake' ? body.target : 'auto',
        staffNote: typeof body.staffNote === 'string' ? body.staffNote.slice(0, 600) : undefined,
        stageLabel: typeof body.stageLabel === 'string' ? body.stageLabel.slice(0, 80) : undefined,
        transcriptSummary,
      });

      const refreshed = await env.DB.prepare(
        `SELECT id, quote_number, access_token, lawpay_url, locale, status, last_step, disqualification_reason,
                service_code, review_flag, served_days_bucket, prior_notice, lawsuit_state,
                debt_collector_action, first_name, last_name, email, phone,
                creditor, debt_amount, debt_type, additional_info, flat_fee, total_fee, savings_bonus_pct,
                source_page, accepted_name, accepted_at, lawpay_paid_at, lawpay_transaction_id,
                contacted_at, admin_notes, email_sent_at, sms_sent_at, firm_notified_at, followup_24h_sent_at,
                mycase_lead_id, mycase_sync_status, mycase_sync_error, created_at, updated_at
         FROM signup_leads
         WHERE id = ?`
      )
        .bind(leadId)
        .first();

      return jsonResponse({
        ok: true,
        ...result,
        lead: refreshed,
      });
    }

    const adminDocMatch = pathname.match(/^\/api\/admin\/documents\/([a-zA-Z0-9-]+)$/);
    if (adminDocMatch && request.method === 'GET') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      const docId = adminDocMatch[1];
      const loaded = await loadDocumentBase64(env, docId);
      if (!loaded) {
        return jsonResponse({ error: 'Document not found.' }, 404);
      }
      const bytes = decodeBase64ToBytes(loaded.base64Data);
      const safeFileName = loaded.meta.file_name.replace(/["\\\r\n]/g, '_');
      return new Response(bytes, {
        status: 200,
        headers: {
          'Content-Type': loaded.meta.mime_type || 'application/octet-stream',
          'Content-Disposition': `inline; filename="${safeFileName}"`,
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      });
    }

    const adminLeadMatch = pathname.match(/^\/api\/admin\/leads\/([a-zA-Z0-9-]+)$/);
    if (adminLeadMatch && request.method === 'POST') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      const leadId = adminLeadMatch[1];
      const body = await parseJsonBody<{
        lawpayPaid?: boolean;
        lawpayTransactionId?: string;
        contacted?: boolean;
        adminNotes?: string;
      }>(request);
      if (!body || typeof body !== 'object') {
        return jsonResponse({ error: 'Invalid payload.' }, 400);
      }

      const existing = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?').bind(leadId).first<LeadRecord>();
      if (!existing) {
        return jsonResponse({ error: 'Lead not found.' }, 404);
      }

      const nowIso = new Date().toISOString();
      const nextPaidAt =
        typeof body.lawpayPaid === 'boolean' ? (body.lawpayPaid ? existing.lawpay_paid_at || nowIso : null) : existing.lawpay_paid_at ?? null;
      const nextTxId =
        typeof body.lawpayTransactionId === 'string'
          ? body.lawpayTransactionId.trim().slice(0, 120) || null
          : body.lawpayPaid === false
            ? null
            : existing.lawpay_transaction_id ?? null;
      const nextContactedAt =
        typeof body.contacted === 'boolean'
          ? body.contacted
            ? existing.contacted_at || nowIso
            : null
          : existing.contacted_at ?? null;
      const nextNotes =
        typeof body.adminNotes === 'string' ? body.adminNotes.trim().slice(0, 1000) || null : existing.admin_notes ?? null;

      await env.DB.prepare(
        `UPDATE signup_leads
         SET lawpay_paid_at = ?,
             lawpay_transaction_id = ?,
             contacted_at = ?,
             admin_notes = ?,
             updated_at = datetime('now')
         WHERE id = ?`
      )
        .bind(nextPaidAt, nextTxId, nextContactedAt, nextNotes, leadId)
        .run();

      const updated = await env.DB.prepare(
        `SELECT id, quote_number, access_token, lawpay_url, locale, status, last_step, disqualification_reason,
                service_code, review_flag, served_days_bucket, prior_notice, lawsuit_state,
                debt_collector_action, first_name, last_name, email, phone,
                creditor, debt_amount, debt_type, additional_info, flat_fee, total_fee, savings_bonus_pct,
                source_page, accepted_name, accepted_at, lawpay_paid_at, lawpay_transaction_id,
                contacted_at, admin_notes, email_sent_at, sms_sent_at, firm_notified_at, followup_24h_sent_at,
                mycase_lead_id, mycase_sync_status, mycase_sync_error, created_at, updated_at
         FROM signup_leads
         WHERE id = ?`
      )
        .bind(leadId)
        .first();

      return jsonResponse({ ok: true, lead: updated });
    }

    if (adminLeadMatch && request.method === 'DELETE') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      const leadId = adminLeadMatch[1];
      await deleteLeadDocuments(env, leadId);
      await env.DB.prepare('DELETE FROM signup_leads WHERE id = ?').bind(leadId).run();
      return jsonResponse({ ok: true, deletedId: leadId });
    }

    // 6f. Admin Chat Transcripts & Drop-Off Funnel Analytics
    if (pathname === '/api/admin/chats' && request.method === 'GET') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      const limit = Number(url.searchParams.get('limit') || '80');
      const stageFilter = url.searchParams.get('stage') || '';
      const analytics = await getChatAnalytics(env, { limit, stageFilter });
      return jsonResponse(analytics);
    }

    const adminChatMatch = pathname.match(/^\/api\/admin\/chats\/([a-zA-Z0-9_-]{4,80})$/);
    if (adminChatMatch && request.method === 'GET') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      const transcript = await getChatSessionTranscript(env, adminChatMatch[1]);
      return jsonResponse(transcript);
    }

    // 6f-2. Admin Training Insights & AI Suggested Trainings
    if (pathname === '/api/admin/training-insights' && request.method === 'GET') {
      const authStatus = await checkAdminAuth(request, env);
      if (authStatus !== 'ok') return adminAuthErrorResponse(authStatus);
      await ensureLeadSchemaColumns(env);
      const report = await buildTrainingInsightsReport(env);
      return jsonResponse(report);
    }

    if (pathname === '/api/admin/training-insights/ai' && request.method === 'POST') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      const aiRes = await generateAiTrainingSuggestions(env);
      return jsonResponse(aiRes, aiRes.ok ? 200 : 200);
    }

    // 6g. Admin Knowledge Base endpoints (stats, progressive reindex, custom document upsert)
    if (pathname === '/api/admin/knowledge/stats' && request.method === 'GET') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      const stats = await getKnowledgeStats(env);
      return jsonResponse(stats);
    }

    if (pathname === '/api/admin/knowledge/reindex' && request.method === 'POST') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      const body = (await parseJsonBody<{ batchSize?: number }>(request)) ?? {};
      const batchSize = Math.min(80, Math.max(5, Number(body.batchSize || 40)));
      const progress = await syncBundledKnowledgeBatch(env, batchSize);
      return jsonResponse(progress);
    }

    if (pathname === '/api/admin/knowledge/upsert' && request.method === 'POST') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      const body = await parseJsonBody<{ chunks?: KnowledgeChunk[]; clearFirst?: boolean }>(request, 512 * 1024);
      if (!body || !Array.isArray(body.chunks) || body.chunks.length === 0) {
        return jsonResponse({ error: 'chunks array is required.' }, 400);
      }
      const res = await upsertKnowledgeChunks(env, body.chunks.slice(0, 80), { clearFirst: Boolean(body.clearFirst) });
      return jsonResponse({ ok: true, ...res });
    }

    // 6b. POST /api/sinch/webhook — Sinch Conversation API callbacks (MESSAGE_INBOUND opt-out/replies + MESSAGE_DELIVERY receipts)
    if (pathname === '/api/sinch/webhook' && request.method === 'POST') {
      const rawBody = await request.text();
      if (rawBody.length > 256 * 1024) {
        return jsonResponse({ error: 'Payload too large.' }, 413);
      }
      const result = await handleSinchWebhook(env, rawBody, request.headers);
      return jsonResponse(result, result.httpStatus);
    }

    // 6c. GET /api/admin/sms — Sinch configuration status, opt-out count, and recent SMS log
    if (pathname === '/api/admin/sms' && request.method === 'GET') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      const limit = Number(url.searchParams.get('limit') || '50');
      const data = await listRecentSmsLogs(env, Number.isFinite(limit) ? limit : 50);
      return jsonResponse({ ok: true, ...data });
    }

    // 6d. POST /api/admin/sms/send — Send an admin-initiated Sinch SMS (enforces TCPA opt-out list)
    if (pathname === '/api/admin/sms/send' && request.method === 'POST') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      const body = await parseJsonBody<{
        phone?: string;
        text?: string;
        leadId?: string;
        quoteNumber?: string;
      }>(request, 32 * 1024);
      const phone = String(body?.phone || '').trim();
      const text = String(body?.text || '').trim();
      if (!phone || !text) {
        return jsonResponse({ error: 'phone and text are required.' }, 400);
      }
      const res = await sendSinchSms(env, {
        toPhone: phone,
        text: text.slice(0, 480),
        leadId: body?.leadId,
        quoteNumber: body?.quoteNumber,
        kind: 'admin_manual',
        maxParts: 3,
      });
      const status = res.ok
        ? 200
        : res.state === 'unconfigured'
          ? 503
          : res.state === 'blocked_opt_out' || res.state === 'invalid_phone'
            ? 422
            : res.state === 'unknown_timeout'
              ? 504
              : 502;
      return jsonResponse(res, status);
    }

    // 7. POST /api/webhooks/lawpay — optional LawPay payment confirmation webhook
    if (pathname === '/api/webhooks/lawpay' && request.method === 'POST') {
      if (!env.LAWPAY_WEBHOOK_SECRET) {
        return jsonResponse(
          { error: 'LAWPAY_WEBHOOK_SECRET is not configured on this Worker yet.' },
          503
        );
      }
      const authHeader = request.headers.get('authorization') ?? '';
      const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
      const headerSecret = request.headers.get('x-lawpay-secret') ?? '';
      const querySecret = url.searchParams.get('secret') ?? '';
      const supplied = headerSecret || bearer || querySecret;
      if (!supplied || !(await timingSafeEqualStr(supplied, env.LAWPAY_WEBHOOK_SECRET))) {
        return jsonResponse({ error: 'Unauthorized webhook secret.' }, 401);
      }

      const payload = await parseJsonBody<Record<string, unknown>>(request, 128 * 1024);
      if (!payload) {
        return jsonResponse({ error: 'Invalid JSON payload.' }, 400);
      }

      const dataObj = (payload.data && typeof payload.data === 'object' ? payload.data : payload) as Record<
        string,
        unknown
      >;
      const eventType = String(payload.type || payload.event || dataObj.status || '').toLowerCase();
      const isFailure = /fail|declin|void|refund|cancel|error/.test(eventType);
      if (isFailure) {
        return jsonResponse({ ok: true, ignored: true, reason: 'non_payment_event' });
      }

      const referenceRaw = String(
        dataObj.reference ||
          dataObj.invoice_number ||
          dataObj.memo ||
          payload.reference ||
          ''
      );
      const quoteMatch = referenceRaw.match(/\b(\d{6,12})\b/);
      const txId = String(dataObj.id || dataObj.transaction_id || payload.id || '').trim().slice(0, 120) || null;
      const emailRaw = String(
        dataObj.email ||
          (dataObj.method && typeof dataObj.method === 'object'
            ? (dataObj.method as Record<string, unknown>).email
            : '') ||
          payload.email ||
          ''
      )
        .trim()
        .toLowerCase();

      let matchedLead: LeadRecord | null = null;
      if (quoteMatch) {
        matchedLead = await env.DB.prepare('SELECT * FROM signup_leads WHERE quote_number = ?')
          .bind(quoteMatch[1])
          .first<LeadRecord>();
      }
      if (!matchedLead && emailRaw) {
        matchedLead = await env.DB.prepare(
          `SELECT * FROM signup_leads
           WHERE lower(email) = ? AND lawpay_paid_at IS NULL
           ORDER BY created_at DESC LIMIT 1`
        )
          .bind(emailRaw)
          .first<LeadRecord>();
      }

      if (!matchedLead) {
        console.log(JSON.stringify({ event: 'lawpay_webhook_unmatched', referenceRaw, emailRaw, txId }));
        return jsonResponse({ ok: true, matched: false });
      }

      const nowIso = new Date().toISOString();
      await env.DB.prepare(
        `UPDATE signup_leads
         SET lawpay_paid_at = COALESCE(lawpay_paid_at, ?),
             lawpay_transaction_id = COALESCE(?, lawpay_transaction_id),
             updated_at = datetime('now')
         WHERE id = ?`
      )
        .bind(nowIso, txId, matchedLead.id)
        .run();

      console.log(
        JSON.stringify({
          event: 'lawpay_webhook_matched',
          quoteNumber: matchedLead.quote_number,
          txId,
        })
      );
      return jsonResponse({ ok: true, matched: true, quoteNumber: matchedLead.quote_number });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  },

  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      Promise.all([
        runFollowUpSweep(env),
        syncBundledKnowledgeBatch(env, 50).catch(() => {}),
      ])
    );
  },
};
