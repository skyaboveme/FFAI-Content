import type { Env, LeadRecord } from './types';
import { formatDateMMDDYYYY } from './pricing';
import { isSinchSmsConfigured, sendSinchSms } from './sinch';
import { loadLeadEmailAttachments } from './documents';

export type NotificationKind = 'partial' | 'document' | 'quote' | 'accepted' | 'followup_24h';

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

const UNDER_7K_NOTIFY_EMAIL = 'velasquez@fullmanfirm.com';
const STANDARD_NOTIFY_EMAIL = 'info@fullmanfirm.com';

export function resolveStaffNotifyEmail(debtAmount: number, env?: Env): string {
  const amt = Number(debtAmount || 0);
  if (amt > 0 && amt < 7000) {
    return UNDER_7K_NOTIFY_EMAIL;
  }
  if (amt >= 7000) {
    return STANDARD_NOTIFY_EMAIL;
  }
  return env?.FIRM_NOTIFY_EMAIL || STANDARD_NOTIFY_EMAIL;
}

async function sendResendEmail(
  env: Env,
  params: {
    to: string;
    subject: string;
    html: string;
    text: string;
    replyTo?: string;
    attachments?: Array<{ filename: string; content: string; content_type?: string }>;
  }
): Promise<boolean> {
  if (!env.RESEND_API_KEY) return false;
  const from = env.EMAIL_FROM || 'The Fullman Firm <intake@fullmanfirm.ai>';
  const payload: Record<string, unknown> = {
    from,
    to: [params.to],
    subject: params.subject,
    html: params.html,
    text: params.text,
    reply_to: params.replyTo || STANDARD_NOTIFY_EMAIL,
  };
  if (params.attachments && params.attachments.length > 0) {
    payload.attachments = params.attachments.map((att) => ({
      filename: att.filename,
      content: att.content,
      ...(att.content_type ? { content_type: att.content_type } : {}),
    }));
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(
      JSON.stringify({
        event: 'resend_error',
        status: res.status,
        hadAttachments: Boolean(params.attachments?.length),
        error: errText.slice(0, 300),
      })
    );
    // Defensive fallback: if attachment delivery fails, retry without attachments so staff never miss a lead.
    if (params.attachments && params.attachments.length > 0) {
      const fallbackNote = '\n\n[Note: Uploaded court document(s) could not be attached automatically. View/download them in /admin/leads.]';
      return sendResendEmail(env, {
        to: params.to,
        subject: params.subject,
        text: `${params.text}${fallbackNote}`,
        html: `${params.html}<p style="font-size:12px;color:#b45309;">Note: Uploaded court document(s) could not be attached automatically. View or download them in <strong>/admin/leads</strong>.</p>`,
        replyTo: params.replyTo,
      });
    }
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
        ? `Hola ${firstName}, le saludamos de The Fullman Firm. Solo queríamos verificar si tuvo alguna pregunta sobre su cotización de tarifa fija de $${total} para protegerle en su caso con ${lead.creditor}. Su cotización sigue vigente hasta el ${expiry}.`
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
      'The Fullman Firm',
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
            ¿Tiene preguntas? Llámenos al <strong>877-227-2872</strong>.<br/>The Fullman Firm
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
      ? `Hi ${firstName}, this is The Fullman Firm checking in to see if you had any questions about your $${total} flat fee defense plan for ${lead.creditor}. Your offer is reserved through ${expiry}, and acting early helps protect your paycheck and bank account.`
      : kind === 'accepted'
        ? `Thank you, ${firstName}! We recorded your digital agreement (#${lead.quote_number}). Here is your direct LawPay checkout link ($${total} Flat fee or flexible Pay Later) and your printable Terms PDF.`
        : `Good news, ${firstName}! Here is your defense plan from The Fullman Firm: $${total} Flat fee${Number(lead.savings_bonus_pct) > 0 ? ` plus a ${lead.savings_bonus_pct}% Savings Bonus based only on what we actually save you` : ''}.`;

  const text = [
    intro,
    '',
    `Reference #: ${lead.quote_number}`,
    `Flat Fee: $${total} (pay the flat fee in full or flexible Pay Later on LawPay)`,
    Number(lead.savings_bonus_pct) > 0 ? `Savings Bonus: ${lead.savings_bonus_pct}% only of what we save you` : '',
    `Expires: ${expiry}`,
    '',
    `Agree and proceed to payment: ${payUrl}`,
    `View / Print Agreement & Terms PDF: ${summaryUrl}`,
    '',
    'Questions? Call us anytime at 877-227-2872.',
    'The Fullman Firm',
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e2430;line-height:1.6;">
      <div style="background:#084b52;color:#ffffff;padding:20px 24px;border-radius:10px 10px 0 0;">
        <strong style="font-size:18px;letter-spacing:0.03em;">THE FULLMAN FIRM</strong>
        <div style="font-size:13px;opacity:0.85;margin-top:4px;">Reference #${esc(lead.quote_number)} · Valid through ${esc(expiry)}</div>
      </div>
      <div style="border:1px solid #e2e8f0;border-top:none;padding:24px;border-radius:0 0 10px 10px;background:#ffffff;">
        <p>${esc(intro)}</p>
        <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:16px;margin:18px 0;">
          <div style="font-size:24px;font-weight:700;color:#084b52;">Flat Fee: $${esc(total)}</div>
          ${Number(lead.savings_bonus_pct) > 0 ? `<div style="font-size:14px;color:#334155;margin-top:4px;">+ ${Number(lead.savings_bonus_pct)}% Savings Bonus based only on what we save you</div>` : ''}
          <div style="font-size:13px;color:#64748b;margin-top:4px;">Pay the flat fee in full or choose flexible Pay Later monthly options on LawPay.</div>
        </div>
        <p style="margin:20px 0;">
          <a href="${esc(payUrl)}" style="display:inline-block;background:#d49438;color:#1b1f28;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:8px;">Agree and proceed to payment →</a>
        </p>
        <p style="font-size:14px;">
          <a href="${esc(summaryUrl)}" style="color:#084b52;font-weight:600;">View / Print Agreement &amp; Terms PDF</a>
        </p>
        <p style="font-size:13px;color:#64748b;margin-top:24px;border-top:1px solid #e2e8f0;padding-top:12px;">
          Have questions? Call our California team at <strong>877-227-2872</strong>.<br/>The Fullman Firm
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
      return `Hola ${lead.first_name}, le escribimos de The Fullman Firm. Su acuerdo #${lead.quote_number} ($${total} tarifa fija o Pay Later) sigue disponible aqui: ${payUrl} Preguntas? Llame al 877-227-2872. Responda STOP para cancelar.`;
    }
    return `Hola ${lead.first_name}, le escribimos de The Fullman Firm. Su acuerdo #${lead.quote_number} esta listo ($${total} tarifa fija). Continue al pago en LawPay (o elija Pay Later): ${payUrl} Responda STOP para cancelar.`;
  }
  if (kind === 'followup_24h') {
    return `Hi ${lead.first_name}, this is The Fullman Firm. Your defense agreement #${lead.quote_number} ($${total} flat fee or Pay Later) is ready whenever you are: ${payUrl} Questions? Call 877-227-2872. Reply STOP to opt out.`;
  }
  return `Hi ${lead.first_name}, this is The Fullman Firm! Your defense agreement #${lead.quote_number} is ready ($${total} flat fee or Pay Later on LawPay): ${payUrl} Reply STOP to opt out.`;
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
  if (kind !== 'partial' && kind !== 'document' && lead.total_fee > 0 && lead.lawpay_url) {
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

  // 2. Route & notify firm intake email (Under $7,000 -> Danny at velasquez@fullmanfirm.com; $7,000+ -> info@fullmanfirm.com)
  if (emailConfigured && kind !== 'followup_24h') {
    const staffEmail = resolveStaffNotifyEmail(lead.debt_amount, env);
    const isUnder7k = Number(lead.debt_amount || 0) > 0 && Number(lead.debt_amount || 0) < 7000;
    const isUnknownPlaintiff =
      lead.review_flag === 'unknown_plaintiff' || lead.disqualification_reason === 'unknown_plaintiff';
    const attachments = await loadLeadEmailAttachments(env, lead.id);
    const label = isUnknownPlaintiff
      ? 'UNRECOGNIZED PLAINTIFF — Staff Follow-Up Needed'
      : kind === 'document'
        ? isUnder7k
          ? 'Court Document Uploaded (Under $7,000 — Routed to Danny)'
          : 'Court Document Uploaded'
        : kind === 'partial'
          ? isUnder7k
            ? 'New Lead Under $7,000 (Auto-Routed to Danny)'
            : 'New Intake Lead (Early Capture)'
          : kind === 'accepted'
            ? 'TERMS ACCEPTED (Proceeding to Payment)'
            : isUnder7k
              ? `Lead Under $7,000 (${lead.status})`
              : `New Lead (${lead.status})`;

    const fullName = `${lead.first_name || ''} ${lead.last_name || ''}`.trim() || 'Unknown';
    const text = [
      `${label} - Ref #${lead.quote_number}`,
      `Routed To: ${staffEmail}${isUnder7k ? ' (Under $7,000)' : ' ($7,000+ / Standard Intake)'}`,
      `Name: ${fullName}`,
      `Phone: ${lead.phone || 'Not provided'}`,
      `Email: ${lead.email || 'Not provided'}`,
      `Initial Selection: ${lead.debt_collector_action || 'Not provided'}`,
      `Residency / State: ${lead.lawsuit_state || 'California'}`,
      lead.debt_amount > 0
        ? `Debt Amount: $${Number(lead.debt_amount).toLocaleString('en-US')}${lead.debt_type ? ` (${lead.debt_type})` : ''}`
        : 'Debt Amount: Not provided yet',
      lead.creditor
        ? `Plaintiff / Creditor: ${lead.creditor}${isUnknownPlaintiff ? ' [UNRECOGNIZED — NEEDS STAFF FOLLOW-UP]' : ''}`
        : 'Plaintiff / Creditor: Not provided yet',
      lead.served_days_bucket ? `Service Timing Bucket: ${lead.served_days_bucket}` : '',
      lead.prior_notice ? `Prior Notice of Lawsuit: ${lead.prior_notice}` : '',
      lead.service_code ? `Service Track: ${lead.service_code}` : '',
      lead.review_flag ? `Review Flag: ${lead.review_flag}` : '',
      lead.total_fee > 0
        ? `Flat Fee: $${Number(lead.total_fee).toLocaleString('en-US')}${Number(lead.savings_bonus_pct) > 0 ? ` + ${lead.savings_bonus_pct}% Savings Bonus` : ''}`
        : '',
      attachments.length > 0
        ? `Attached Court Document(s): ${attachments.map((a) => `${a.filename} (${Math.max(1, Math.round(a.sizeBytes / 1024))} KB)`).join(', ')}`
        : '',
      lead.accepted_name ? `Accepted By: ${lead.accepted_name} at ${lead.accepted_at}` : '',
      lead.source_page ? `Source Page: ${lead.source_page}` : '',
      `Language: ${(lead.locale || 'en').toUpperCase()}`,
      lead.additional_info ? `\nNotes / Service Date / Details:\n${lead.additional_info}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    firmNotified = await sendResendEmail(env, {
      to: staffEmail,
      subject: `[Fullman Bot] ${label}: ${fullName}${lead.debt_amount > 0 ? ` ($${Number(lead.debt_amount).toLocaleString('en-US')})` : ''} (#${lead.quote_number})`,
      text,
      html: `<pre style="font-family:monospace;white-space:pre-wrap;font-size:13px;line-height:1.5;">${esc(text)}</pre>`,
      replyTo: lead.email || undefined,
      attachments: attachments.map((a) => ({
        filename: a.filename,
        content: a.content,
        content_type: a.content_type,
      })),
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

export async function sendManualIntakeHandoff(
  env: Env,
  lead: LeadRecord,
  opts?: {
    target?: 'auto' | 'intake' | 'danny';
    staffNote?: string;
    stageLabel?: string;
    transcriptSummary?: string;
  }
): Promise<{
  sent: boolean;
  emailConfigured: boolean;
  to: string;
  subject: string;
  text: string;
  attachmentCount: number;
  sentAt: string | null;
}> {
  const emailConfigured = Boolean(env.RESEND_API_KEY);
  const target = opts?.target || 'auto';
  const to =
    target === 'danny'
      ? UNDER_7K_NOTIFY_EMAIL
      : target === 'intake'
        ? STANDARD_NOTIFY_EMAIL
        : resolveStaffNotifyEmail(lead.debt_amount, env);

  const isUnder7k = Number(lead.debt_amount || 0) > 0 && Number(lead.debt_amount || 0) < 7000;
  const fullName = `${lead.first_name || ''} ${lead.last_name || ''}`.trim() || 'Unknown';
  const attachments = await loadLeadEmailAttachments(env, lead.id);

  const subject = `[Fullman Admin Handoff] ${fullName}${lead.debt_amount > 0 ? ` ($${Number(lead.debt_amount).toLocaleString('en-US')})` : ''} — ${opts?.stageLabel || lead.status || 'Lead'} (#${lead.quote_number})`;

  const text = [
    `MANUAL INTAKE HANDOFF FROM ADMIN DASHBOARD - Ref #${lead.quote_number}`,
    `Sent To: ${to}${isUnder7k ? ' (Under $7,000)' : ' ($7,000+ / Standard Intake)'}`,
    opts?.staffNote ? `\nStaff Handoff Note:\n${opts.staffNote.trim()}\n` : '',
    `Current Stage: ${opts?.stageLabel || lead.last_step || lead.status || 'Unknown'}`,
    `Lead Status: ${lead.status || 'partial'}`,
    `Name: ${fullName}`,
    `Phone: ${lead.phone || 'Not provided'}`,
    `Email: ${lead.email || 'Not provided'}`,
    `Initial Selection: ${lead.debt_collector_action || 'Not provided'}`,
    `Residency / State: ${lead.lawsuit_state || 'California'}`,
    lead.debt_amount > 0
      ? `Debt Amount: $${Number(lead.debt_amount).toLocaleString('en-US')}${lead.debt_type ? ` (${lead.debt_type})` : ''}`
      : 'Debt Amount: Not provided yet',
    lead.creditor ? `Plaintiff / Creditor: ${lead.creditor}` : 'Plaintiff / Creditor: Not provided yet',
    lead.served_days_bucket ? `Service Timing Bucket: ${lead.served_days_bucket}` : '',
    lead.prior_notice ? `Prior Notice of Lawsuit: ${lead.prior_notice}` : '',
    lead.service_code ? `Service Track: ${lead.service_code}` : '',
    lead.review_flag ? `Review Flag: ${lead.review_flag}` : '',
    lead.total_fee > 0
      ? `Flat Fee: $${Number(lead.total_fee).toLocaleString('en-US')}${Number(lead.savings_bonus_pct) > 0 ? ` + ${lead.savings_bonus_pct}% Savings Bonus` : ''}`
      : '',
    lead.lawpay_url ? `LawPay Checkout Link: ${lead.lawpay_url}` : '',
    lead.accepted_at ? `Terms Accepted: ${lead.accepted_name || fullName} at ${lead.accepted_at}` : '',
    lead.lawpay_paid_at ? `LawPay Paid At: ${lead.lawpay_paid_at}` : '',
    attachments.length > 0
      ? `Attached Court Document(s): ${attachments.map((a) => `${a.filename} (${Math.max(1, Math.round(a.sizeBytes / 1024))} KB)`).join(', ')}`
      : '',
    lead.admin_notes ? `\nExisting Admin Notes:\n${lead.admin_notes}` : '',
    lead.additional_info ? `\nIntake Details / Dates:\n${lead.additional_info}` : '',
    opts?.transcriptSummary ? `\nRecent Chat Transcript:\n${opts.transcriptSummary}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  let sent = false;
  let sentAt: string | null = null;
  if (emailConfigured) {
    sent = await sendResendEmail(env, {
      to,
      subject,
      text,
      html: `<pre style="font-family:monospace;white-space:pre-wrap;font-size:13px;line-height:1.5;">${esc(text)}</pre>`,
      replyTo: lead.email || undefined,
      attachments: attachments.map((a) => ({
        filename: a.filename,
        content: a.content,
        content_type: a.content_type,
      })),
    });
    if (sent) {
      sentAt = new Date().toISOString();
      const stampNote = `[Sent to ${to} at ${sentAt}${opts?.staffNote ? `: ${opts.staffNote.trim().slice(0, 180)}` : ''}]`;
      const combinedNotes = lead.admin_notes ? `${lead.admin_notes}\n${stampNote}` : stampNote;
      await env.DB.prepare(
        `UPDATE signup_leads
         SET firm_notified_at = ?,
             admin_notes = ?,
             updated_at = datetime('now')
         WHERE id = ?`
      )
        .bind(sentAt, combinedNotes.slice(0, 1000), lead.id)
        .run()
        .catch(() => {});
    }
  }

  return {
    sent,
    emailConfigured,
    to,
    subject,
    text,
    attachmentCount: attachments.length,
    sentAt,
  };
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
