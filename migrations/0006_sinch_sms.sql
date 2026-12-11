-- Sinch Conversation API SMS compliance (TCPA opt-outs) and message/delivery log

CREATE TABLE IF NOT EXISTS sms_opt_outs (
  phone_e164 TEXT PRIMARY KEY,
  opted_out INTEGER NOT NULL DEFAULT 1,
  keyword TEXT,
  source TEXT NOT NULL DEFAULT 'sinch_webhook',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sms_messages (
  id TEXT PRIMARY KEY,
  sinch_message_id TEXT,
  direction TEXT NOT NULL, -- 'outbound' | 'inbound'
  phone_e164 TEXT NOT NULL,
  lead_id TEXT,
  quote_number TEXT,
  kind TEXT,
  body_preview TEXT,
  status TEXT NOT NULL DEFAULT 'accepted',
  error_detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sms_messages_sinch_id ON sms_messages(sinch_message_id);
CREATE INDEX IF NOT EXISTS idx_sms_messages_phone ON sms_messages(phone_e164, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sms_messages_lead ON sms_messages(lead_id, created_at DESC);
