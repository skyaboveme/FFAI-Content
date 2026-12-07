-- Track LawPay payment completion, staff outreach, and internal follow-up notes.

ALTER TABLE signup_leads ADD COLUMN lawpay_paid_at TEXT;
ALTER TABLE signup_leads ADD COLUMN lawpay_transaction_id TEXT;
ALTER TABLE signup_leads ADD COLUMN contacted_at TEXT;
ALTER TABLE signup_leads ADD COLUMN admin_notes TEXT;

CREATE INDEX IF NOT EXISTS idx_signup_leads_lawpay_paid
  ON signup_leads (lawpay_paid_at, status, created_at);
