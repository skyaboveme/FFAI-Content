-- Knowledge Base RAG storage (fullmanfirm.com + firm playbooks) + service routing columns on signup_leads.

CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id TEXT PRIMARY KEY,
  source_type TEXT NOT NULL,      -- 'firm_doc' | 'fullmanfirm_web'
  source_name TEXT NOT NULL,
  source_url TEXT,
  title TEXT NOT NULL,
  section TEXT,
  priority INTEGER NOT NULL DEFAULT 1, -- 1 = internal firm policy (highest), 2 = core service page, 3 = collector/article page
  content TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_source
  ON knowledge_chunks (source_type, priority);

CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_chunks_fts USING fts5(
  chunk_id UNINDEXED,
  title,
  section,
  content,
  tokenize = 'porter unicode61'
);

ALTER TABLE signup_leads ADD COLUMN service_code TEXT;
ALTER TABLE signup_leads ADD COLUMN review_flag TEXT;
ALTER TABLE signup_leads ADD COLUMN served_days_bucket TEXT;
ALTER TABLE signup_leads ADD COLUMN prior_notice TEXT;
