import type { LeadRecord } from './types';
import { formatDateMMDDYYYY } from './pricing';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const INCLUDED_SERVICES_EN = [
  'Negotiate the best result available to save you as much money as we can.',
  'Protect Client from Default judgment by Responding to the Court.',
  'Advice and counseling by Attorney via telephone or email/message.',
  'Communication with opposing counsel.',
  'Demand information from the debt collector (Demand for Production of Documents, Form and Special Interrogatories, Request for Admissions, as needed).',
  "Prepare Client's responses to Discovery demands which the debt collector might send to Client.",
  'Deal with the judge for you (case management).',
  'Preparation for Trial if necessary (every case is different).',
  'We have got this handled! You can sit back and relax – but please respond when we reach out to you.',
];

const INCLUDED_SERVICES_ES = [
  'Negociar el mejor resultado disponible para ahorrarle la mayor cantidad de dinero posible.',
  'Proteger al Cliente contra un fallo por rebeldía (Default Judgment) respondiendo ante el Tribunal.',
  'Asesoría y orientación de un Abogado por teléfono o correo electrónico/mensaje.',
  'Comunicación directa con el abogado de la parte contraria.',
  'Exigir pruebas e información al cobrador de deudas (solicitudes de documentos, interrogatorios y admisiones, según sea necesario).',
  'Preparar las respuestas del Cliente a las solicitudes de descubrimiento que envíe el cobrador de deudas.',
  'Gestionar el caso ante el juez por usted (administración del caso).',
  'Preparación para juicio si fuera necesario (cada caso es diferente).',
  'Nosotros nos encargamos de todo; solo le pedimos responder cuando nos comuniquemos con usted.',
];

export function renderQuoteSummaryHtml(lead: LeadRecord): string {
  const isEs = lead.locale === 'es';
  const services = isEs ? INCLUDED_SERVICES_ES : INCLUDED_SERVICES_EN;
  const fullName = `${lead.first_name} ${lead.last_name}`.trim();
  const identityLabel =
    lead.debt_type.toLowerCase() === 'personal'
      ? isEs
        ? 'Personal'
        : 'Personal'
      : isEs
        ? 'Empresa / Negocio'
        : 'Company';
  const expiry = formatDateMMDDYYYY(lead.quote_expires_at);
  const amountFmt = Number(lead.debt_amount).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  return `<!DOCTYPE html>
<html lang="${isEs ? 'es' : 'en'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>The Fullman Firm — ${isEs ? 'Cotización' : 'Quote'} #${escapeHtml(lead.quote_number)}</title>
  <style>
    body { font-family: Georgia, "Times New Roman", serif; background: #f8fafc; color: #1e2430; margin: 0; padding: 24px; }
    .sheet { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 36px 40px; box-shadow: 0 8px 28px rgba(8,75,82,0.08); }
    .toolbar { max-width: 820px; margin: 0 auto 14px; display: flex; justify-content: flex-end; gap: 10px; }
    .btn { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 14px; font-weight: 600; border: none; border-radius: 8px; padding: 10px 18px; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; }
    .btn-print { background: #084b52; color: #fff; }
    .btn-pay { background: #d49438; color: #1b1f28; }
    .brand { text-align: center; border-bottom: 2px solid #084b52; padding-bottom: 16px; margin-bottom: 22px; }
    .brand-title { font-size: 24px; font-weight: 700; color: #084b52; letter-spacing: 0.04em; margin: 0; }
    .brand-sub { font-family: -apple-system, BlinkMacSystemFont, sans-serif; font-size: 13px; color: #64748b; margin-top: 4px; }
    .headline { text-align: center; font-size: 20px; color: #084b52; margin: 0 0 22px; font-weight: 600; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; font-size: 14px; line-height: 1.75; }
    .fee-box { margin: 24px auto 10px; max-width: 520px; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; }
    .fee-box table { width: 100%; border-collapse: collapse; }
    .fee-box th { background: #084b52; color: #fff; font-family: -apple-system, BlinkMacSystemFont, sans-serif; padding: 12px 18px; font-size: 15px; }
    .fee-box td { text-align: center; padding: 18px; border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; vertical-align: top; }
    .fee-box td:last-child { border-right: none; }
    .fee-amt { font-size: 28px; font-weight: 700; color: #084b52; }
    .fee-sub { font-family: -apple-system, BlinkMacSystemFont, sans-serif; font-size: 12px; color: #64748b; margin-top: 6px; }
    .caption { max-width: 560px; margin: 0 auto 24px; text-align: center; font-family: -apple-system, BlinkMacSystemFont, sans-serif; font-size: 12px; color: #64748b; }
    h3 { color: #084b52; margin: 22px 0 10px; font-size: 17px; }
    p, li { font-size: 14px; line-height: 1.65; color: #334155; }
    ul { padding-left: 0; list-style: none; }
    li { margin-bottom: 8px; padding-left: 24px; position: relative; }
    li::before { content: "✓"; position: absolute; left: 0; color: #047857; font-weight: 700; }
    .accept-box { margin-top: 26px; padding: 18px; background: #fef7ed; border: 1px solid rgba(212,148,56,0.45); border-radius: 10px; font-family: -apple-system, BlinkMacSystemFont, sans-serif; font-size: 13px; }
    .sig { font-family: Georgia, serif; font-size: 18px; font-style: italic; color: #084b52; margin-top: 8px; }
    .footer { margin-top: 28px; text-align: center; font-family: -apple-system, BlinkMacSystemFont, sans-serif; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 14px; }
    @media (max-width: 640px) { .grid { grid-template-columns: 1fr; } .sheet { padding: 22px 18px; } }
    @media print { body { background: #fff; padding: 0; } .toolbar { display: none; } .sheet { border: none; box-shadow: none; padding: 12px; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn btn-print" onclick="window.print()">${isEs ? 'Imprimir / Guardar PDF' : 'Print / Save PDF'}</button>
    ${lead.lawpay_url ? `<a class="btn btn-pay" href="${escapeHtml(lead.lawpay_url)}">${isEs ? 'Ir a LawPay para Pagar' : 'Proceed to LawPay Payment'} →</a>` : ''}
  </div>
  <div class="sheet">
    <div class="brand">
      <div class="brand-title">THE FULLMAN FIRM</div>
      <div class="brand-sub">California Consumer Debt Defense Attorneys · (877) 227-2872 · Santa Ana &amp; Elk Grove, CA</div>
    </div>
    <h1 class="headline">${
      isEs
        ? '¡Aquí está la mejor oferta que podemos ofrecer con la información proporcionada!'
        : 'Here is the best deal we can offer with the information you provided!'
    }</h1>

    <div class="grid">
      <div>
        <strong>${isEs ? 'Cotización #' : 'Quote #'}</strong> ${escapeHtml(lead.quote_number)}<br />
        <strong>${isEs ? 'Demandado:' : 'Defendant:'}</strong> ${escapeHtml(fullName)}<br />
        <strong>${isEs ? 'Deuda:' : 'Debt:'}</strong> $${escapeHtml(amountFmt)}
      </div>
      <div>
        <strong>${isEs ? 'Estado:' : 'State:'}</strong> ${escapeHtml(lead.lawsuit_state)}<br />
        <strong>${isEs ? 'Acreedor / Demandante:' : 'Plaintiff:'}</strong> ${escapeHtml(lead.creditor)}
      </div>
      <div>
        <strong>${isEs ? 'Vencimiento:' : 'Quote Expiration:'}</strong> ${escapeHtml(expiry)}<br />
        <strong>${isEs ? 'Tipo:' : 'Defendant Type:'}</strong> ${escapeHtml(identityLabel)}
      </div>
    </div>

    <div class="fee-box">
      <table>
        <tr>
          <th>${isEs ? 'Tarifa Fija' : 'Flat Fee'}</th>
          <th>${isEs ? 'Bono por Ahorro *' : 'Savings Bonus *'}</th>
        </tr>
        <tr>
          <td>
            <div class="fee-amt">$${Number(lead.flat_fee + lead.installment_fee).toLocaleString('en-US')}</div>
            <div class="fee-sub">${
              lead.court_fee > 0
                ? `${isEs ? '+ Costos judiciales de' : '+ Court fees of'} $${Number(lead.court_fee).toLocaleString('en-US')}`
                : isEs
                  ? 'Sin cargos adicionales de apertura'
                  : 'Flat representation fee'
            }</div>
          </td>
          <td>
            <div class="fee-amt">${Number(lead.savings_bonus_pct)}%</div>
            <div class="fee-sub">${isEs ? 'de lo que logremos ahorrarle.' : 'of whatever we save you.'}</div>
          </td>
        </tr>
      </table>
    </div>
    <p class="caption">
      * ${
        isEs
          ? 'El Bono por Ahorro es adicional a la tarifa fija y se calcula sobre la diferencia entre la deuda reclamada por el acreedor y el monto del acuerdo.'
          : 'Savings Bonus is in addition to the flat fee. It is based on the difference between the amount of debt claimed by the creditor and the settlement amount.'
      }
    </p>

    <h3>${isEs ? '¡Casi listo!' : 'Almost Done!'}</h3>
    <p>${
      isEs
        ? 'En la página segura de pago de LawPay podrá completar su inscripción pagando la <strong>tarifa fija por adelantado</strong> o eligiendo una de nuestras <strong>opciones flexibles de Pago Diferido (Pay Later)</strong>.'
        : "On the secure LawPay checkout page, you'll be able to complete your signup by choosing to <strong>pay the flat fee upfront</strong> or using one of our <strong>flexible Pay Later options</strong> — whichever works best for you."
    }</p>

    <h3>${isEs ? 'Servicios Incluidos:' : 'Included Services:'}</h3>
    <ul>
      ${services.map((s) => `<li>${escapeHtml(s)}</li>`).join('\n      ')}
    </ul>

    <div class="accept-box">
      ${
        lead.accepted_name && lead.accepted_at
          ? `<strong>${isEs ? 'Términos Aceptados Digitalmente' : 'Digital Terms Acceptance Recorded'}</strong>
             <div class="sig">I, ${escapeHtml(lead.accepted_name)}, AGREE TO ABOVE TERMS.</div>
             <div style="margin-top:6px;color:#475569;">Timestamp (UTC): ${escapeHtml(lead.accepted_at)} · Quote #${escapeHtml(lead.quote_number)}</div>`
          : `<div>${
              isEs
                ? 'Su inscripción quedará completa después de ingresar su nombre para aceptar los términos y completar el pago en LawPay.'
                : 'Your signup for services will be complete after you enter your full name to agree to these terms and pay the flat fee shown above.'
            }</div>`
      }
    </div>

    <div class="footer">
      The Fullman Firm, A Professional Corporation · 1851 E. First Street, Suite 900, Santa Ana, CA 92705 · (877) 227-2872
    </div>
  </div>
</body>
</html>`;
}
