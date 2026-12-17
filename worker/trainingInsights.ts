import type { Env } from './types';
import { ensureChatTables } from './chatLog';
import { callGeminiInteractionsJson } from './gemini';

export interface TrainingSuggestion {
  id: string;
  priority: 'high' | 'medium' | 'low';
  category: 'plaintiff' | 'dropoff' | 'objection' | 'fallback' | 'document' | 'knowledge';
  title: string;
  evidence: string;
  recommendedAction: string;
  sampleQuestions: string[];
  suggestedKnowledgeTitle?: string;
  suggestedKnowledgeContent?: string;
  count: number;
}

export interface TrainingInsightsReport {
  generatedAt: string;
  metrics: {
    totalSessions: number;
    totalTurns: number;
    avgTurnsPerSession: number;
    contactCaptureRatePct: number;
    quoteRatePct: number;
    docUploadRatePct: number;
    fallbackRatePct: number;
    spanishSessions: number;
    englishSessions: number;
    unknownPlaintiffCount: number;
    stuckTurnsCount: number;
    knowledgeChunksTotal: number;
    geminiConfigured: boolean;
  };
  funnel: Array<{
    stage: string;
    label: string;
    reachedCount: number;
    endedCount: number;
    pctOfSessions: number;
  }>;
  unrecognizedPlaintiffs: Array<{ name: string; count: number; latestAt: string }>;
  frequentQuestions: Array<{ theme: string; count: number; examples: string[] }>;
  suggestions: TrainingSuggestion[];
}

const STAGE_LABELS: Record<string, string> = {
  issue: '1. Situation Selected',
  california: '2. California Check',
  askName: '3. Name Entry',
  askPhone: '4. Phone Number',
  askEmail: '5. Email Address',
  amount: '6. Debt Amount',
  docUpload: '7. Optional Doc Upload',
  creditor: '8. Plaintiff / Creditor',
  papers: '9. Service Date / Notice',
  debtType: '10. Personal vs. Business',
  feeFraming: '11. Flat Fee Presented',
  contactInfo: '11. Contact / Review',
  readyForQuote: '12. Qualified & Ready',
  unknownPlaintiffReview: 'Stop: Unrecognized Plaintiff',
  attorneyReviewM2v: 'Review: Motion to Vacate',
  staffReviewCsdBoundary: 'Review: <$7k 30-Day Boundary',
  declinedCsdLate: 'Referral: CollectionDefense.com',
  declinedPreLitPersonal: 'Declined: Pre-Lit Personal',
  outsideCalifornia: 'Declined: Outside California',
};

const QUESTION_THEMES: Array<{ key: string; label: string; regex: RegExp; tip: string }> = [
  {
    key: 'fees_payment',
    label: 'Flat Fee, Payment Plans & Pay Later',
    regex: /\b(cost|fee|price|much|payment plan|monthly|pay later|afford|bonus|percent|%|cuanto|cuesta|tarifa|pago)\b/i,
    tip: 'Reinforce exact flat-fee transparency ($1,295+ flat fee, Pay Later monthly options, and win-win Savings Bonus math only on ANJS/ANDS).',
  },
  {
    key: 'garnishment_levy',
    label: 'Stopping Wage Garnishment or Bank Levy',
    regex: /\b(garnish|paycheck|levy|bank account|frozen|exempt|embargo|sueldo|cheque|cuenta)\b/i,
    tip: 'Clarify realistic timelines for Claim of Exemption and judgment defense without implying hiring stops a garnishment overnight.',
  },
  {
    key: 'dismissal_outcome',
    label: 'Dismissal Chances & Settlement Results',
    regex: /\b(dismiss|win|beat|settle|reduce|how much.*save|guarantee|chance|ganar|desestim|acuerdo)\b/i,
    tip: 'Emphasize chain-of-title challenges and attorney negotiation leverage while avoiding any guarantee of dismissal or fixed settlement percentages.',
  },
  {
    key: 'deadline_court',
    label: '30-Day Deadline, Court Dates & Default',
    regex: /\b(deadline|30 days|court date|hearing|trial|default|summons|served|fecha|corte|plazo|30 d[ií]as)\b/i,
    tip: 'Highlight the urgency of responding within California’s 30-day window and explain that attorneys handle court filings and appearances.',
  },
  {
    key: 'credit_bankruptcy',
    label: 'Credit Score Impact & Bankruptcy Comparison',
    regex: /\b(credit|score|report|bankruptcy|chapter 7|chapter 13|cr[eé]dito|bancarrota|quiebra)\b/i,
    tip: 'Remind the bot never to claim "zero credit impact" and clearly explain that The Fullman Firm does not file bankruptcy.',
  },
  {
    key: 'trust_firm',
    label: 'Firm Credentials, Attorneys & Process',
    regex: /\b(real|legit|lawyer|attorney|reviews|how does it work|who are you|abogado|rese[nñ]as|funciona)\b/i,
    tip: 'Surface The Fullman Firm’s California State Bar attorneys (Adam Fullman, Christopher Peters, Sam Dehbozorgi), 20+ years since 2005, and 558+ 5-star reviews.',
  },
];

export async function buildTrainingInsightsReport(env: Env): Promise<TrainingInsightsReport> {
  await ensureChatTables(env);

  const summaryRow = await env.DB.prepare(
    `SELECT
       COUNT(*) AS totalSessions,
       COALESCE(SUM(reached_contact), 0) AS reachedContact,
       COALESCE(SUM(reached_quote), 0) AS reachedQuote,
       COALESCE(SUM(had_document), 0) AS docUploadSessions,
       COALESCE(SUM(turns_count), 0) AS totalTurns,
       COALESCE(SUM(fallback_turns), 0) AS fallbackTurns,
       COALESCE(SUM(CASE WHEN locale = 'es' THEN 1 ELSE 0 END), 0) AS spanishSessions,
       COALESCE(SUM(CASE WHEN locale != 'es' THEN 1 ELSE 0 END), 0) AS englishSessions
     FROM chat_sessions`
  ).first<Record<string, number>>();

  const totalSessions = Number(summaryRow?.totalSessions ?? 0);
  const totalTurns = Number(summaryRow?.totalTurns ?? 0);
  const reachedContact = Number(summaryRow?.reachedContact ?? 0);
  const reachedQuote = Number(summaryRow?.reachedQuote ?? 0);
  const docUploadSessions = Number(summaryRow?.docUploadSessions ?? 0);
  const fallbackTurns = Number(summaryRow?.fallbackTurns ?? 0);
  const spanishSessions = Number(summaryRow?.spanishSessions ?? 0);
  const englishSessions = Number(summaryRow?.englishSessions ?? 0);

  // Drop-off by last_stage and reach by furthest_stage
  const endStageRows = await env.DB.prepare(
    `SELECT last_stage AS stage, COUNT(*) AS count
     FROM chat_sessions
     GROUP BY last_stage
     ORDER BY count DESC`
  ).all<{ stage: string; count: number }>();

  const furthestRows = await env.DB.prepare(
    `SELECT furthest_stage AS stage, COUNT(*) AS count
     FROM chat_sessions
     GROUP BY furthest_stage`
  ).all<{ stage: string; count: number }>();

  const endedMap = new Map<string, number>();
  for (const r of endStageRows.results ?? []) {
    if (r.stage) endedMap.set(r.stage, Number(r.count || 0));
  }
  const furthestMap = new Map<string, number>();
  for (const r of furthestRows.results ?? []) {
    if (r.stage) furthestMap.set(r.stage, Number(r.count || 0));
  }

  const orderedStages = [
    'issue',
    'california',
    'askName',
    'askPhone',
    'askEmail',
    'amount',
    'docUpload',
    'creditor',
    'papers',
    'debtType',
    'readyForQuote',
    'unknownPlaintiffReview',
    'attorneyReviewM2v',
    'declinedCsdLate',
    'outsideCalifornia',
  ];
  const funnelStagesSet = new Set<string>([...orderedStages, ...endedMap.keys()]);
  const funnel = Array.from(funnelStagesSet)
    .map((stage) => {
      const endedCount = endedMap.get(stage) ?? 0;
      const reachedCount = Math.max(endedCount, furthestMap.get(stage) ?? 0);
      return {
        stage,
        label: STAGE_LABELS[stage] || stage,
        reachedCount,
        endedCount,
        pctOfSessions: totalSessions > 0 ? Math.round((endedCount / totalSessions) * 100) : 0,
      };
    })
    .filter((f) => f.endedCount > 0 || f.reachedCount > 0);

  // Unrecognized plaintiffs from signup_leads + chat_sessions
  const unknownLeadRows = await env.DB.prepare(
    `SELECT creditor AS name, COUNT(*) AS count, MAX(created_at) AS latestAt
     FROM signup_leads
     WHERE (review_flag = 'unknown_plaintiff' OR disqualification_reason = 'unknown_plaintiff')
       AND creditor IS NOT NULL AND TRIM(creditor) != ''
     GROUP BY LOWER(TRIM(creditor))
     ORDER BY count DESC, latestAt DESC
     LIMIT 20`
  )
    .all<{ name: string; count: number; latestAt: string }>()
    .catch(() => ({ results: [] as Array<{ name: string; count: number; latestAt: string }> }));

  const unknownChatRows = await env.DB.prepare(
    `SELECT creditor AS name, COUNT(*) AS count, MAX(updated_at) AS latestAt
     FROM chat_sessions
     WHERE last_stage = 'unknownPlaintiffReview'
       AND creditor IS NOT NULL AND TRIM(creditor) != ''
     GROUP BY LOWER(TRIM(creditor))
     ORDER BY count DESC, latestAt DESC
     LIMIT 20`
  )
    .all<{ name: string; count: number; latestAt: string }>()
    .catch(() => ({ results: [] as Array<{ name: string; count: number; latestAt: string }> }));

  const plaintiffMap = new Map<string, { name: string; count: number; latestAt: string }>();
  for (const row of [...(unknownLeadRows.results ?? []), ...(unknownChatRows.results ?? [])]) {
    const key = String(row.name || '').trim().toLowerCase();
    if (!key) continue;
    const prev = plaintiffMap.get(key);
    if (!prev) {
      plaintiffMap.set(key, {
        name: String(row.name).trim(),
        count: Number(row.count || 1),
        latestAt: String(row.latestAt || ''),
      });
    } else {
      prev.count += Number(row.count || 1);
      if (row.latestAt && row.latestAt > prev.latestAt) prev.latestAt = String(row.latestAt);
    }
  }
  const unrecognizedPlaintiffs = Array.from(plaintiffMap.values()).sort((a, b) => b.count - a.count);

  // Recent visitor turns for stuck turns, fallbacks, and recurring questions
  const recentTurnsRes = await env.DB.prepare(
    `SELECT stage_before, stage_after, user_message, assistant_reply, model_used, had_document, created_at
     FROM chat_turns
     ORDER BY id DESC
     LIMIT 350`
  ).all<{
    stage_before: string | null;
    stage_after: string | null;
    user_message: string;
    assistant_reply: string;
    model_used: string | null;
    had_document: number;
    created_at: string;
  }>();
  const recentTurns = recentTurnsRes.results ?? [];

  let stuckTurnsCount = 0;
  const stuckByStage = new Map<string, string[]>();
  const fallbackMessages: string[] = [];
  const themeCounts = new Map<string, { label: string; tip: string; count: number; examples: string[] }>();

  for (const turn of recentTurns) {
    const msg = String(turn.user_message || '').trim();
    if (!msg || msg.startsWith('[Uploaded court document:')) continue;

    const isStuck =
      Boolean(turn.stage_before && turn.stage_after && turn.stage_before === turn.stage_after) &&
      !['readyForQuote', 'unknownPlaintiffReview', 'outsideCalifornia'].includes(turn.stage_after || '');

    if (isStuck) {
      stuckTurnsCount++;
      const st = turn.stage_before || 'unknown';
      const arr = stuckByStage.get(st) ?? [];
      if (arr.length < 4 && !arr.includes(msg)) arr.push(msg.slice(0, 140));
      stuckByStage.set(st, arr);
    }

    if (String(turn.model_used || '').toLowerCase().includes('fallback')) {
      if (fallbackMessages.length < 5 && !fallbackMessages.includes(msg)) {
        fallbackMessages.push(msg.slice(0, 140));
      }
    }

    const looksLikeQuestion = msg.includes('?') || msg.length >= 28;
    if (looksLikeQuestion) {
      for (const theme of QUESTION_THEMES) {
        if (theme.regex.test(msg)) {
          const cur = themeCounts.get(theme.key) ?? {
            label: theme.label,
            tip: theme.tip,
            count: 0,
            examples: [],
          };
          cur.count++;
          if (cur.examples.length < 4 && !cur.examples.includes(msg)) {
            cur.examples.push(msg.slice(0, 140));
          }
          themeCounts.set(theme.key, cur);
        }
      }
    }
  }

  const frequentQuestions = Array.from(themeCounts.values())
    .sort((a, b) => b.count - a.count)
    .map((t) => ({ theme: t.label, count: t.count, examples: t.examples }));

  // Check current knowledge chunks count
  const kbRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM knowledge_chunks`)
    .first<{ cnt: number }>()
    .catch(() => null);
  const knowledgeChunksTotal = Number(kbRow?.cnt ?? 0);

  // Build prioritized Suggested Trainings
  const suggestions: TrainingSuggestion[] = [];

  // 1. Unrecognized plaintiffs encountered
  if (unrecognizedPlaintiffs.length > 0) {
    const topNames = unrecognizedPlaintiffs.slice(0, 5).map((p) => `${p.name} (${p.count}x)`);
    suggestions.push({
      id: 'unknown_plaintiffs',
      priority: 'high',
      category: 'plaintiff',
      title: `Review ${unrecognizedPlaintiffs.length} Unrecognized Plaintiff${unrecognizedPlaintiffs.length === 1 ? '' : 's'}`,
      evidence: `Prospects entered plaintiff names not currently in the approved auto-quote list: ${topNames.join(', ')}.`,
      recommendedAction:
        'Decide whether any of these recurring creditors/law firms should be added to the approved creditor list, or add a firm-specific Q&A chunk explaining how The Fullman Firm handles them.',
      sampleQuestions: unrecognizedPlaintiffs.slice(0, 5).map((p) => `Plaintiff entered: "${p.name}" (${p.count} time${p.count === 1 ? '' : 's'})`),
      suggestedKnowledgeTitle: `Handling ${unrecognizedPlaintiffs[0].name} Cases`,
      suggestedKnowledgeContent: `When a California prospect is sued or contacted by ${unrecognizedPlaintiffs[0].name}, explain our defense process clearly and route to intake staff for attorney confirmation.`,
      count: unrecognizedPlaintiffs.reduce((sum, p) => sum + p.count, 0),
    });
  }

  // 2. Highest non-terminal drop-off stage
  const nonTerminalDropoffs = Array.from(endedMap.entries())
    .filter(
      ([st]) =>
        ![
          'readyForQuote',
          'unknownPlaintiffReview',
          'attorneyReviewM2v',
          'staffReviewCsdBoundary',
          'declinedCsdLate',
          'declinedPreLitPersonal',
          'outsideCalifornia',
        ].includes(st)
    )
    .sort((a, b) => b[1] - a[1]);

  if (nonTerminalDropoffs.length > 0) {
    const [topStage, topCount] = nonTerminalDropoffs[0];
    const pct = totalSessions > 0 ? Math.round((topCount / totalSessions) * 100) : 0;
    const stageLabel = STAGE_LABELS[topStage] || topStage;
    const sampleStuck = stuckByStage.get(topStage) ?? [];
    suggestions.push({
      id: `dropoff_${topStage}`,
      priority: pct >= 25 || topCount >= 3 ? 'high' : 'medium',
      category: 'dropoff',
      title: `Reduce Drop-Off at "${stageLabel}" (${topCount} session${topCount === 1 ? '' : 's'}, ${pct}%)`,
      evidence: `More visitors stopped at ${stageLabel} than any other active intake step.`,
      recommendedAction:
        topStage === 'askPhone' || topStage === 'askEmail'
          ? 'Add a brief reassurance about confidentiality and zero spam right before asking for phone/email, or test why prospects hesitated in the transcripts below.'
          : topStage === 'creditor'
            ? 'Review typed plaintiff names in transcripts to see if additional aliases or abbreviations should be added to live autocomplete.'
            : topStage === 'docUpload'
              ? 'Check whether visitors feel stuck on document upload and ensure the "Continue without documents" path stays prominent.'
              : `Inspect the transcripts ending at ${stageLabel} to tighten the prompt wording or add clearer examples.`,
      sampleQuestions: sampleStuck,
      count: topCount,
    });
  }

  // 3. Repeated visitor questions / objection themes
  for (const [key, item] of Array.from(themeCounts.entries()).sort((a, b) => b[1].count - a[1].count).slice(0, 3)) {
    if (item.count < 1) continue;
    suggestions.push({
      id: `theme_${key}`,
      priority: item.count >= 4 ? 'high' : 'medium',
      category: 'objection',
      title: `Strengthen Bot Answers for "${item.label}" (${item.count} mention${item.count === 1 ? '' : 's'})`,
      evidence: `Visitors repeatedly brought up ${item.label.toLowerCase()} during intake chats.`,
      recommendedAction: item.tip,
      sampleQuestions: item.examples,
      suggestedKnowledgeTitle: `FAQ Training: ${item.label}`,
      suggestedKnowledgeContent: `${item.tip}\n\nCommon visitor questions observed:\n- ${item.examples.join('\n- ')}`,
      count: item.count,
    });
  }

  // 4. Fallback rate warning
  const fallbackRatePct = totalTurns > 0 ? Math.round((fallbackTurns / totalTurns) * 100) : 0;
  if (fallbackTurns > 0 && fallbackRatePct >= 10) {
    suggestions.push({
      id: 'fallback_turns',
      priority: fallbackRatePct >= 25 ? 'high' : 'medium',
      category: 'fallback',
      title: `Lower AI Fallback Rate (${fallbackRatePct}% · ${fallbackTurns}/${totalTurns} turns)`,
      evidence: `The bot fell back to scripted replies on ${fallbackTurns} turn${fallbackTurns === 1 ? '' : 's'}.`,
      recommendedAction:
        'Verify GEMINI_API_KEY quota/status in Cloudflare Workers and add targeted knowledge chunks for the visitor questions below.',
      sampleQuestions: fallbackMessages,
      count: fallbackTurns,
    });
  }

  // 5. Stuck turns (visitors repeating / confused on a step)
  if (stuckTurnsCount >= 2) {
    const worstStuck = Array.from(stuckByStage.entries()).sort((a, b) => b[1].length - a[1].length)[0];
    if (worstStuck) {
      suggestions.push({
        id: `stuck_${worstStuck[0]}`,
        priority: 'medium',
        category: 'dropoff',
        title: `Clarify Input Parsing on "${STAGE_LABELS[worstStuck[0]] || worstStuck[0]}"`,
        evidence: `${stuckTurnsCount} chat turns stayed on the same intake stage after a visitor replied.`,
        recommendedAction:
          'Inspect how visitors phrased their replies on this step and expand extraction rules or prompt examples so one message advances cleanly.',
        sampleQuestions: worstStuck[1],
        count: stuckTurnsCount,
      });
    }
  }

  // 6. Baseline proactive recommendation when traffic is still fresh
  if (suggestions.length === 0) {
    suggestions.push({
      id: 'baseline_ready',
      priority: 'low',
      category: 'knowledge',
      title: 'Bot Training Queue Is Clean — Ready for Live Traffic',
      evidence:
        totalSessions === 0
          ? 'No chat drop-offs, unrecognized plaintiffs, or unanswered objections have been logged yet.'
          : `${totalSessions} chat session${totalSessions === 1 ? '' : 's'} analyzed with no high-friction bottlenecks detected yet.`,
      recommendedAction:
        'As live prospects chat on fullmanfirm.ai, this panel will automatically surface recurring objections, unrecognized plaintiffs, and drop-off points — and let you publish new Q&A rules straight to the bot knowledge base.',
      sampleQuestions: [],
      count: 0,
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    metrics: {
      totalSessions,
      totalTurns,
      avgTurnsPerSession: totalSessions > 0 ? Math.round((totalTurns / totalSessions) * 10) / 10 : 0,
      contactCaptureRatePct: totalSessions > 0 ? Math.round((reachedContact / totalSessions) * 100) : 0,
      quoteRatePct: totalSessions > 0 ? Math.round((reachedQuote / totalSessions) * 100) : 0,
      docUploadRatePct: totalSessions > 0 ? Math.round((docUploadSessions / totalSessions) * 100) : 0,
      fallbackRatePct,
      spanishSessions,
      englishSessions,
      unknownPlaintiffCount: unrecognizedPlaintiffs.reduce((sum, p) => sum + p.count, 0),
      stuckTurnsCount,
      knowledgeChunksTotal,
      geminiConfigured: Boolean((env.GEMINI_API_KEY || '').trim()),
    },
    funnel,
    unrecognizedPlaintiffs,
    frequentQuestions,
    suggestions,
  };
}

export async function generateAiTrainingSuggestions(env: Env): Promise<{
  ok: boolean;
  modelUsed: string;
  recommendations: Array<{
    title: string;
    priority: 'high' | 'medium' | 'low';
    issueObserved: string;
    suggestedScriptOrRule: string;
    knowledgeTitle: string;
    knowledgeBody: string;
  }>;
  error?: string;
}> {
  await ensureChatTables(env);
  const turnsRes = await env.DB.prepare(
    `SELECT session_id, stage_before, stage_after, user_message, assistant_reply, model_used
     FROM chat_turns
     ORDER BY id DESC
     LIMIT 60`
  ).all<{
    session_id: string;
    stage_before: string | null;
    stage_after: string | null;
    user_message: string;
    assistant_reply: string;
    model_used: string | null;
  }>();

  const turns = turnsRes.results ?? [];
  if (turns.length === 0) {
    return {
      ok: false,
      modelUsed: 'none',
      recommendations: [],
      error: 'No chat turns recorded yet to analyze. Run a few chats on the site first.',
    };
  }

  const transcriptSample = turns
    .slice(0, 45)
    .reverse()
    .map(
      (t, i) =>
        `#${i + 1} [${t.stage_before || '?'} -> ${t.stage_after || '?'}] Visitor: "${String(t.user_message).slice(0, 180)}" | Bot: "${String(t.assistant_reply).slice(0, 180)}"`
    )
    .join('\n');

  const systemInstruction = [
    'You are an intake conversion & legal-compliance QA coach auditing live transcripts for The Fullman Firm AI Intake Bot (California debt defense law firm).',
    'Review the anonymized recent chat turns and produce 3 to 5 specific, actionable training recommendations to improve conversion, clarity, objection handling, or plaintiff coverage.',
    'STRICT FIRM RULES TO ENFORCE: Never use "quote" or "upfront" language (use "Flat fee"), never say "served with a summons" (use "handed legal papers"), never claim "zero credit impact", never guarantee dismissal, never quote Motion to Vacate fees prior to attorney review, never claim fake human feelings.',
    'Return ONLY valid JSON: { "recommendations": [ { "title": string, "priority": "high"|"medium"|"low", "issueObserved": string, "suggestedScriptOrRule": string, "knowledgeTitle": string, "knowledgeBody": string } ] }',
  ].join('\n');

  const parsed = await callGeminiInteractionsJson<{
    recommendations?: Array<{
      title?: string;
      priority?: string;
      issueObserved?: string;
      suggestedScriptOrRule?: string;
      knowledgeTitle?: string;
      knowledgeBody?: string;
    }>;
  }>(env, {
    systemInstruction,
    userPrompt: `Recent anonymized chat turns:\n${transcriptSample}`,
    maxOutputTokens: 1100,
    temperature: 0.25,
    timeoutMs: 12000,
  });

  if (!parsed || !Array.isArray(parsed.data?.recommendations)) {
    return {
      ok: false,
      modelUsed: parsed?.modelUsed || 'unavailable',
      recommendations: [],
      error: 'Gemini synthesis is currently unavailable. Check GEMINI_API_KEY or review the automatic metrics suggestions above.',
    };
  }

  const clean = parsed.data.recommendations
    .filter((r) => r && r.title && r.suggestedScriptOrRule)
    .slice(0, 5)
    .map((r) => ({
      title: String(r.title).trim().slice(0, 140),
      priority: (r.priority === 'high' || r.priority === 'low' ? r.priority : 'medium') as 'high' | 'medium' | 'low',
      issueObserved: String(r.issueObserved || '').trim().slice(0, 400),
      suggestedScriptOrRule: String(r.suggestedScriptOrRule).trim().slice(0, 500),
      knowledgeTitle: String(r.knowledgeTitle || r.title).trim().slice(0, 120),
      knowledgeBody: String(r.knowledgeBody || r.suggestedScriptOrRule).trim().slice(0, 900),
    }));

  return {
    ok: true,
    modelUsed: parsed.modelUsed,
    recommendations: clean,
  };
}
