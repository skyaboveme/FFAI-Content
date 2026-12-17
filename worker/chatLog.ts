import type { Env, Locale, SignupIntake } from './types';
import type { ConversationStage } from './ai';

const STAGE_RANK: Record<string, number> = {
  issue: 1,
  permission: 2,
  california: 3,
  askName: 4,
  askPhone: 5,
  askEmail: 6,
  debtType: 7,
  amount: 8,
  docUpload: 9,
  creditor: 10,
  papers: 11,
  firmIntro: 12,
  solutionPitch: 12,
  feeFraming: 13,
  contactInfo: 13,
  readyForQuote: 14,
  unknownPlaintiffReview: 14,
  staffReviewCsdBoundary: 14,
  attorneyReviewM2v: 14,
  outsideCalifornia: 3,
  declinedCsdLate: 11,
  declinedPreLitPersonal: 7,
};

let tablesReady = false;

export async function ensureChatTables(env: Env): Promise<void> {
  if (tablesReady || !env.DB) return;
  try {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS chat_sessions (
        session_id TEXT PRIMARY KEY,
        locale TEXT NOT NULL DEFAULT 'en',
        source_page TEXT,
        first_stage TEXT NOT NULL DEFAULT 'issue',
        last_stage TEXT NOT NULL DEFAULT 'issue',
        furthest_stage TEXT NOT NULL DEFAULT 'issue',
        furthest_rank INTEGER NOT NULL DEFAULT 0,
        service_code_hint TEXT,
        debt_collector_action TEXT,
        debt_amount REAL,
        creditor TEXT,
        outside_california INTEGER NOT NULL DEFAULT 0,
        is_declined INTEGER NOT NULL DEFAULT 0,
        reached_contact INTEGER NOT NULL DEFAULT 0,
        reached_quote INTEGER NOT NULL DEFAULT 0,
        had_document INTEGER NOT NULL DEFAULT 0,
        lead_id TEXT,
        turns_count INTEGER NOT NULL DEFAULT 0,
        fallback_turns INTEGER NOT NULL DEFAULT 0,
        model_last_used TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ).run();

    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS chat_turns (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        turn_index INTEGER NOT NULL,
        stage_before TEXT,
        stage_after TEXT,
        user_message TEXT NOT NULL,
        assistant_reply TEXT NOT NULL,
        model_used TEXT,
        extracted_keys TEXT,
        had_document INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ).run();

    await env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_chat_sessions_updated ON chat_sessions(updated_at DESC)`
    ).run();
    await env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_chat_turns_session ON chat_turns(session_id, turn_index)`
    ).run();
    tablesReady = true;
  } catch (err) {
    console.error(JSON.stringify({ event: 'chat_tables_init_error', error: String(err) }));
  }
}

/**
 * Redact high-sensitivity financial identifiers (SSNs, card numbers) before storing chat logs.
 */
export function redactSensitiveText(raw: string): string {
  return String(raw || '')
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN-REDACTED]')
    .replace(/\b(?:\d[ -]*?){13,19}\b/g, '[CARD-REDACTED]')
    .slice(0, 2000);
}

export async function recordChatTurn(
  env: Env,
  params: {
    sessionId: string;
    locale: Locale;
    sourcePage?: string | null;
    stageBefore: ConversationStage | string;
    stageAfter: ConversationStage | string;
    userMessage: string;
    assistantReply: string;
    modelUsed: string;
    serviceCodeHint?: string | null;
    intake: SignupIntake;
    extractedKeys: string[];
    outsideCalifornia: boolean;
    isDeclined: boolean;
    readyForQuote: boolean;
    hadDocument?: boolean;
  }
): Promise<void> {
  if (!env.DB || !params.sessionId) return;
  try {
    await ensureChatTables(env);

    const sid = params.sessionId.trim().slice(0, 80);
    const rank = STAGE_RANK[params.stageAfter] ?? 0;
    const isFallback = params.modelUsed === 'fallback' ? 1 : 0;
    const reachedContact = params.stageAfter === 'contactInfo' || params.readyForQuote ? 1 : 0;
    const reachedQuote = params.readyForQuote ? 1 : 0;
    const hadDoc = params.hadDocument ? 1 : 0;
    const amt =
      typeof params.intake.debtAmount === 'number' && Number.isFinite(params.intake.debtAmount) && params.intake.debtAmount > 0
        ? params.intake.debtAmount
        : null;
    const action = (params.intake.debtCollectorAction || '').trim().slice(0, 140) || null;
    const creditor = (params.intake.creditor || '').trim().slice(0, 140) || null;
    const sourcePage = params.sourcePage ? params.sourcePage.trim().slice(0, 240) : null;

    const existing = await env.DB.prepare(
      `SELECT turns_count, furthest_rank FROM chat_sessions WHERE session_id = ?`
    )
      .bind(sid)
      .first<{ turns_count: number; furthest_rank: number }>();

    const nextTurnIndex = (existing?.turns_count ?? 0) + 1;

    if (!existing) {
      await env.DB.prepare(
        `INSERT INTO chat_sessions (
          session_id, locale, source_page, first_stage, last_stage, furthest_stage, furthest_rank,
          service_code_hint, debt_collector_action, debt_amount, creditor,
          outside_california, is_declined, reached_contact, reached_quote, had_document,
          turns_count, fallback_turns, model_last_used
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      )
        .bind(
          sid,
          params.locale,
          sourcePage,
          params.stageBefore,
          params.stageAfter,
          params.stageAfter,
          rank,
          params.serviceCodeHint ?? null,
          action,
          amt,
          creditor,
          params.outsideCalifornia ? 1 : 0,
          params.isDeclined ? 1 : 0,
          reachedContact,
          reachedQuote,
          hadDoc,
          isFallback,
          params.modelUsed
        )
        .run();
    } else {
      const updateFurthest = rank >= (existing.furthest_rank ?? 0);
      await env.DB.prepare(
        `UPDATE chat_sessions
         SET locale = ?,
             source_page = COALESCE(source_page, ?),
             last_stage = ?,
             furthest_stage = CASE WHEN ? = 1 THEN ? ELSE furthest_stage END,
             furthest_rank = CASE WHEN ? = 1 THEN ? ELSE furthest_rank END,
             service_code_hint = COALESCE(?, service_code_hint),
             debt_collector_action = COALESCE(?, debt_collector_action),
             debt_amount = COALESCE(?, debt_amount),
             creditor = COALESCE(?, creditor),
             outside_california = MAX(outside_california, ?),
             is_declined = MAX(is_declined, ?),
             reached_contact = MAX(reached_contact, ?),
             reached_quote = MAX(reached_quote, ?),
             had_document = MAX(had_document, ?),
             turns_count = turns_count + 1,
             fallback_turns = fallback_turns + ?,
             model_last_used = ?,
             updated_at = datetime('now')
         WHERE session_id = ?`
      )
        .bind(
          params.locale,
          sourcePage,
          params.stageAfter,
          updateFurthest ? 1 : 0,
          params.stageAfter,
          updateFurthest ? 1 : 0,
          rank,
          params.serviceCodeHint ?? null,
          action,
          amt,
          creditor,
          params.outsideCalifornia ? 1 : 0,
          params.isDeclined ? 1 : 0,
          reachedContact,
          reachedQuote,
          hadDoc,
          isFallback,
          params.modelUsed,
          sid
        )
        .run();
    }

    await env.DB.prepare(
      `INSERT INTO chat_turns (
        session_id, turn_index, stage_before, stage_after,
        user_message, assistant_reply, model_used, extracted_keys, had_document
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        sid,
        nextTurnIndex,
        params.stageBefore,
        params.stageAfter,
        redactSensitiveText(params.userMessage),
        redactSensitiveText(params.assistantReply),
        params.modelUsed,
        params.extractedKeys.join(','),
        hadDoc
      )
      .run();
  } catch (err) {
    console.error(JSON.stringify({ event: 'record_chat_turn_error', error: String(err) }));
  }
}

export async function getChatAnalytics(
  env: Env,
  opts?: { limit?: number; stageFilter?: string }
): Promise<{
  summary: {
    totalSessions: number;
    reachedContact: number;
    reachedQuote: number;
    declinedCount: number;
    outsideCaCount: number;
    docUploadSessions: number;
    totalTurns: number;
    fallbackTurns: number;
    geminiConfigured: boolean;
  };
  dropOffByStage: Array<{ stage: string; count: number }>;
  modelBreakdown: Array<{ model: string; turns: number }>;
  sessions: Array<Record<string, unknown>>;
}> {
  await ensureChatTables(env);
  const limit = Math.min(200, Math.max(10, Number(opts?.limit || 80)));
  const stageFilter = (opts?.stageFilter || '').trim();

  const summaryRow = await env.DB.prepare(
    `SELECT
       COUNT(*) AS totalSessions,
       COALESCE(SUM(reached_contact), 0) AS reachedContact,
       COALESCE(SUM(reached_quote), 0) AS reachedQuote,
       COALESCE(SUM(is_declined), 0) AS declinedCount,
       COALESCE(SUM(outside_california), 0) AS outsideCaCount,
       COALESCE(SUM(had_document), 0) AS docUploadSessions,
       COALESCE(SUM(turns_count), 0) AS totalTurns,
       COALESCE(SUM(fallback_turns), 0) AS fallbackTurns
     FROM chat_sessions`
  ).first<Record<string, number>>();

  const dropOffRows = await env.DB.prepare(
    `SELECT last_stage AS stage, COUNT(*) AS count
     FROM chat_sessions
     GROUP BY last_stage
     ORDER BY count DESC`
  ).all<{ stage: string; count: number }>();

  const modelRows = await env.DB.prepare(
    `SELECT COALESCE(model_used, 'unknown') AS model, COUNT(*) AS turns
     FROM chat_turns
     GROUP BY model_used
     ORDER BY turns DESC`
  ).all<{ model: string; turns: number }>();

  const sessionsRes = stageFilter
    ? await env.DB.prepare(
        `SELECT * FROM chat_sessions WHERE last_stage = ? ORDER BY updated_at DESC LIMIT ?`
      )
        .bind(stageFilter, limit)
        .all<Record<string, unknown>>()
    : await env.DB.prepare(`SELECT * FROM chat_sessions ORDER BY updated_at DESC LIMIT ?`)
        .bind(limit)
        .all<Record<string, unknown>>();

  return {
    summary: {
      totalSessions: Number(summaryRow?.totalSessions ?? 0),
      reachedContact: Number(summaryRow?.reachedContact ?? 0),
      reachedQuote: Number(summaryRow?.reachedQuote ?? 0),
      declinedCount: Number(summaryRow?.declinedCount ?? 0),
      outsideCaCount: Number(summaryRow?.outsideCaCount ?? 0),
      docUploadSessions: Number(summaryRow?.docUploadSessions ?? 0),
      totalTurns: Number(summaryRow?.totalTurns ?? 0),
      fallbackTurns: Number(summaryRow?.fallbackTurns ?? 0),
      geminiConfigured: Boolean((env.GEMINI_API_KEY || '').trim()),
    },
    dropOffByStage: dropOffRows.results ?? [],
    modelBreakdown: modelRows.results ?? [],
    sessions: sessionsRes.results ?? [],
  };
}

export async function linkChatSessionToLead(
  env: Env,
  sessionId: string | null | undefined,
  leadId: string
): Promise<void> {
  if (!env.DB || !sessionId || !leadId) return;
  await ensureChatTables(env);
  try {
    await env.DB.prepare(
      `UPDATE chat_sessions
       SET lead_id = ?, updated_at = datetime('now')
       WHERE session_id = ?`
    )
      .bind(leadId, sessionId)
      .run();
  } catch (err) {
    console.error(JSON.stringify({ event: 'link_chat_session_error', error: String(err) }));
  }
}

export async function getChatSessionsByLeadIds(
  env: Env,
  leadIds: string[]
): Promise<
  Record<
    string,
    {
      session_id: string;
      last_stage: string;
      furthest_stage: string;
      turns_count: number;
      had_document: number;
    }
  >
> {
  const map: Record<
    string,
    {
      session_id: string;
      last_stage: string;
      furthest_stage: string;
      turns_count: number;
      had_document: number;
    }
  > = {};
  if (!env.DB || leadIds.length === 0) return map;
  await ensureChatTables(env);
  try {
    const res = await env.DB.prepare(
      `SELECT lead_id, session_id, last_stage, furthest_stage, turns_count, had_document
       FROM chat_sessions
       WHERE lead_id IS NOT NULL
       ORDER BY updated_at DESC
       LIMIT 400`
    ).all<{
      lead_id: string;
      session_id: string;
      last_stage: string;
      furthest_stage: string;
      turns_count: number;
      had_document: number;
    }>();
    const allowed = new Set(leadIds);
    for (const row of res.results ?? []) {
      if (!row.lead_id || !allowed.has(row.lead_id)) continue;
      if (!map[row.lead_id]) {
        map[row.lead_id] = {
          session_id: row.session_id,
          last_stage: row.last_stage,
          furthest_stage: row.furthest_stage,
          turns_count: Number(row.turns_count || 0),
          had_document: Number(row.had_document || 0),
        };
      }
    }
  } catch (err) {
    console.error(JSON.stringify({ event: 'chat_sessions_by_lead_error', error: String(err) }));
  }
  return map;
}

export async function getChatSessionTranscript(
  env: Env,
  sessionId: string
): Promise<{
  session: Record<string, unknown> | null;
  turns: Array<Record<string, unknown>>;
}> {
  await ensureChatTables(env);
  const session = await env.DB.prepare(`SELECT * FROM chat_sessions WHERE session_id = ?`)
    .bind(sessionId)
    .first<Record<string, unknown>>();
  const turns = await env.DB.prepare(
    `SELECT id, turn_index, stage_before, stage_after, user_message, assistant_reply, model_used, extracted_keys, had_document, created_at
     FROM chat_turns
     WHERE session_id = ?
     ORDER BY turn_index ASC`
  )
    .bind(sessionId)
    .all<Record<string, unknown>>();
  return {
    session: session ?? null,
    turns: turns.results ?? [],
  };
}
