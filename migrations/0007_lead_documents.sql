-- Store uploaded court papers (photos & PDFs) in chunked base64 rows so they
-- stay well under D1's row size limits and can be attached to staff emails or
-- downloaded securely from /admin/leads.

CREATE TABLE IF NOT EXISTS lead_documents (
  id TEXT PRIMARY KEY,
  lead_id TEXT,
  session_id TEXT,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  chunk_count INTEGER NOT NULL DEFAULT 1,
  document_type TEXT,
  extracted_summary TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lead_document_chunks (
  doc_id TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (doc_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS idx_lead_documents_lead ON lead_documents(lead_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_lead_documents_session ON lead_documents(session_id, created_at DESC);
