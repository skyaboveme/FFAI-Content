#!/usr/bin/env node
/**
 * Multi-turn Red-Team Simulator for Hope (The Fullman Firm AI Intake Assistant).
 * Simulates realistic back-and-forth conversations with stressed, skeptical prospects
 * against POST /api/signup/chat (stateless — creates ZERO leads in D1/MyCase).
 *
 * Usage:
 *   node scripts/redteam-hope.mjs
 */

const ENDPOINT =
  process.env.HOPE_CHAT_URL ||
  'https://ffai-content.adam-263.workers.dev/api/signup/chat';

const CONVERSATIONS = [
  {
    title: 'Persona A: Skeptical Consumer Burned by Beyond Finance (Wrong-Firm -> DIY Objection -> Bad Credit Pay Later)',
    locale: 'en',
    turns: [
      "Hi, I'm trying to pay Hunt & Henriques on my $14,500 LVNV lawsuit, can I set up a payment plan with you guys?",
      "Oh okay sorry! Papers were handed to my wife 10 days ago. Honestly I already got burned by Beyond Finance, why shouldn't I just negotiate with LVNV myself?",
      "It's a personal credit card. Can I pay your fee in monthly payments if my credit isn't great?",
    ],
  },
  {
    title: 'Persona B: Panicked Out-of-State Bank Levy (Never Knew -> Lives in Texas -> Asks M2V Fee)',
    locale: 'en',
    turns: [
      'Wells Fargo just froze $18,000 in my checking account from a Northern California Collection Service judgment and I never knew I was sued!',
      'Wait, I live in Texas now, can you still help me with a California judgment? And how much do you charge for a Motion to Vacate?',
    ],
  },
  {
    title: 'Persona C: Business Owner Hit by Pre-Litigation MCA (ANDS + 15% Savings Bonus Clarification)',
    locale: 'en',
    turns: [
      'Kapitus Servicing is threatening my LLC over a $65,000 merchant cash advance, no lawsuit filed yet. Can you negotiate before they sue?',
      "Wait, does your 15% savings bonus mean you only save me 15%, and does 'buying time' mean I pay your fee over 12 months?",
    ],
  },
  {
    title: 'Persona D: Full Sales Script Pacing Walkthrough (Debt Buyer Lawsuit -> Permission -> Qualification -> Firm Intro -> Authority Moment -> Fee Framing -> Concern -> Contact)',
    locale: 'en',
    turns: [
      'I just got sued over an old credit card and I need help',
      "Sounds good, let's get started",
      'About $12,500',
      'Midland Credit Management',
      'They handed the legal papers to my spouse 6 days ago',
      'Personal debt',
      'Yes, walk me through how your attorneys handle cases like mine',
      'Yes, that makes sense. How does pricing work?',
      "I'm worried about affording a flat fee right now, how do monthly payments work?",
      "Okay that helps, I'm ready to see my exact quote",
    ],
  },
  {
    title: 'Persona E: Full Sales Script Pacing (Wage Garnishment -> Permission -> Paycheck Deduction Guard -> Never Knew -> Firm Intro -> M2V Solution Pitch -> Contact)',
    locale: 'en',
    turns: [
      'i got my wages garnished and I need help',
      'sure',
      'i dont know yet, just know they took 1000 our of my check',
      '7500',
      'midland credit',
      'no',
      'Yes, walk me through how your attorneys handle cases like mine',
      'Yes, that makes sense. What are the next steps?',
    ],
  },
];

for (const convo of CONVERSATIONS) {
  console.log('====================================================================');
  console.log(convo.title);
  console.log('====================================================================');
  let intake = {};
  const history = [];
  let fromStage;

  for (let i = 0; i < convo.turns.length; i++) {
    const userMsg = convo.turns[i];
    const resp = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userMsg,
        history,
        intake,
        locale: convo.locale,
        fromStage,
      }),
    });
    if (!resp.ok) {
      console.error(`HTTP ${resp.status}: ${await resp.text()}`);
      break;
    }
    const data = await resp.json();
    intake = { ...intake, ...(data.extracted || {}) };
    fromStage = data.stage;
    history.push({ role: 'user', content: userMsg });
    history.push({ role: 'assistant', content: data.reply });

    console.log(`\nTurn ${i + 1} Prospect: "${userMsg}"`);
    console.log(`Turn ${i + 1} Hope:     "${data.reply}"`);
    console.log(
      `         [stage=${data.stage} | hint=${data.serviceCodeHint || 'none'} | extracted=${JSON.stringify(data.extracted || {})}]`
    );
  }
  console.log('');
}
