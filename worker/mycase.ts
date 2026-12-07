import type { Env, LeadRecord } from './types';

interface MyCaseTokenRow {
  access_token: string;
  refresh_token: string;
  token_type: string;
  scope: string | null;
  firm_uuid: string | null;
  expires_at: string;
  updated_at: string;
}

interface TokenApiResponse {
  access_token: string;
  refresh_token?: string;
  token_type?: string;
  expires_in?: number;
  scope?: string;
  firm_uuid?: string;
}

export function isMyCaseConfigured(env: Env): boolean {
  return Boolean(env.MYCASE_CLIENT_ID && env.MYCASE_CLIENT_SECRET);
}

export function getMyCaseRedirectUri(env: Env, requestUrl: URL): string {
  if (env.MYCASE_REDIRECT_URI) return env.MYCASE_REDIRECT_URI;
  return `${requestUrl.origin}/api/mycase/callback`;
}

export async function createOAuthState(env: Env): Promise<string> {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const state = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  await env.DB.prepare('INSERT INTO oauth_states (state, expires_at) VALUES (?, ?)').bind(state, expiresAt).run();
  return state;
}

export async function consumeOAuthState(env: Env, state: string): Promise<boolean> {
  const row = await env.DB.prepare('SELECT state, expires_at FROM oauth_states WHERE state = ?')
    .bind(state)
    .first<{ state: string; expires_at: string }>();
  await env.DB.prepare('DELETE FROM oauth_states WHERE state = ? OR expires_at < ?')
    .bind(state, new Date().toISOString())
    .run();
  if (!row) return false;
  return new Date(row.expires_at).getTime() > Date.now();
}

export function buildMyCaseAuthorizeUrl(env: Env, requestUrl: URL, state: string): string {
  const url = new URL(env.MYCASE_AUTH_URL);
  url.searchParams.set('client_id', env.MYCASE_CLIENT_ID ?? '');
  url.searchParams.set('redirect_uri', getMyCaseRedirectUri(env, requestUrl));
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('state', state);
  return url.toString();
}

async function saveTokens(env: Env, data: TokenApiResponse, fallbackRefresh?: string): Promise<MyCaseTokenRow> {
  const expiresInSec = typeof data.expires_in === 'number' && data.expires_in > 0 ? data.expires_in : 86400;
  const expiresAt = new Date(Date.now() + expiresInSec * 1000).toISOString();
  const refreshToken = data.refresh_token ?? fallbackRefresh ?? '';
  const tokenType = data.token_type ?? 'Bearer';
  const scope = data.scope ?? null;
  const firmUuid = data.firm_uuid ?? null;

  await env.DB.prepare(
    `INSERT INTO mycase_tokens (id, access_token, refresh_token, token_type, scope, firm_uuid, expires_at, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET
       access_token = excluded.access_token,
       refresh_token = excluded.refresh_token,
       token_type = excluded.token_type,
       scope = excluded.scope,
       firm_uuid = COALESCE(excluded.firm_uuid, mycase_tokens.firm_uuid),
       expires_at = excluded.expires_at,
       updated_at = datetime('now')`
  )
    .bind(data.access_token, refreshToken, tokenType, scope, firmUuid, expiresAt)
    .run();

  return {
    access_token: data.access_token,
    refresh_token: refreshToken,
    token_type: tokenType,
    scope,
    firm_uuid: firmUuid,
    expires_at: expiresAt,
    updated_at: new Date().toISOString(),
  };
}

export async function exchangeMyCaseCode(env: Env, requestUrl: URL, code: string): Promise<MyCaseTokenRow> {
  const res = await fetch(env.MYCASE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      client_id: env.MYCASE_CLIENT_ID,
      client_secret: env.MYCASE_CLIENT_SECRET,
      redirect_uri: getMyCaseRedirectUri(env, requestUrl),
      code,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`MyCase token exchange failed (${res.status}): ${errBody.slice(0, 300)}`);
  }

  const json = (await res.json()) as TokenApiResponse;
  if (!json.access_token) {
    throw new Error('MyCase token exchange returned no access_token');
  }
  return saveTokens(env, json);
}

export async function getMyCaseConnectionStatus(env: Env): Promise<{
  credentialsConfigured: boolean;
  connected: boolean;
  firmUuid: string | null;
  expiresAt: string | null;
  needsReauth: boolean;
}> {
  const credentialsConfigured = isMyCaseConfigured(env);
  const row = await env.DB.prepare(
    'SELECT firm_uuid, expires_at, refresh_token FROM mycase_tokens WHERE id = 1'
  ).first<{ firm_uuid: string | null; expires_at: string; refresh_token: string }>();

  if (!row) {
    return {
      credentialsConfigured,
      connected: false,
      firmUuid: null,
      expiresAt: null,
      needsReauth: credentialsConfigured,
    };
  }

  return {
    credentialsConfigured,
    connected: Boolean(row.refresh_token),
    firmUuid: row.firm_uuid,
    expiresAt: row.expires_at,
    needsReauth: false,
  };
}

async function getValidAccessToken(env: Env): Promise<string | null> {
  if (!isMyCaseConfigured(env)) return null;

  const row = await env.DB.prepare(
    'SELECT access_token, refresh_token, token_type, scope, firm_uuid, expires_at, updated_at FROM mycase_tokens WHERE id = 1'
  ).first<MyCaseTokenRow>();

  if (!row) return null;

  // Refresh if token expires within 5 minutes
  const expiresMs = new Date(row.expires_at).getTime();
  if (Number.isFinite(expiresMs) && expiresMs - Date.now() > 5 * 60 * 1000) {
    return row.access_token;
  }

  if (!row.refresh_token) return null;

  const res = await fetch(env.MYCASE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      grant_type: 'refresh_token',
      client_id: env.MYCASE_CLIENT_ID,
      client_secret: env.MYCASE_CLIENT_SECRET,
      refresh_token: row.refresh_token,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`MyCase token refresh failed (${res.status}): ${errBody.slice(0, 300)}`);
  }

  const json = (await res.json()) as TokenApiResponse;
  const saved = await saveTokens(env, json, row.refresh_token);
  return saved.access_token;
}

function buildLeadDetailsSummary(lead: LeadRecord): string {
  const lines = [
    `Fullman Firm AI Self-Signup Bot (${lead.locale.toUpperCase()})`,
    `Quote #: ${lead.quote_number}`,
    `Status: ${lead.status}${lead.disqualification_reason ? ` (${lead.disqualification_reason})` : ''}`,
    `Action: ${lead.debt_collector_action}`,
    `Goal: ${lead.user_goal}`,
    `State: ${lead.lawsuit_state}`,
    `Creditor/Plaintiff: ${lead.creditor} (${lead.creditor_type})`,
    `Claimed Debt: $${Number(lead.debt_amount).toLocaleString('en-US')}`,
    `Debt Type: ${lead.debt_type}`,
  ];
  if (lead.total_fee > 0) {
    lines.push(
      `Quoted Flat Fee: $${lead.flat_fee} (+ $${lead.court_fee} court fees) | Total: $${lead.total_fee} | Savings Bonus: ${lead.savings_bonus_pct}%`
    );
  }
  if (lead.accepted_name && lead.accepted_at) {
    lines.push(`Terms Accepted By: ${lead.accepted_name} at ${lead.accepted_at}`);
  }
  if (lead.lawpay_url) {
    lines.push(`LawPay Checkout URL: ${lead.lawpay_url}`);
  }
  if (lead.source_page) {
    lines.push(`Source Page: ${lead.source_page}`);
  }
  lines.push('', 'Client Story:', lead.additional_info);
  return lines.join('\n');
}

export async function syncLeadToMyCase(env: Env, lead: LeadRecord): Promise<void> {
  // Optional webhook notification (works even before MyCase OAuth is connected)
  if (env.NOTIFY_WEBHOOK_URL && lead.status !== 'partial') {
    try {
      await fetch(env.NOTIFY_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: lead.accepted_at ? 'signup_accepted' : 'signup_quoted',
          quoteNumber: lead.quote_number,
          status: lead.status,
          locale: lead.locale,
          client: {
            firstName: lead.first_name,
            lastName: lead.last_name,
            email: lead.email,
            phone: lead.phone,
          },
          case: {
            action: lead.debt_collector_action,
            goal: lead.user_goal,
            state: lead.lawsuit_state,
            creditor: lead.creditor,
            creditorType: lead.creditor_type,
            debtAmount: lead.debt_amount,
            debtType: lead.debt_type,
            story: lead.additional_info,
          },
          quote: {
            flatFee: lead.flat_fee,
            courtFee: lead.court_fee,
            totalFee: lead.total_fee,
            savingsBonusPct: lead.savings_bonus_pct,
            expiresAt: lead.quote_expires_at,
            lawpayUrl: lead.lawpay_url,
          },
          acceptance: lead.accepted_at
            ? { name: lead.accepted_name, acceptedAt: lead.accepted_at }
            : null,
        }),
      });
    } catch (err) {
      console.error(JSON.stringify({ event: 'notify_webhook_error', quote: lead.quote_number, error: String(err) }));
    }
  }

  try {
    const token = await getValidAccessToken(env);
    if (!token) {
      await env.DB.prepare(
        `UPDATE signup_leads SET mycase_sync_status = 'not_configured', mycase_sync_error = NULL, updated_at = datetime('now') WHERE id = ?`
      )
        .bind(lead.id)
        .run();
      return;
    }

    const payload = {
      first_name: lead.first_name,
      last_name: lead.last_name,
      email: lead.email,
      cell_phone_number: lead.phone,
      lead_details: buildLeadDetailsSummary(lead),
      referral_source: 'FullmanFirm.ai Self-Signup Bot',
      approved: false,
    };

    const isUpdate = Boolean(lead.mycase_lead_id);
    const endpoint = isUpdate
      ? `${env.MYCASE_API_BASE.replace(/\/$/, '')}/leads/${encodeURIComponent(lead.mycase_lead_id!)}`
      : `${env.MYCASE_API_BASE.replace(/\/$/, '')}/leads`;

    const res = await fetch(endpoint, {
      method: isUpdate ? 'PUT' : 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`MyCase API ${res.status}: ${errText.slice(0, 300)}`);
    }

    const result = (await res.json().catch(() => ({}))) as { id?: string | number };
    const mycaseLeadId = result?.id != null ? String(result.id) : lead.mycase_lead_id;

    await env.DB.prepare(
      `UPDATE signup_leads SET mycase_lead_id = ?, mycase_sync_status = 'synced', mycase_sync_error = NULL, updated_at = datetime('now') WHERE id = ?`
    )
      .bind(mycaseLeadId, lead.id)
      .run();

    console.log(
      JSON.stringify({
        event: 'mycase_lead_synced',
        quoteNumber: lead.quote_number,
        mycaseLeadId,
        isUpdate,
      })
    );
  } catch (err) {
    const msg = String(err).slice(0, 500);
    console.error(JSON.stringify({ event: 'mycase_sync_error', quoteNumber: lead.quote_number, error: msg }));
    await env.DB.prepare(
      `UPDATE signup_leads SET mycase_sync_status = 'error', mycase_sync_error = ?, updated_at = datetime('now') WHERE id = ?`
    )
      .bind(msg, lead.id)
      .run();
  }
}
