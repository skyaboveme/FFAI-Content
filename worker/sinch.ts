// Sinch Conversation API (SMS channel) integration for Cloudflare Workers.
// Zero-dependency Web-standard implementation (fetch + Web Crypto API).
//
// Canonical references verified:
// - OAuth2 client_credentials tokenUrl: https://auth.sinch.com/oauth2/token
//   (conversation.yaml -> components.securitySchemes.oAuth2)
// - Send message: POST https://{region}.conversation.api.sinch.com/v1/projects/{project_id}/messages:send
//   (conversation.yaml -> Messages_SendMessage / SendMessageRequest / SendMessageResponse)
// - SMS channel properties: SMS_SENDER, SMS_MAX_NUMBER_OF_MESSAGE_PARTS
//   (developers.sinch.com/docs/conversation/channel-support/sms/properties.md)
// - Webhook HMAC-SHA256 verification: rawBody + '.' + nonce + '.' + timestamp (base64)
//   (developers.sinch.com/docs/conversation/callbacks.md)

import type { Env } from './types';

export type SinchRegion = 'us' | 'eu' | 'br';

export interface SinchSendSmsParams {
  toPhone: string;
  text: string;
  leadId?: string;
  quoteNumber?: string;
  kind?: string;
  maxParts?: number;
}

export interface SinchSendSmsResult {
  ok: boolean;
  state: 'accepted' | 'blocked_opt_out' | 'unconfigured' | 'invalid_phone' | 'rejected' | 'unknown_timeout';
  sinchMessageId?: string;
  acceptedTime?: string;
  httpStatus?: number;
  error?: string;
}

export interface SinchWebhookResult {
  httpStatus: number;
  ok: boolean;
  eventType?: 'message_inbound' | 'message_delivery' | 'ignored';
  optOutAction?: 'opted_out' | 'opted_in' | 'none';
  phoneE164?: string;
  sinchMessageId?: string;
  error?: string;
}

type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

interface CachedToken {
  cacheKey: string;
  accessToken: string;
  expiresAtMs: number;
}

const SINCH_OAUTH_TOKEN_URL = 'https://auth.sinch.com/oauth2/token';
const VALID_REGIONS = new Set<SinchRegion>(['us', 'eu', 'br']);
const OPT_OUT_KEYWORDS = new Set(['STOP', 'STOPALL', 'UNSUBSCRIBE', 'CANCEL', 'END', 'QUIT', 'ALTO', 'BASTA']);
const OPT_IN_KEYWORDS = new Set(['START', 'UNSTOP', 'YES', 'INICIAR']);

let tokenCache: CachedToken | null = null;
let sinchTablesReady = false;

export function resetSinchRuntimeCachesForTest(): void {
  tokenCache = null;
  sinchTablesReady = false;
}

export function getSinchRegion(env: Env): SinchRegion {
  const raw = (env.SINCH_REGION || 'us').trim().toLowerCase() as SinchRegion;
  return VALID_REGIONS.has(raw) ? raw : 'us';
}

export function isSinchSmsConfigured(env: Env): boolean {
  return Boolean(
    env.SINCH_PROJECT_ID?.trim() &&
      env.SINCH_KEY_ID?.trim() &&
      env.SINCH_KEY_SECRET?.trim() &&
      env.SINCH_APP_ID?.trim() &&
      env.SINCH_SMS_SENDER_ID?.trim()
  );
}

export function getSinchConfigStatus(env: Env) {
  return {
    configured: isSinchSmsConfigured(env),
    region: getSinchRegion(env),
    hasProjectId: Boolean(env.SINCH_PROJECT_ID?.trim()),
    hasKeyId: Boolean(env.SINCH_KEY_ID?.trim()),
    hasKeySecret: Boolean(env.SINCH_KEY_SECRET?.trim()),
    hasAppId: Boolean(env.SINCH_APP_ID?.trim()),
    hasSenderId: Boolean(env.SINCH_SMS_SENDER_ID?.trim()),
    hasWebhookSecret: Boolean(env.SINCH_WEBHOOK_SECRET?.trim()),
    webhookPath: '/api/sinch/webhook',
  };
}

export function normalizePhoneToE164(phoneRaw: string): string | null {
  const trimmed = String(phoneRaw || '').trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (trimmed.startsWith('+') && digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  return null;
}

/**
 * Normalize smart punctuation to GSM 7-bit safe characters so English SMS does not
 * accidentally fall into UCS-2 encoding (which halves per-part capacity from 160 to 70 chars).
 */
export function sanitizeSmsTextForGsm(text: string): string {
  return String(text || '')
    .replace(/[\u2018\u2019\u2032]/g, "'")
    .replace(/[\u201C\u201D\u2033]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .trim();
}

export async function ensureSinchTables(env: Env): Promise<void> {
  if (sinchTablesReady || !env.DB) return;
  try {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS sms_opt_outs (
        phone_e164 TEXT PRIMARY KEY,
        opted_out INTEGER NOT NULL DEFAULT 1,
        keyword TEXT,
        source TEXT NOT NULL DEFAULT 'sinch_webhook',
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ).run();
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS sms_messages (
        id TEXT PRIMARY KEY,
        sinch_message_id TEXT,
        direction TEXT NOT NULL,
        phone_e164 TEXT NOT NULL,
        lead_id TEXT,
        quote_number TEXT,
        kind TEXT,
        body_preview TEXT,
        status TEXT NOT NULL DEFAULT 'accepted',
        error_detail TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ).run();
    await env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_sms_messages_sinch_id ON sms_messages(sinch_message_id)`).run();
    await env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_sms_messages_phone ON sms_messages(phone_e164, created_at DESC)`).run();
    sinchTablesReady = true;
  } catch (err) {
    console.error(JSON.stringify({ event: 'sinch_tables_init_error', error: String(err) }));
  }
}

export async function isPhoneOptedOut(env: Env, phoneE164: string): Promise<boolean> {
  if (!env.DB) return false;
  await ensureSinchTables(env);
  try {
    const row = await env.DB.prepare(`SELECT opted_out FROM sms_opt_outs WHERE phone_e164 = ?`)
      .bind(phoneE164)
      .first<{ opted_out: number }>();
    return Boolean(row && Number(row.opted_out) === 1);
  } catch (err) {
    console.error(JSON.stringify({ event: 'sinch_opt_out_lookup_error', error: String(err) }));
    return false;
  }
}

export async function setPhoneOptOutState(
  env: Env,
  phoneE164: string,
  optedOut: boolean,
  keyword: string,
  source = 'sinch_webhook'
): Promise<void> {
  if (!env.DB) return;
  await ensureSinchTables(env);
  await env.DB.prepare(
    `INSERT INTO sms_opt_outs (phone_e164, opted_out, keyword, source, updated_at)
     VALUES (?, ?, ?, ?, datetime('now'))
     ON CONFLICT(phone_e164) DO UPDATE SET
       opted_out = excluded.opted_out,
       keyword = excluded.keyword,
       source = excluded.source,
       updated_at = datetime('now')`
  )
    .bind(phoneE164, optedOut ? 1 : 0, keyword.slice(0, 32), source.slice(0, 64))
    .run();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Obtain an OAuth2 bearer access_token from Sinch's auth server using client_credentials.
 * Never mints local JWTs. Uses bounded exponential backoff with jitter on 429/5xx only.
 */
export async function getSinchAccessToken(env: Env, fetchFn: FetchLike = fetch): Promise<string> {
  const keyId = (env.SINCH_KEY_ID || '').trim();
  const keySecret = (env.SINCH_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) {
    throw new Error('SINCH_KEY_ID and SINCH_KEY_SECRET are required for Sinch OAuth2.');
  }

  const cacheKey = `${(env.SINCH_PROJECT_ID || '').trim()}:${keyId}`;
  const now = Date.now();
  if (tokenCache && tokenCache.cacheKey === cacheKey && tokenCache.expiresAtMs > now) {
    return tokenCache.accessToken;
  }

  const basicAuth = btoa(`${keyId}:${keySecret}`);
  const maxAttempts = 3;
  let lastError = 'Unknown Sinch OAuth2 error';

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetchFn(SINCH_OAUTH_TOKEN_URL, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicAuth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
        signal: controller.signal,
      });

      if (res.ok) {
        const data = (await res.json()) as { access_token?: string; expires_in?: number };
        const token = (data.access_token || '').trim();
        if (!token) {
          throw new Error('Sinch OAuth2 response missing access_token');
        }
        const expiresInSec = typeof data.expires_in === 'number' && data.expires_in > 180 ? data.expires_in : 3600;
        tokenCache = {
          cacheKey,
          accessToken: token,
          expiresAtMs: Date.now() + (expiresInSec - 120) * 1000,
        };
        return token;
      }

      const bodySnippet = (await res.text().catch(() => '')).slice(0, 200);
      lastError = `Sinch OAuth2 HTTP ${res.status}: ${bodySnippet}`;

      // 4xx (except 429) are terminal credential/config errors — do not retry
      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        throw new Error(lastError);
      }

      if (attempt < maxAttempts) {
        const retryAfterSec = Number(res.headers.get('Retry-After') || '0');
        const backoffMs =
          Number.isFinite(retryAfterSec) && retryAfterSec > 0
            ? Math.min(4000, retryAfterSec * 1000)
            : Math.min(2500, 250 * 2 ** (attempt - 1) + Math.floor(Math.random() * 120));
        await sleep(backoffMs);
      }
    } catch (err) {
      lastError = String(err);
      if (attempt >= maxAttempts || /HTTP 4(?!29)\d\d/.test(lastError)) {
        throw new Error(lastError);
      }
      await sleep(Math.min(2000, 250 * 2 ** (attempt - 1) + Math.floor(Math.random() * 120)));
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error(lastError);
}

async function logSmsMessage(
  env: Env,
  entry: {
    sinchMessageId?: string | null;
    direction: 'outbound' | 'inbound';
    phoneE164: string;
    leadId?: string | null;
    quoteNumber?: string | null;
    kind?: string | null;
    bodyPreview?: string | null;
    status: string;
    errorDetail?: string | null;
  }
): Promise<void> {
  if (!env.DB) return;
  await ensureSinchTables(env);
  try {
    const id = crypto.randomUUID();
    await env.DB.prepare(
      `INSERT INTO sms_messages (
        id, sinch_message_id, direction, phone_e164, lead_id, quote_number, kind,
        body_preview, status, error_detail, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )
      .bind(
        id,
        entry.sinchMessageId || null,
        entry.direction,
        entry.phoneE164,
        entry.leadId || null,
        entry.quoteNumber || null,
        entry.kind || null,
        entry.bodyPreview ? entry.bodyPreview.slice(0, 280) : null,
        entry.status,
        entry.errorDetail ? entry.errorDetail.slice(0, 300) : null
      )
      .run();
  } catch (err) {
    console.error(JSON.stringify({ event: 'sinch_sms_log_error', error: String(err) }));
  }
}

/**
 * Send an outbound SMS via Sinch Conversation API (`POST /v1/projects/{project_id}/messages:send`).
 * Note: HTTP 200 confirms API acceptance (`message_id`), NOT carrier handset delivery;
 * delivery status updates arrive asynchronously via the `MESSAGE_DELIVERY` webhook.
 * Billable send calls are NOT retried on timeout to prevent duplicate texts.
 */
export async function sendSinchSms(
  env: Env,
  params: SinchSendSmsParams,
  fetchFn: FetchLike = fetch
): Promise<SinchSendSmsResult> {
  if (!isSinchSmsConfigured(env)) {
    return { ok: false, state: 'unconfigured', error: 'Sinch Conversation API credentials not configured.' };
  }

  const phoneE164 = normalizePhoneToE164(params.toPhone);
  if (!phoneE164) {
    return { ok: false, state: 'invalid_phone', error: 'Invalid E.164/US phone number.' };
  }

  if (await isPhoneOptedOut(env, phoneE164)) {
    console.log(JSON.stringify({ event: 'sinch_sms_blocked_opt_out', kind: params.kind || 'sms' }));
    return { ok: false, state: 'blocked_opt_out', error: 'Recipient has opted out of SMS.' };
  }

  let accessToken: string;
  try {
    accessToken = await getSinchAccessToken(env, fetchFn);
  } catch (err) {
    const errMsg = String(err).slice(0, 250);
    console.error(JSON.stringify({ event: 'sinch_oauth_error', error: errMsg }));
    await logSmsMessage(env, {
      direction: 'outbound',
      phoneE164,
      leadId: params.leadId,
      quoteNumber: params.quoteNumber,
      kind: params.kind,
      bodyPreview: params.text,
      status: 'auth_failed',
      errorDetail: errMsg,
    });
    return { ok: false, state: 'rejected', error: errMsg };
  }

  const region = getSinchRegion(env);
  const projectId = env.SINCH_PROJECT_ID!.trim();
  const appId = env.SINCH_APP_ID!.trim();
  const senderId = env.SINCH_SMS_SENDER_ID!.trim();
  const cleanText = sanitizeSmsTextForGsm(params.text);
  const maxParts = Math.max(1, Math.min(6, Math.round(params.maxParts ?? 3)));

  const channelProperties: Record<string, string> = {
    SMS_SENDER: senderId,
    SMS_MAX_NUMBER_OF_MESSAGE_PARTS: String(maxParts),
  };

  const payload: Record<string, unknown> = {
    app_id: appId,
    recipient: {
      identified_by: {
        channel_identities: [
          {
            channel: 'SMS',
            identity: phoneE164,
          },
        ],
      },
    },
    message: {
      text_message: {
        text: cleanText,
      },
    },
    channel_priority_order: ['SMS'],
    channel_properties: channelProperties,
  };

  if (params.quoteNumber || params.kind) {
    payload.message_metadata = JSON.stringify({
      quoteNumber: params.quoteNumber || null,
      kind: params.kind || 'sms',
    }).slice(0, 1024);
  }

  const endpoint = `https://${region}.conversation.api.sinch.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = (await res.text().catch(() => '')).slice(0, 300);
      console.error(JSON.stringify({ event: 'sinch_sms_error', status: res.status, error: errBody }));
      if (res.status === 401) {
        tokenCache = null; // Force fresh OAuth2 token on next call
      }
      await logSmsMessage(env, {
        direction: 'outbound',
        phoneE164,
        leadId: params.leadId,
        quoteNumber: params.quoteNumber,
        kind: params.kind,
        bodyPreview: cleanText,
        status: `http_${res.status}`,
        errorDetail: errBody,
      });
      return {
        ok: false,
        state: 'rejected',
        httpStatus: res.status,
        error: errBody || `HTTP ${res.status}`,
      };
    }

    const data = (await res.json().catch(() => ({}))) as { message_id?: string; accepted_time?: string };
    await logSmsMessage(env, {
      sinchMessageId: data.message_id || null,
      direction: 'outbound',
      phoneE164,
      leadId: params.leadId,
      quoteNumber: params.quoteNumber,
      kind: params.kind,
      bodyPreview: cleanText,
      status: 'accepted',
    });

    return {
      ok: true,
      state: 'accepted',
      sinchMessageId: data.message_id,
      acceptedTime: data.accepted_time,
      httpStatus: res.status,
    };
  } catch (err) {
    // Timeout / network interruption on a billable send: state is UNKNOWN (never blindly retry!)
    const isAbort = err instanceof Error && err.name === 'AbortError';
    const errMsg = String(err).slice(0, 250);
    console.error(JSON.stringify({ event: 'sinch_sms_timeout_or_network', isAbort, error: errMsg }));
    await logSmsMessage(env, {
      direction: 'outbound',
      phoneE164,
      leadId: params.leadId,
      quoteNumber: params.quoteNumber,
      kind: params.kind,
      bodyPreview: cleanText,
      status: isAbort ? 'unknown_timeout' : 'network_error',
      errorDetail: errMsg,
    });
    return { ok: false, state: 'unknown_timeout', error: errMsg };
  } finally {
    clearTimeout(timer);
  }
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Compute and verify Sinch Conversation API HMAC-SHA256 callback signature over the raw request body.
 * Canonical spec: signedData = rawBody + '.' + nonce + '.' + timestamp, HMAC-SHA256 base64.
 */
export async function computeSinchWebhookSignature(
  rawBody: string,
  nonce: string,
  timestamp: string,
  secret: string
): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signedData = `${rawBody}.${nonce}.${timestamp}`;
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(signedData));
  return uint8ToBase64(new Uint8Array(sigBuf));
}

export async function verifySinchWebhookSignature(
  rawBody: string,
  headers: Headers,
  secret: string,
  options?: { maxAgeSeconds?: number }
): Promise<{ valid: boolean; reason?: string }> {
  const providedSig = (headers.get('x-sinch-webhook-signature') || '').trim();
  const nonce = (headers.get('x-sinch-webhook-signature-nonce') || '').trim();
  const timestamp = (headers.get('x-sinch-webhook-signature-timestamp') || '').trim();
  const algorithm = (headers.get('x-sinch-webhook-signature-algorithm') || '').trim();

  if (!providedSig || !nonce || !timestamp) {
    return { valid: false, reason: 'Missing required x-sinch-webhook-signature headers' };
  }
  if (algorithm && algorithm.toLowerCase() !== 'hmacsha256') {
    return { valid: false, reason: `Unsupported signature algorithm: ${algorithm}` };
  }

  if (options?.maxAgeSeconds && options.maxAgeSeconds > 0) {
    const tsNum = Number(timestamp);
    if (!Number.isFinite(tsNum)) {
      return { valid: false, reason: 'Invalid webhook timestamp header' };
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSec - tsNum) > options.maxAgeSeconds) {
      return { valid: false, reason: 'Webhook timestamp outside allowed replay window' };
    }
  }

  const expectedSig = await computeSinchWebhookSignature(rawBody, nonce, timestamp, secret);
  if (!constantTimeEqual(expectedSig, providedSig)) {
    return { valid: false, reason: 'HMAC signature mismatch' };
  }
  return { valid: true };
}

interface SinchCallbackPayload {
  app_id?: string;
  project_id?: string;
  message?: {
    id?: string;
    direction?: string;
    contact_message?: {
      text_message?: { text?: string };
    };
    channel_identity?: {
      channel?: string;
      identity?: string;
    };
    conversation_id?: string;
    sender_id?: string;
  };
  message_delivery_report?: {
    message_id?: string;
    status?: string;
    channel_identity?: {
      channel?: string;
      identity?: string;
    };
    reason?: {
      code?: string;
      description?: string;
      sub_code?: string;
    };
    metadata?: string;
  };
}

/**
 * Handle Sinch Conversation API callbacks (`MESSAGE_INBOUND` and `MESSAGE_DELIVERY`).
 * Inbound message text is strictly treated as untrusted user data (never interpolated into AI prompts).
 */
export async function handleSinchWebhook(
  env: Env,
  rawBody: string,
  headers: Headers,
  options?: { maxAgeSeconds?: number }
): Promise<SinchWebhookResult> {
  const webhookSecret = (env.SINCH_WEBHOOK_SECRET || '').trim();
  if (webhookSecret) {
    const check = await verifySinchWebhookSignature(rawBody, headers, webhookSecret, {
      maxAgeSeconds: options?.maxAgeSeconds ?? 300,
    });
    if (!check.valid) {
      console.error(JSON.stringify({ event: 'sinch_webhook_invalid_sig', reason: check.reason }));
      return { httpStatus: 401, ok: false, error: check.reason };
    }
  }

  let payload: SinchCallbackPayload;
  try {
    payload = JSON.parse(rawBody) as SinchCallbackPayload;
  } catch {
    return { httpStatus: 400, ok: false, error: 'Invalid JSON payload' };
  }

  await ensureSinchTables(env);

  // 1. MESSAGE_INBOUND (client SMS replies, including STOP / START opt-out keywords)
  if (payload.message && payload.message.direction === 'TO_APP') {
    const rawIdentity = payload.message.channel_identity?.identity || '';
    const phoneE164 = normalizePhoneToE164(rawIdentity) || rawIdentity.trim();
    const rawText = String(payload.message.contact_message?.text_message?.text || '').trim();
    const firstWord = rawText.toUpperCase().replace(/[^A-Z]/g, ' ').trim().split(/\s+/)[0] || '';

    let optOutAction: 'opted_out' | 'opted_in' | 'none' = 'none';
    if (phoneE164 && OPT_OUT_KEYWORDS.has(firstWord)) {
      await setPhoneOptOutState(env, phoneE164, true, firstWord, 'sinch_webhook');
      optOutAction = 'opted_out';
    } else if (phoneE164 && OPT_IN_KEYWORDS.has(firstWord)) {
      await setPhoneOptOutState(env, phoneE164, false, firstWord, 'sinch_webhook');
      optOutAction = 'opted_in';
    }

    // Attempt best-effort link to most recent lead with this 10-digit phone
    let matchedLeadId: string | null = null;
    let matchedQuoteNumber: string | null = null;
    if (env.DB && phoneE164) {
      const last10 = phoneE164.replace(/\D/g, '').slice(-10);
      if (last10.length === 10) {
        try {
          const leadRow = await env.DB.prepare(
            `SELECT id, quote_number FROM signup_leads WHERE phone = ? ORDER BY created_at DESC LIMIT 1`
          )
            .bind(last10)
            .first<{ id: string; quote_number: string }>();
          if (leadRow) {
            matchedLeadId = leadRow.id;
            matchedQuoteNumber = leadRow.quote_number;
          }
        } catch {}
      }
    }

    await logSmsMessage(env, {
      sinchMessageId: payload.message.id || null,
      direction: 'inbound',
      phoneE164: phoneE164 || 'unknown',
      leadId: matchedLeadId,
      quoteNumber: matchedQuoteNumber,
      kind: optOutAction === 'none' ? 'inbound_reply' : optOutAction,
      bodyPreview: rawText.slice(0, 280),
      status: 'received',
    });

    return {
      httpStatus: 200,
      ok: true,
      eventType: 'message_inbound',
      optOutAction,
      phoneE164,
      sinchMessageId: payload.message.id,
    };
  }

  // 2. MESSAGE_DELIVERY (async carrier delivery receipt updating outbound message status)
  if (payload.message_delivery_report?.message_id) {
    const dr = payload.message_delivery_report;
    const status = String(dr.status || 'UNKNOWN').slice(0, 64);
    const reasonText = dr.reason
      ? [dr.reason.code, dr.reason.sub_code, dr.reason.description].filter(Boolean).join(': ').slice(0, 300)
      : null;

    if (env.DB) {
      try {
        await env.DB.prepare(
          `UPDATE sms_messages
           SET status = ?, error_detail = COALESCE(?, error_detail), updated_at = datetime('now')
           WHERE sinch_message_id = ?`
        )
          .bind(status, reasonText, dr.message_id)
          .run();
      } catch (err) {
        console.error(JSON.stringify({ event: 'sinch_dr_update_error', error: String(err) }));
      }
    }

    return {
      httpStatus: 200,
      ok: true,
      eventType: 'message_delivery',
      sinchMessageId: dr.message_id,
    };
  }

  return { httpStatus: 200, ok: true, eventType: 'ignored' };
}

export async function listRecentSmsLogs(env: Env, limit = 50): Promise<{
  status: ReturnType<typeof getSinchConfigStatus>;
  optOutCount: number;
  messages: Array<Record<string, unknown>>;
}> {
  const status = getSinchConfigStatus(env);
  if (!env.DB) {
    return { status, optOutCount: 0, messages: [] };
  }
  await ensureSinchTables(env);
  const safeLimit = Math.max(1, Math.min(200, Math.round(limit)));
  const [optOutRow, msgsRes] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS cnt FROM sms_opt_outs WHERE opted_out = 1`).first<{ cnt: number }>(),
    env.DB.prepare(
      `SELECT id, sinch_message_id, direction, phone_e164, lead_id, quote_number, kind, body_preview, status, error_detail, created_at, updated_at
       FROM sms_messages
       ORDER BY created_at DESC
       LIMIT ?`
    )
      .bind(safeLimit)
      .all<Record<string, unknown>>(),
  ]);

  return {
    status,
    optOutCount: Number(optOutRow?.cnt || 0),
    messages: msgsRes.results ?? [],
  };
}
