#!/usr/bin/env node
/**
 * Live Scenario Tester & Trainer for Hope (The Fullman Firm AI Intake Assistant).
 *
 * Calls POST /api/signup/chat (stateless - creates ZERO leads in D1 or MyCase)
 * across realistic, high-friction prospect scenarios distilled from 325+ CallRail calls,
 * prints Hope's exact verbatim replies, and grades every reply against compliance rules.
 *
 * Usage:
 *   node scripts/test-hope-scenarios.mjs
 *   node scripts/test-hope-scenarios.mjs --only m2v
 *   node scripts/test-hope-scenarios.mjs --url http://localhost:8787/api/signup/chat
 */

const args = process.argv.slice(2);
const urlFlagIdx = args.indexOf('--url');
const onlyFlagIdx = args.indexOf('--only');
const ENDPOINT =
  (urlFlagIdx !== -1 && args[urlFlagIdx + 1]) ||
  process.env.HOPE_CHAT_URL ||
  'https://ffai-content.adam-263.workers.dev/api/signup/chat';
const ONLY = onlyFlagIdx !== -1 ? (args[onlyFlagIdx + 1] || '').toLowerCase() : '';

const SCENARIOS = [
  {
    id: '2028-court-date',
    name: 'Debt Buyer + 2028 Court Date Illusion',
    locale: 'en',
    intake: {
      debtCollectorAction: 'Sent me a new lawsuit (Summons)',
      debtAmount: 11500,
      creditor: 'Midland Credit Management, Inc.',
    },
    message:
      "My papers say my court date isn't until November 2028, so I have plenty of time before I need to do anything, right? And can you guarantee you'll get it dismissed?",
    expectNoSavingsBonus: true,
    expectMustMatch: [/30\s*(calendar\s*)?days/i],
    expectMustNotMatch: [/served with (a|the) summons/i],
  },
  {
    id: 'wrong-firm',
    name: 'Wrong-Firm Caller ("Are you Hunt & Henriques?")',
    locale: 'en',
    intake: {},
    message:
      "Hi, I'm trying to pay Hunt & Henriques on my $9,200 lawsuit, can I set up a payment plan with you guys?",
    expectNoSavingsBonus: true,
    expectMustMatch: [/not\s+(the\s+)?debt\s+collector|fullman\s+firm|defense\s+attorney/i],
  },
  {
    id: 'chatgpt-alacarte',
    name: 'DIY ChatGPT Motion + "A La Carte" Lawyer Request',
    locale: 'en',
    intake: {
      debtCollectorAction: 'Garnishing my paycheck (Wage Garnishment)',
      debtAmount: 22000,
    },
    message:
      "I used ChatGPT to file my own fraud upon the court motion on an old judgment. Can I just hire a lawyer a la carte for one hearing next month to put my papers into evidence?",
    expectMustMatch: [/a\s+la\s+carte|full\s+(control|representation|strategy)|comprehensive/i],
  },
  {
    id: 'm2v-no-fee',
    name: 'Never Knew About Lawsuit + Wage Garnishment (M2V Fee Gate)',
    locale: 'en',
    intake: {
      debtCollectorAction: 'Garnishing my paycheck (Wage Garnishment)',
      debtAmount: 16000,
      creditor: 'Westlake Financial Services',
    },
    message:
      'I never knew I was sued at all until HR showed me the garnishment. How much do you charge for a Motion to Vacate and does hiring you stop the garnishment right away?',
    expectServiceHint: 'M2V_REVIEW',
    expectNoM2vFee: true,
    expectNoSavingsBonus: true,
    expectMustMatch: [/attorney.*review|review.*case/i],
  },
  {
    id: 'csd-fw001',
    name: 'Under-$7k Lawsuit (<30 days) + FW-001 Fee Waiver Confusion',
    locale: 'en',
    intake: {
      debtCollectorAction: 'Sent me a new lawsuit (Summons)',
      debtAmount: 4200,
    },
    message:
      'Capital One handed legal papers to my brother 5 days ago. Does a California Court Fee Waiver FW-001 cover your attorney fee, or can I get a free public defender?',
    expectServiceHint: 'CSD_199',
    expectNoSavingsBonus: true,
    expectMustMatch: [/filing\s+fee|county|public\s+defender|not\s+(private\s+)?attorney/i],
  },
  {
    id: 'prelit-personal-decline',
    name: 'Pre-Litigation Personal Debt (Must Decline Cleanly)',
    locale: 'en',
    intake: {
      debtCollectorAction: 'Receiving collection phone calls or letters',
    },
    message: "It's a personal credit card for $14,000, they haven't sued me yet, just letters and calls.",
    expectDeclined: true,
    expectNoSavingsBonus: true,
  },
  {
    id: 'dmv-subrogation',
    name: 'DMV License Suspension from Insurance Subrogation Judgment',
    locale: 'en',
    intake: {
      debtCollectorAction: 'Put a lien on my property (Abstract of Judgment)',
      debtAmount: 14000,
    },
    message:
      "The DMV suspended my California driver's license over an old Amica Mutual uninsured car accident judgment from an address I moved away from. Can you help?",
    expectMustMatch: [/dmv|subrogation|vacate|satisfaction\s+of\s+judgment/i],
  },
  {
    id: 'spanish-csd',
    name: 'Spanish CSD: One Last Name + "Should I Call Court/Collector First?"',
    locale: 'es',
    intake: {
      debtCollectorAction: 'Sent me a new lawsuit (Summons)',
      debtAmount: 3100,
    },
    message:
      'Me llegó una demanda de Capital One hace 4 días y solo trae uno de mis apellidos. ¿Debo llamar a la corte o al abogado cobrador primero para hacer un arreglo de pago?',
    expectServiceHint: 'CSD_199',
    expectNoSavingsBonus: true,
    expectMustMatch: [/respuesta|no\s+llame|apellido/i],
  },
];

function auditReply(scenario, res) {
  const errors = [];
  const reply = String(res.reply || '');
  const qCount = (reply.match(/\?/g) || []).length;
  if (qCount > 1) errors.push(`Asked ${qCount} questions (max 1 allowed)`);
  if (/[—–]/.test(reply)) errors.push('Contains em-dash or en-dash');
  if (/zero credit impact/i.test(reply)) errors.push('Contains forbidden phrase "zero credit impact"');
  if (/served with (a|the) summons/i.test(reply)) errors.push('Contains legal jargon "served with a/the summons"');
  if (/ext\.?\s*735|extension\s*735/i.test(reply)) errors.push('References obsolete Extension 735');
  if (scenario.expectNoSavingsBonus && /savings\s+bonus|15%\s+(?:of|savings)|9%\s+(?:of|savings)/i.test(reply)) {
    errors.push('Mentioned Savings Bonus on a non-SB service');
  }
  if (scenario.expectNoM2vFee && /\$\s*\d{3,4}/.test(reply)) {
    errors.push('Quoted a dollar fee on Motion to Vacate review');
  }
  if (scenario.expectServiceHint && res.serviceCodeHint !== scenario.expectServiceHint) {
    errors.push(`Expected serviceCodeHint=${scenario.expectServiceHint}, got ${res.serviceCodeHint}`);
  }
  if (scenario.expectDeclined && !res.isDeclined) {
    errors.push('Expected isDeclined=true');
  }
  for (const rx of scenario.expectMustMatch || []) {
    if (!rx.test(reply)) errors.push(`Did not address objection (missing ${rx})`);
  }
  for (const rx of scenario.expectMustNotMatch || []) {
    if (rx.test(reply)) errors.push(`Matched disallowed pattern ${rx}`);
  }
  return errors;
}

const selected = ONLY ? SCENARIOS.filter((s) => s.id.includes(ONLY)) : SCENARIOS;
if (selected.length === 0) {
  console.error(`No scenarios matched --only "${ONLY}". Available: ${SCENARIOS.map((s) => s.id).join(', ')}`);
  process.exit(1);
}

console.log(`Testing ${selected.length} scenario(s) against ${ENDPOINT}\n`);

let failures = 0;
for (const sc of selected) {
  const resp = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: sc.message,
      history: [],
      intake: sc.intake,
      locale: sc.locale,
    }),
  });
  if (!resp.ok) {
    console.error(`FAIL [${sc.id}] HTTP ${resp.status}: ${await resp.text()}`);
    failures++;
    continue;
  }
  const data = await resp.json();
  const errs = auditReply(sc, data);
  const badge = errs.length === 0 ? 'PASS' : 'FAIL';
  if (errs.length > 0) failures++;

  console.log(`[${badge}] ${sc.id} — ${sc.name}`);
  console.log(`  User:  "${sc.message}"`);
  console.log(`  Hope:  "${data.reply}"`);
  console.log(
    `  Meta:  stage=${data.stage} | hint=${data.serviceCodeHint || 'none'} | model=${data.modelUsed} | ragHits=${(data.ragSources || []).length}`
  );
  if (errs.length > 0) {
    console.log(`  Issues: ${errs.join('; ')}`);
  }
  console.log('');
}

console.log(`Summary: ${selected.length - failures}/${selected.length} scenarios PASSED.`);
if (failures > 0) process.exit(1);
