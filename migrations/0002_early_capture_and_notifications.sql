-- Track early partial lead capture, email/SMS quote delivery, and 24-hour follow-up recovery.

ALTER TABLE signup_leads ADD COLUMN last_step TEXT NOT NULL DEFAULT 'quote';
ALTER TABLE signup_leads ADD COLUMN email_sent_at TEXT;
ALTER TABLE signup_leads ADD COLUMN sms_sent_at TEXT;
ALTER TABLE signup_leads ADD COLUMN firm_notified_at TEXT;
ALTER TABLE signup_leads ADD COLUMN followup_24h_sent_at TEXT;

CREATE INDEX IF NOT EXISTS idx_signup_leads_followup
  ON signup_leads (status, accepted_at, followup_24h_sent_at, created_at);
