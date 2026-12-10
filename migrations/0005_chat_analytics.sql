-- Chat transcript & drop-off funnel analytics tables for Hope AI Intake Assistant

CREATE TABLE IF NOT EXISTS chat_sessions (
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
);

CREATE TABLE IF NOT EXISTS chat_turns (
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
);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_updated ON chat_sessions(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_last_stage ON chat_sessions(last_stage);
CREATE INDEX IF NOT EXISTS idx_chat_turns_session ON chat_turns(session_id, turn_index);
