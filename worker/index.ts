import type { Env, ExecutionContext, LeadRecord, Locale, SignupIntake } from './types';
import {
  calculateQuote,
  generateAccessToken,
  generateQuoteNumber,
  loadPricingConfig,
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
import { runHybridSignupChat, type ChatTurn } from './ai';
import { renderQuoteSummaryHtml } from './summaryHtml';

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

async function isAdminAuthorized(request: Request, env: Env): Promise<boolean> {
  if (!env.ADMIN_TOKEN) return false;
  const auth = request.headers.get('authorization') ?? '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const urlToken = new URL(request.url).searchParams.get('admin_token') ?? '';
  const supplied = bearer || urlToken;
  if (!supplied) return false;
  return timingSafeEqualStr(supplied, env.ADMIN_TOKEN);
}

function normalizeLocale(raw: unknown): Locale {
  return raw === 'es' ? 'es' : 'en';
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (
      !pathname.startsWith('/api/signup/') &&
      !pathname.startsWith('/api/mycase/') &&
      !pathname.startsWith('/api/admin/')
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

    // 2. POST /api/signup/chat — Cloudflare Workers AI hybrid conversational assistant
    if (pathname === '/api/signup/chat' && request.method === 'POST') {
      const body = await parseJsonBody<{
        message?: string;
        history?: ChatTurn[];
        intake?: SignupIntake;
        locale?: Locale;
      }>(request);

      if (!body || typeof body.message !== 'string' || !body.message.trim()) {
        return jsonResponse({ error: 'Message is required.' }, 400);
      }

      const config = await loadPricingConfig(env);
      const locale = normalizeLocale(body.locale);
      const result = await runHybridSignupChat(env, {
        message: body.message.trim(),
        history: Array.isArray(body.history) ? body.history : [],
        intake: body.intake && typeof body.intake === 'object' ? body.intake : {},
        locale,
        creditors: config.creditors,
      });

      console.log(
        JSON.stringify({
          event: 'signup_chat',
          locale,
          modelUsed: result.modelUsed,
          nextStep: result.nextStep,
          extractedKeys: Object.keys(result.extracted),
        })
      );

      return jsonResponse(result);
    }

    // 3. POST /api/signup/quote — deterministic validation, pricing, D1 save & MyCase sync
    if (pathname === '/api/signup/quote' && request.method === 'POST') {
      const body = await parseJsonBody<{
        intake?: SignupIntake;
        locale?: Locale;
        sourcePage?: string;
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
      const id = crypto.randomUUID();
      const quoteNumber = generateQuoteNumber();
      const accessToken = generateAccessToken();
      const quote = calculateQuote(intake, config, env.LAWPAY_OPERATING_URL, quoteNumber);
      const sourcePage = typeof body.sourcePage === 'string' ? body.sourcePage.slice(0, 300) : null;

      await env.DB.prepare(
        `INSERT INTO signup_leads (
          id, quote_number, access_token, locale, status, disqualification_reason,
          debt_collector_action, first_name, last_name, phone, email, user_goal,
          lawsuit_state, creditor, creditor_type, debt_amount, debt_type, additional_info,
          flat_fee, business_surcharge, installment_fee, court_fee, total_fee,
          savings_bonus_pct, quote_expires_at, lawpay_url, mycase_sync_status, source_page
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
      )
        .bind(
          id,
          quoteNumber,
          accessToken,
          locale,
          quote.status,
          quote.disqualificationReason,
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

      const savedLead = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?')
        .bind(id)
        .first<LeadRecord>();

      if (savedLead) {
        ctx.waitUntil(syncLeadToMyCase(env, savedLead));
      }

      console.log(
        JSON.stringify({
          event: 'signup_quote_created',
          quoteNumber,
          status: quote.status,
          qualified: quote.qualified,
          totalFee: quote.totalFee,
          locale,
        })
      );

      return jsonResponse({
        quoteNumber,
        accessToken,
        summaryUrl: `/api/signup/summary/${quoteNumber}?token=${accessToken}`,
        ...quote,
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
             updated_at = datetime('now')
         WHERE id = ?`
      )
        .bind(acceptedName.slice(0, 120), acceptedAt, acceptedIp, acceptedUserAgent, lead.id)
        .run();

      const updatedLead = await env.DB.prepare('SELECT * FROM signup_leads WHERE id = ?')
        .bind(lead.id)
        .first<LeadRecord>();

      if (updatedLead) {
        ctx.waitUntil(syncLeadToMyCase(env, updatedLead));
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

    if (pathname === '/api/admin/leads' && request.method === 'GET') {
      if (!(await isAdminAuthorized(request, env))) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      const rows = await env.DB.prepare(
        `SELECT quote_number, locale, status, disqualification_reason, first_name, last_name, email, phone,
                creditor, debt_amount, debt_type, total_fee, savings_bonus_pct, accepted_name, accepted_at,
                mycase_lead_id, mycase_sync_status, mycase_sync_error, created_at
         FROM signup_leads
         ORDER BY created_at DESC
         LIMIT 50`
      ).all();
      return jsonResponse({ leads: rows.results });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  },
};
