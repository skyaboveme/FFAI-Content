-- Fullman Firm Self-Signup Bot D1 Schema
-- Seeded with live afs_data pricing tiers and 168 approved creditors.

CREATE TABLE IF NOT EXISTS pricing_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  min_amount INTEGER NOT NULL DEFAULT 7000,
  business_surcharge INTEGER NOT NULL DEFAULT 500,
  installment_fee INTEGER NOT NULL DEFAULT 0,
  afs_tiers_json TEXT NOT NULL,
  court_fees_json TEXT NOT NULL,
  creditors_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS signup_leads (
  id TEXT PRIMARY KEY,
  quote_number TEXT UNIQUE NOT NULL,
  access_token TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'en',
  status TEXT NOT NULL DEFAULT 'qualified',
  disqualification_reason TEXT,
  debt_collector_action TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  user_goal TEXT NOT NULL,
  lawsuit_state TEXT NOT NULL,
  creditor TEXT NOT NULL,
  creditor_type TEXT NOT NULL,
  debt_amount REAL NOT NULL,
  debt_type TEXT NOT NULL,
  additional_info TEXT NOT NULL,
  flat_fee REAL NOT NULL DEFAULT 0,
  business_surcharge REAL NOT NULL DEFAULT 0,
  installment_fee REAL NOT NULL DEFAULT 0,
  court_fee REAL NOT NULL DEFAULT 0,
  total_fee REAL NOT NULL DEFAULT 0,
  savings_bonus_pct REAL NOT NULL DEFAULT 0,
  quote_expires_at TEXT NOT NULL,
  accepted_name TEXT,
  accepted_at TEXT,
  accepted_ip TEXT,
  accepted_user_agent TEXT,
  lawpay_url TEXT,
  mycase_lead_id TEXT,
  mycase_sync_status TEXT NOT NULL DEFAULT 'pending',
  mycase_sync_error TEXT,
  source_page TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_signup_leads_quote ON signup_leads (quote_number);
CREATE INDEX IF NOT EXISTS idx_signup_leads_email ON signup_leads (email);
CREATE INDEX IF NOT EXISTS idx_signup_leads_created ON signup_leads (created_at DESC);

CREATE TABLE IF NOT EXISTS mycase_tokens (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  token_type TEXT NOT NULL DEFAULT 'Bearer',
  scope TEXT,
  firm_uuid TEXT,
  expires_at TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS oauth_states (
  state TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

INSERT INTO pricing_config (
  id,
  min_amount,
  business_surcharge,
  installment_fee,
  afs_tiers_json,
  court_fees_json,
  creditors_json,
  updated_at
) VALUES (
  1,
  7000,
  500,
  0,
  '[{"from":7000,"to":10000,"flatfee":1295,"bonus":15},{"from":10001,"to":15000,"flatfee":1495,"bonus":15},{"from":15001,"to":20000,"flatfee":1695,"bonus":15},{"from":20001,"to":25000,"flatfee":1895,"bonus":15},{"from":25001,"to":30000,"flatfee":2495,"bonus":9},{"from":30000,"to":100001,"flatfee":2995,"bonus":9}]',
  '[{"from":0,"to":10000,"fee":0},{"from":10001,"to":35000,"fee":0},{"from":35001,"to":100001,"fee":0}]',
  '["Absolute Resolutions","Accounts Retrievable System","Achievable Solutions","American Express","American Express National Bank","American Honda Motor","Americredit Financial Services","Arrow Financial","ARSI/American Recovery","ASSET CAPITAL RECOVERY GROUP","Atlantic Credit and Finance","AUTOVEST LLC","Bank of America","Bankers Healthcare Group","Barclays Bank","Beneficial California","BF Financial Services","BH Financial Services","Blackstone Financial Group","Bureau Investment Group","Bureaus Investment Group Portfolio No 15 LLC","Busa Servicing Inc","Cach LLC","California Business Bureau","Capital One","Cash Call","Cavalry Investments","Cavalry Portfolio Services","Cavalry SPV I","Century Recovery LLC","Chase","CIG Financial","Citibank","CKS Prime Investments, LLC","Collect Access LLC","Consumer Portfolio Services Inc","Creative Recovery","Credit Acceptance Corporation","Crown Asset Management, LLC","CSGA LLC","CVI SGP","Daimler Chrysler Financial Services","Debt Management Partners LLC","DIAMONDBACK JUDGMENT RECOVERY","Dickinson Financial","Discover Bank","DM-13, LLC","DNF","DNF Associates LLC","Easy Loan Corp","Elite Recovery Solutions","Equable Ascent Financial LLC","Erin Capital Management","FIA Card Services","First Omaha National Bank","First Portfolio Ventures llc.","First Resolution Investment Corp","Ford Motor Credit","Forsythe Finance","Fortis Capital","Galaxy International Purchasing LLC","GCFS","GE Money Bank","General Motors","Global Acceptance Credit Company","Global Credit and Collection","GM Financial","Goldman Sachs Bank USA","Golman Sachs","Grant & Weber","Greater California Financial Services","High point legal services llc","Honda","Honda Financial Services","Household Finance","HSBC","Icon Equities","Imperial Res","Infinity Asset Acceptance","Investment Retrievers","Iver Capital Corporation","Jefferson Capital Systems","Jefferson Capital Systems, LLC","JH Portfolio Debt Equities","JHPDE Finance I, LLC","Jonathan Neil & associates inc.","JPMorgan Chase Bank","Judgment Recover Assistance","Kentwood","L.A. Commercial Group, Inc.","Livingston Financial","Lobel Financial","LVNV Funding, LLC","Main Street Acquisitions","Midland Credit Management, Inc.","Midland Funding, LLC","Mountain Lion Acquisitions","National American Recovery","National Collegiate Trust","National Credit Adjusters","National Loan Acquisitions Company","NCEP LLC","NDS Credit Management","NORTHERN CALIFORNIA COLLECTION SERVICE INC.","Oliphant Financial","OnDeck","OneMain Financial Group, LLC","OPORTUN INC","Optio Solutions LLC","Orchard National Bank","Pacific Credit Exchange","Palisades Acquisitions","PCC","Persolve LLC","Pinnacle Credit Services","Plaza Services","PMGI Financial","PNC Bank","Portfolio Recovery Associates, LLC","Professional Collection Consultants","Professional Investment & Finance","Providian","PYOD LLC","Qualia Collection Services","RESOCORE ASSET","RESURGENCE FINANCIAL LLC","Resurgence Legal Group","Riverwalk Holdings","Rock Creek Capital","Sacor Financial","SANTANDER BANK","Sears Card","Second Round Sub LLC","Security Credit Services","Sequoia Financial Services","Serengeti Financial, LLC","SFM-6","SFM-6 #3","Southwest Collection Service","Spring Oaks Capital SPV","Stanislaus Credit Control","Student Loan Solutions LLC","Synchrony Bank","Target Financial","TD Bank USA","The Best Service Company (TBSC)","The Goldman Sachs Group, Inc","The National Collection Agency Inc.","Thornton Financial","Tidewater Finance","Toyota","Toyota Financial Services","Toyota Motor Credit Corporation TMCC","True North AR","U.S. Bank National Association","UHG","Unifund CCR, LLC","Unify Financial","US Bank","UT Federal Credit Union","Velocity Investments","Velocity Investments, LLC","Veros Credit","Wells Fargo","Wells Fargo Bank","Western States Adjusters","Westlake Services LLC","White & Whitley Group"]',
  datetime('now')
)
ON CONFLICT(id) DO UPDATE SET
  min_amount = excluded.min_amount,
  business_surcharge = excluded.business_surcharge,
  installment_fee = excluded.installment_fee,
  afs_tiers_json = excluded.afs_tiers_json,
  court_fees_json = excluded.court_fees_json,
  creditors_json = excluded.creditors_json,
  updated_at = datetime('now');
