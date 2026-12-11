import type { Env, LeadRecord } from './types';
import { formatDateMMDDYYYY } from './pricing';
import { isSinchSmsConfigured, sendSinchSms } from './sinch';

export type NotificationKind = 'partial' | 'quote' | 'accepted' | 'followup_24h';

export interface NotificationResult {
  emailSent: boolean;
  smsSent: boolean;
  firmNotified: boolean;
  emailConfigured: boolean;
  smsConfigured: boolean;
}

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toE164Us(phoneDigits: string): string | null {
  const digits = phoneDigits.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return null;
}

async function sendResendEmail(
  env: Env,
  params: { to: string; subject: string; html: string; text: string; replyTo?: string }
): Promise<boolean> {
  if (!env.RESEND_API_KEY) return false;
  const from = env.EMAIL_FROM || 'Hope at The Fullman Firm <intake@fullmanfirm.ai>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      text: params.text,
      reply_to: params.replyTo || env.FIRM_NOTIFY_EMAIL || 'amir@fullmanfirm.com',
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(JSON.stringify({ event: 'resend_error', status: res.status, error: errText.slice(0, 300) }));
    return false;
  }
  return true;
}

async function sendSms(
  env: Env,
  phoneDigits: string,
  body: string,
  meta?: { leadId?: string; quoteNumber?: string; kind?: string }
): Promise<boolean> {
  const to = toE164Us(phoneDigits);
  if (!to) return false;

  // Option 1 (Primary): Sinch Conversation API (OAuth2 + TCPA opt-out check + D1 delivery log)
  if (isSinchSmsConfigured(env)) {
    const res = await sendSinchSms(env, {
      toPhone: to,
      text: body,
      leadId: meta?.leadId,
      quoteNumber: meta?.quoteNumber,
      kind: meta?.kind,
      maxParts: 3,
    });
    return res.ok;
  }

  // Option 2: Plivo (fallback)
  if (env.PLIVO_AUTH_ID && env.PLIVO_AUTH_TOKEN && env.PLIVO_FROM_NUMBER) {
    const auth = btoa(`${env.PLIVO_AUTH_ID}:${env.PLIVO_AUTH_TOKEN}`);
    const res = await fetch(`https://api.plivo.com/v1/Account/${encodeURIComponent(env.PLIVO_AUTH_ID)}/Message/`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        src: env.PLIVO_FROM_NUMBER,
        dst: to,
        text: body,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error(JSON.stringify({ event: 'plivo_sms_error', status: res.status, error: errText.slice(0, 300) }));
      return false;
    }
    return true;
  }

  // Option 2: Twilio
  if (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER) {
    const auth = btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`);
    const form = new URLSearchParams({
      From: env.TWILIO_FROM_NUMBER,
      To: to,
      Body: body,
    });
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.TWILIO_ACCOUNT_SID)}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error(JSON.stringify({ event: 'twilio_sms_error', status: res.status, error: errText.slice(0, 300) }));
      return false;
    }
    return true;
  }

  return false;
}

function buildClientQuoteEmail(
  lead: LeadRecord,
  baseUrl: string,
  kind: 'quote' | 'accepted' | 'followup_24h'
): { subject: string; html: string; text: string } {
  const isEs = lead.locale === 'es';
  const total = Number(lead.total_fee || lead.flat_fee).toLocaleString('en-US');
  const summaryUrl = `${baseUrl.replace(/\/$/, '')}/api/signup/summary/${lead.quote_number}?token=${lead.access_token}`;
  const payUrl = lead.lawpay_url || `${baseUrl.replace(/\/$/, '')}/signup`;
  const expiry = formatDateMMDDYYYY(lead.quote_expires_at);
  const firstName = lead.first_name || (isEs ? 'Cliente' : 'there');

  if (isEs) {
    const subject =
      kind === 'followup_24h'
        ? `Recordatorio: Su cotización de The Fullman Firm (#${lead.quote_number})`
        : kind === 'accepted'
          ? `Acuerdo guardado: Complete su pago en LawPay (#${lead.quote_number})`
          : `Su cotización de defensa de The Fullman Firm (#${lead.quote_number})`;
    const intro =
      kind === 'followup_24h'
        ? `Hola ${firstName}, soy Hope de The Fullman Firm. Solo quería verificar si tuvo alguna pregunta sobre su cotización de tarifa fija de $${total} para protegerle en su caso con ${lead.creditor}. Su cotización sigue vigente hasta el ${expiry}.`
        : kind === 'accepted'
          ? `¡Gracias, ${firstName}! Registramos su aceptación digital bajo la Cotización #${lead.quote_number}. Aquí tiene su enlace directo a LawPay ($${total}, pago único o Pay Later) y su resumen en PDF.`
          : `¡Buenas noticias, ${firstName}! Aquí tiene su cotización personalizada de The Fullman Firm: tarifa fija de $${total} más un Bono por Ahorro del ${lead.savings_bonus_pct}% solo sobre lo que logremos ahorrarle.`;

    const text = [
      intro,
      '',
      `Cotización #: ${lead.quote_number}`,
      `Tarifa Fija: $${total} (pago único o Pay Later en LawPay)`,
      `Bono por Ahorro: ${lead.savings_bonus_pct}% solo de lo que le ahorremos`,
      `Válida hasta: ${expiry}`,
      '',
      `Pagar de forma segura en LawPay: ${payUrl}`,
      `Ver / Imprimir Resumen y Términos (PDF): ${summaryUrl}`,
      '',
      '¿Preguntas? Llámenos al 877-227-2872.',
      'Hope, The Fullman Firm',
    ].join('\n');

    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e2430;line-height:1.6;">
        <div style="background:#084b52;color:#ffffff;padding:20px 24px;border-radius:10px 10px 0 0;">
          <strong style="font-size:18px;letter-spacing:0.03em;">THE FULLMAN FIRM</strong>
          <div style="font-size:13px;opacity:0.85;margin-top:4px;">Cotización #${esc(lead.quote_number)} · Válida hasta ${esc(expiry)}</div>
        </div>
        <div style="border:1px solid #e2e8f0;border-top:none;padding:24px;border-radius:0 0 10px 10px;background:#ffffff;">
          <p>${esc(intro)}</p>
          <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:16px;margin:18px 0;">
            <div style="font-size:24px;font-weight:700;color:#084b52;">Tarifa Fija: $${esc(total)}</div>
            <div style="font-size:14px;color:#334155;margin-top:4px;">+ Bono por Ahorro del ${Number(lead.savings_bonus_pct)}% solo sobre lo que le ahorremos</div>
            <div style="font-size:13px;color:#64748b;margin-top:4px;">Pague de una sola vez o elija opciones flexibles Pay Later en LawPay.</div>
          </div>
          <p style="margin:20px 0;">
            <a href="${esc(payUrl)}" style="display:inline-block;background:#d49438;color:#1b1f28;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:8px;">Abrir Pago Seguro en LawPay ($${esc(total)}) →</a>
          </p>
          <p style="font-size:14px;">
            <a href="${esc(summaryUrl)}" style="color:#084b52;font-weight:600;">Ver / Imprimir Resumen y Términos (PDF)</a>
          </p>
          <p style="font-size:13px;color:#64748b;margin-top:24px;border-top:1px solid #e2e8f0;padding-top:12px;">
            ¿Tiene preguntas? Llámenos al <strong>877-227-2872</strong>.<br/>Hope · The Fullman Firm
          </p>
        </div>
      </div>`;
    return { subject, html, text };
  }

  const subject =
    kind === 'followup_24h'
      ? `Quick check-in on your Fullman Firm quote (#${lead.quote_number})`
      : kind === 'accepted'
        ? `Agreement saved: Your Fullman Firm LawPay link (#${lead.quote_number})`
        : `Your Fullman Firm Defense Quote (#${lead.quote_number})`;

  const intro =
    kind === 'followup_24h'
      ? `Hi ${firstName}, it's Hope from The Fullman Firm. I wanted to check in and see if you had any questions about your $${total} flat-fee defense quote for ${lead.creditor}. Your quote is reserved through ${expiry}, and acting early protects your paycheck and bank account.`
      : kind === 'accepted'
        ? `Thank you, ${firstName}! We recorded your digital agreement under Quote #${lead.quote_number}. Here is your direct LawPay checkout link ($${total}, upfront or flexible Pay Later) and your printable Terms PDF.`
        : `Good news, ${firstName}! Here is your personalized defense quote from The Fullman Firm: one flat fee of $${total} plus a ${lead.savings_bonus_pct}% Savings Bonus based only on what we actually save you.`;

  const text = [
    intro,
    '',
    `Quote #: ${lead.quote_number}`,
    `Flat Fee: $${total} (pay upfront or flexible Pay Later on LawPay)`,
    `Savings Bonus: ${lead.savings_bonus_pct}% only of what we save you`,
    `Expires: ${expiry}`,
    '',
    `Complete Payment on LawPay: ${payUrl}`,
    `View / Print Quote & Terms PDF: ${summaryUrl}`,
    '',
    'Questions? Call us anytime at 877-227-2872.',
    'Hope, The Fullman Firm',
  ].join('\n');

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e2430;line-height:1.6;">
      <div style="background:#084b52;color:#ffffff;padding:20px 24px;border-radius:10px 10px 0 0;">
        <strong style="font-size:18px;letter-spacing:0.03em;">THE FULLMAN FIRM</strong>
        <div style="font-size:13px;opacity:0.85;margin-top:4px;">Quote #${esc(lead.quote_number)} · Valid through ${esc(expiry)}</div>
      </div>
      <div style="border:1px solid #e2e8f0;border-top:none;padding:24px;border-radius:0 0 10px 10px;background:#ffffff;">
        <p>${esc(intro)}</p>
        <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:16px;margin:18px 0;">
          <div style="font-size:24px;font-weight:700;color:#084b52;">Flat Fee: $${esc(total)}</div>
          <div style="font-size:14px;color:#334155;margin-top:4px;">+ ${Number(lead.savings_bonus_pct)}% Savings Bonus based only on what we save you</div>
          <div style="font-size:13px;color:#64748b;margin-top:4px;">Pay upfront or choose flexible Pay Later options on LawPay.</div>
        </div>
        <p style="margin:20px 0;">
          <a href="${esc(payUrl)}" style="display:inline-block;background:#d49438;color:#1b1f28;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:8px;">Open Secure LawPay Checkout ($${esc(total)}) →</a>
        </p>
        <p style="font-size:14px;">
          <a href="${esc(summaryUrl)}" style="color:#084b52;font-weight:600;">View / Print Quote &amp; Terms PDF</a>
        </p>
        <p style="font-size:13px;color:#64748b;margin-top:24px;border-top:1px solid #e2e8f0;padding-top:12px;">
          Have questions? Call our California team at <strong>877-227-2872</strong>.<br/>Hope · The Fullman Firm
        </p>
      </div>
    </div>`;
  return { subject, html, text };
}

function buildSmsText(lead: LeadRecord, kind: 'quote' | 'accepted' | 'followup_24h'): string {
  const total = Number(lead.total_fee || lead.flat_fee).toLocaleString('en-US');
  const payUrl = lead.lawpay_url || '';
  if (lead.locale === 'es') {
    if (kind === 'followup_24h') {
      return `Hola ${lead.first_name}, soy Hope de The Fullman Firm. Su cotizacion #${lead.quote_number} ($${total}, pago unico o Pay Later) sigue disponible aqui: ${payUrl} Preguntas? Llame al 877-227-2872. Responda STOP para cancelar.`;
    }
    return `Hola ${lead.first_name}, soy Hope de The Fullman Firm. Su cotizacion #${lead.quote_number} esta lista ($${total} tarifa fija). Pague en LawPay (o elija Pay Later): ${payUrl} Responda STOP para cancelar.`;
  }
  if (kind === 'followup_24h') {
    return `Hi ${lead.first_name}, it's Hope at The Fullman Firm. Your quote #${lead.quote_number} ($${total}, upfront or Pay Later) is ready whenever you are: ${payUrl} Questions? Call 877-227-2872. Reply STOP to opt out.`;
  }
  return `Hi ${lead.first_name}, it's Hope at The Fullman Firm! Your Quote #${lead.quote_number} is ready ($${total} flat fee, upfront or Pay Later on LawPay): ${payUrl} Reply STOP to opt out.`;
}

export async function sendQuoteNotifications(
  env: Env,
  lead: LeadRecord,
  baseUrl: string,
  kind: NotificationKind
): Promise<NotificationResult> {
  const emailConfigured = Boolean(env.RESEND_API_KEY);
  const smsConfigured = Boolean(
    isSinchSmsConfigured(env) ||
      (env.PLIVO_AUTH_ID && env.PLIVO_AUTH_TOKEN && env.PLIVO_FROM_NUMBER) ||
      (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER)
  );

  let emailSent = false;
  let smsSent = false;
  let firmNotified = false;

  // 1. Send client email & SMS for qualified quote / accepted / 24h follow-up
  if (kind !== 'partial' && lead.total_fee > 0 && lead.lawpay_url) {
    if (emailConfigured && lead.email) {
      const msg = buildClientQuoteEmail(lead, baseUrl, kind);
      emailSent = await sendResendEmail(env, {
        to: lead.email,
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      });
    }

    if (smsConfigured && lead.phone && (kind === 'quote' || kind === 'followup_24h')) {
      smsSent = await sendSms(env, lead.phone, buildSmsText(lead, kind), {
        leadId: lead.id,
        quoteNumber: lead.quote_number,
        kind,
      });
    }
  }

  // 2. Notify firm intake email on partial capture, quote, or acceptance
  if (emailConfigured && env.FIRM_NOTIFY_EMAIL && kind !== 'followup_24h') {
    const label =
      kind === 'partial'
        ? 'New Early Intake (Step 2)'
        : kind === 'accepted'
          ? 'TERMS ACCEPTED (Sent to LawPay)'
          : `New Quote (${lead.status})`;
    const text = [
      `${label} - Quote #${lead.quote_number}`,
      `Client: ${lead.first_name} ${lead.last_name}`,
      `Phone: ${lead.phone}`,
      `Email: ${lead.email}`,
      `Issue: ${lead.debt_collector_action}`,
      lead.creditor ? `Creditor: ${lead.creditor}` : '',
      lead.debt_amount > 0 ? `Debt: $${Number(lead.debt_amount).toLocaleString('en-US')} (${lead.debt_type})` : '',
      lead.total_fee > 0 ? `Quoted Flat Fee: $${lead.total_fee} + ${lead.savings_bonus_pct}% bonus` : '',
      lead.accepted_name ? `Accepted By: ${lead.accepted_name} at ${lead.accepted_at}` : '',
      lead.additional_info ? `\nNotes:\n${lead.additional_info}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    firmNotified = await sendResendEmail(env, {
      to: env.FIRM_NOTIFY_EMAIL,
      subject: `[Fullman Bot] ${label}: ${lead.first_name} ${lead.last_name} (#${lead.quote_number})`,
      text,
      html: `<pre style="font-family:monospace;white-space:pre-wrap;font-size:13px;">${esc(text)}</pre>`,
      replyTo: lead.email || undefined,
    });
  }

  // 3. Fire optional webhook (Zapier / Make / Slack) on partial & followup too
  if (env.NOTIFY_WEBHOOK_URL && (kind === 'partial' || kind === 'followup_24h')) {
    try {
      await fetch(env.NOTIFY_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: kind === 'partial' ? 'signup_partial_lead' : 'signup_followup_24h',
          quoteNumber: lead.quote_number,
          status: lead.status,
          client: {
            firstName: lead.first_name,
            lastName: lead.last_name,
            phone: lead.phone,
            email: lead.email,
          },
          issue: lead.debt_collector_action,
          creditor: lead.creditor,
          debtAmount: lead.debt_amount,
          totalFee: lead.total_fee,
          lawpayUrl: lead.lawpay_url,
        }),
      });
      firmNotified = true;
    } catch (err) {
      console.error(JSON.stringify({ event: 'notify_webhook_error', kind, error: String(err) }));
    }
  }

  // 4. Stamp notification timestamps in D1
  const nowIso = new Date().toISOString();
  try {
    if (kind === 'followup_24h') {
      await env.DB.prepare(
        `UPDATE signup_leads SET followup_24h_sent_at = ?, updated_at = datetime('now') WHERE id = ?`
      )
        .bind(nowIso, lead.id)
        .run();
    } else if (emailSent || smsSent || firmNotified) {
      await env.DB.prepare(
        `UPDATE signup_leads
         SET email_sent_at = COALESCE(?, email_sent_at),
             sms_sent_at = COALESCE(?, sms_sent_at),
             firm_notified_at = COALESCE(?, firm_notified_at),
             updated_at = datetime('now')
         WHERE id = ?`
      )
        .bind(emailSent ? nowIso : null, smsSent ? nowIso : null, firmNotified ? nowIso : null, lead.id)
        .run();
    }
  } catch (err) {
    console.error(JSON.stringify({ event: 'notification_stamp_error', quote: lead.quote_number, error: String(err) }));
  }

  return { emailSent, smsSent, firmNotified, emailConfigured, smsConfigured };
}

export async function runFollowUpSweep(env: Env): Promise<{ checked: number; sent: number }> {
  const rows = await env.DB.prepare(
    `SELECT * FROM signup_leads
     WHERE status = 'qualified'
       AND accepted_at IS NULL
       AND lawpay_paid_at IS NULL
       AND followup_24h_sent_at IS NULL
       AND total_fee > 0
       AND created_at <= datetime('now', '-20 hours')
       AND created_at >= datetime('now', '-48 hours')
     ORDER BY created_at ASC
     LIMIT 25`
  ).all<LeadRecord>();

  const leads = rows.results ?? [];
  let sent = 0;
  const baseUrl = env.PUBLIC_BASE_URL || 'https://ffai-content.adam-263.workers.dev';

  for (const lead of leads) {
    const res = await sendQuoteNotifications(env, lead, baseUrl, 'followup_24h');
    if (res.emailSent || res.smsSent || res.firmNotified) {
      sent++;
    }
  }

  console.log(JSON.stringify({ event: 'followup_24h_sweep', checked: leads.length, sent }));
  return { checked: leads.length, sent };
}
