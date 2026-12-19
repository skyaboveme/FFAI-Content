import type { Env } from './types';

const DEFAULT_ALLOWED_DOMAINS = ['fullmanfirm.com'];
const DEFAULT_ALLOWED_EMAILS = ['skyabove@gmail.com'];
const CODE_TTL_MINUTES = 15;
const SESSION_TTL_DAYS = 7;
const MAX_VERIFY_ATTEMPTS = 5;

let authTablesReady = false;

export async function ensureAdminAuthTables(env: Env): Promise<void> {
  if (authTablesReady || !env.DB) return;
  try {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS admin_login_codes (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        used_at TEXT,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ).run();

    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS admin_sessions (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        token_hash TEXT UNIQUE NOT NULL,
        expires_at TEXT NOT NULL,
        revoked_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ).run();

    await env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_admin_codes_email ON admin_login_codes(email, created_at DESC)`
    ).run();
    await env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token_hash)`
    ).run();

    authTablesReady = true;
  } catch (err) {
    console.error(JSON.stringify({ event: 'admin_auth_tables_error', error: String(err) }));
  }
}

async function sha256Hex(value: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSixDigitCode(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(arr[0] % 1_000_000).padStart(6, '0');
}

function generateSessionToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return (
    'ffadm_' +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function isAllowedAdminEmail(rawEmail: string, env: Env): boolean {
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;

  const extra = ((env as unknown as Record<string, string | undefined>).ADMIN_ALLOWED_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const allowedEmails = new Set([...DEFAULT_ALLOWED_EMAILS, ...extra.filter((x) => x.includes('@'))]);
  const allowedDomains = new Set([
    ...DEFAULT_ALLOWED_DOMAINS,
    ...extra.filter((x) => !x.includes('@')).map((d) => d.replace(/^@/, '')),
  ]);

  if (allowedEmails.has(email)) return true;
  const domain = email.split('@')[1] || '';
  return allowedDomains.has(domain);
}

export async function requestAdminLoginCode(
  env: Env,
  rawEmail: string
): Promise<{
  ok: boolean;
  httpStatus: number;
  message: string;
  code?: string;
}> {
  const email = rawEmail.trim().toLowerCase();
  if (!isAllowedAdminEmail(email, env)) {
    return {
      ok: false,
      httpStatus: 403,
      message: 'This email is not authorized for The Fullman Firm admin dashboard. Use a @fullmanfirm.com email or authorized account.',
      code: 'EMAIL_NOT_ALLOWED',
    };
  }

  if (!(env.RESEND_API_KEY || '').trim()) {
    return {
      ok: false,
      httpStatus: 503,
      message:
        'Email login needs RESEND_API_KEY added as a Secret on this Worker (ffai-content → Settings → Variables and Secrets). Once added, 6-digit login codes send automatically.',
      code: 'EMAIL_NOT_CONFIGURED',
    };
  }

  await ensureAdminAuthTables(env);

  // Simple 45-second resend cooldown per email
  const recent = await env.DB.prepare(
    `SELECT created_at FROM admin_login_codes
     WHERE email = ? AND created_at >= datetime('now', '-45 seconds')
     ORDER BY created_at DESC LIMIT 1`
  )
    .bind(email)
    .first<{ created_at: string }>();
  if (recent) {
    return {
      ok: false,
      httpStatus: 429,
      message: 'A login code was just sent. Please check your inbox (or spam) and wait 45 seconds before requesting another.',
      code: 'RATE_LIMITED',
    };
  }

  const code = generateSixDigitCode();
  const codeHash = await sha256Hex(`${email}:${code}`);
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000).toISOString();

  await env.DB.prepare(
    `INSERT INTO admin_login_codes (id, email, code_hash, attempts, expires_at)
     VALUES (?, ?, ?, 0, ?)`
  )
    .bind(id, email, codeHash, expiresAt)
    .run();

  const from = (env.EMAIL_FROM || '').trim() || 'The Fullman Firm <intake@fullmanfirm.ai>';
  const subject = `Your Fullman Firm Admin Login Code: ${code}`;
  const text = [
    `Your 6-digit verification code for The Fullman Firm AI Intake Command Center is:`,
    ``,
    `  ${code}`,
    ``,
    `This code expires in ${CODE_TTL_MINUTES} minutes and can only be used once.`,
    `If you did not request this code, you can safely ignore this email.`,
  ].join('\n');

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;color:#0f172a;line-height:1.5;">
      <div style="background:#084b52;color:#ffffff;padding:18px 22px;border-radius:10px 10px 0 0;border-bottom:4px solid #d49438;">
        <strong style="font-size:16px;letter-spacing:0.04em;">THE FULLMAN FIRM</strong>
        <div style="font-size:12px;opacity:0.85;margin-top:2px;">AI Intake Command Center · Verification Code</div>
      </div>
      <div style="border:1px solid #e2e8f0;border-top:none;padding:24px;border-radius:0 0 10px 10px;background:#ffffff;">
        <p style="margin:0 0 14px;">Enter this 6-digit code to sign in to the admin dashboard:</p>
        <div style="background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:10px;padding:16px;text-align:center;margin:16px 0;">
          <span style="font-size:30px;font-weight:800;letter-spacing:0.25em;color:#084b52;font-family:monospace;">${code}</span>
        </div>
        <p style="font-size:12.5px;color:#64748b;margin:14px 0 0;">
          Expires in ${CODE_TTL_MINUTES} minutes. If you didn't request this sign-in, ignore this email.
        </p>
      </div>
    </div>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject,
      text,
      html,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(JSON.stringify({ event: 'admin_login_email_error', status: res.status, error: errText.slice(0, 300) }));
    return {
      ok: false,
      httpStatus: 502,
      message: `Could not send verification email (Resend HTTP ${res.status}). Verify your EMAIL_FROM domain (${from}) is verified in Resend.`,
      code: 'EMAIL_SEND_FAILED',
    };
  }

  return {
    ok: true,
    httpStatus: 200,
    message: `We emailed a 6-digit login code to ${email}. Enter it below to unlock the dashboard.`,
  };
}

export async function verifyAdminLoginCode(
  env: Env,
  rawEmail: string,
  rawCode: string
): Promise<{
  ok: boolean;
  httpStatus: number;
  message: string;
  sessionToken?: string;
  email?: string;
  expiresAt?: string;
}> {
  const email = rawEmail.trim().toLowerCase();
  const code = rawCode.replace(/\D/g, '').trim();
  if (!isAllowedAdminEmail(email, env) || code.length !== 6) {
    return { ok: false, httpStatus: 400, message: 'Enter a valid email and 6-digit verification code.' };
  }

  await ensureAdminAuthTables(env);

  const row = await env.DB.prepare(
    `SELECT id, code_hash, attempts, used_at, expires_at
     FROM admin_login_codes
     WHERE email = ? AND used_at IS NULL
     ORDER BY created_at DESC
     LIMIT 1`
  )
    .bind(email)
    .first<{ id: string; code_hash: string; attempts: number; used_at: string | null; expires_at: string }>();

  if (!row) {
    return { ok: false, httpStatus: 401, message: 'No active login code found. Please request a new code.' };
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    return { ok: false, httpStatus: 401, message: 'That login code expired. Please request a fresh code.' };
  }

  if (Number(row.attempts || 0) >= MAX_VERIFY_ATTEMPTS) {
    return { ok: false, httpStatus: 401, message: 'Too many attempts. Please request a new 6-digit code.' };
  }

  const candidateHash = await sha256Hex(`${email}:${code}`);
  if (candidateHash !== row.code_hash) {
    await env.DB.prepare(`UPDATE admin_login_codes SET attempts = attempts + 1 WHERE id = ?`)
      .bind(row.id)
      .run();
    return { ok: false, httpStatus: 401, message: 'Incorrect 6-digit code. Please double-check your email and try again.' };
  }

  const nowIso = new Date().toISOString();
  await env.DB.prepare(`UPDATE admin_login_codes SET used_at = ? WHERE id = ?`)
    .bind(nowIso, row.id)
    .run();

  const sessionToken = generateSessionToken();
  const tokenHash = await sha256Hex(sessionToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();

  await env.DB.prepare(
    `INSERT INTO admin_sessions (id, email, token_hash, expires_at)
     VALUES (?, ?, ?, ?)`
  )
    .bind(crypto.randomUUID(), email, tokenHash, expiresAt)
    .run();

  return {
    ok: true,
    httpStatus: 200,
    message: 'Signed in successfully.',
    sessionToken,
    email,
    expiresAt,
  };
}

export async function verifyAdminSessionToken(
  env: Env,
  rawToken: string
): Promise<{ valid: boolean; email?: string }> {
  const token = rawToken.trim();
  if (!token.startsWith('ffadm_') || !env.DB) return { valid: false };
  await ensureAdminAuthTables(env);
  try {
    const tokenHash = await sha256Hex(token);
    const row = await env.DB.prepare(
      `SELECT email, expires_at, revoked_at
       FROM admin_sessions
       WHERE token_hash = ?
       LIMIT 1`
    )
      .bind(tokenHash)
      .first<{ email: string; expires_at: string; revoked_at: string | null }>();
    if (!row || row.revoked_at) return { valid: false };
    if (new Date(row.expires_at).getTime() < Date.now()) return { valid: false };
    return { valid: true, email: row.email };
  } catch {
    return { valid: false };
  }
}

export async function revokeAdminSessionToken(env: Env, rawToken: string): Promise<void> {
  const token = rawToken.trim();
  if (!token.startsWith('ffadm_') || !env.DB) return;
  await ensureAdminAuthTables(env);
  try {
    const tokenHash = await sha256Hex(token);
    await env.DB.prepare(`UPDATE admin_sessions SET revoked_at = ? WHERE token_hash = ?`)
      .bind(new Date().toISOString(), tokenHash)
      .run();
  } catch {}
}
