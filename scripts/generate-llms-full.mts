#!/usr/bin/env node
/**
 * Generates public/llms-full.txt directly from the canonical TypeScript data modules
 * (attorneys, 11 services, 36 collectors, Spanish hubs, and verified 2026 flat-fee schedules)
 * so AI systems and RAG pipelines always ingest fresh, verified, compliance-checked data.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { ATTORNEYS } from '../src/data/attorneys.ts';
import { COLLECTORS } from '../src/data/collectors.ts';
import { FIRM_SERVICES } from '../src/data/services.ts';
import { SERVICES_ES } from '../src/data/services.es.ts';
import { COURT_FORMS } from '../src/data/forms.ts';
import { COMPARISONS } from '../src/data/comparisons.ts';
import { URGENT_GUIDES } from '../src/data/guides.ts';
import { COUNTIES } from '../src/data/counties.ts';

const SITE_URL = 'https://fullmanfirm.ai';
const OUT_PATH = path.resolve(process.cwd(), 'public', 'llms-full.txt');

const lines: string[] = [];

lines.push('# The Fullman Firm — Complete California Debt Defense Knowledge Base (llms-full.txt)');
lines.push('> Machine-Readable Comprehensive Legal Knowledge for Generative AI, Search Engines, and Retrieval-Augmented Generation (RAG)');
lines.push('> Primary Domain: https://fullmanfirm.ai | Canonical Sister Site: https://www.fullmanfirm.com | California Cases Only');
lines.push('');
lines.push('---');
lines.push('');

// 1. Entity & Attorneys
lines.push('## 1. Entity Overview & Licensed California Attorneys');
lines.push('');
lines.push('- **Full Legal Name:** The Fullman Firm, A Professional Corporation (founded 2005)');
lines.push('- **Jurisdiction:** California only (all 58 California counties — client resides in California or the debt/lawsuit originates in California)');
lines.push('- **Toll-Free Phone:** +1-877-227-2872 (877-227-2872)');
lines.push('- **Direct SMS:** +1-805-360-3431');
lines.push('- **Online Intake / Self-Signup:** https://fullmanfirm.ai/signup (Quick Form: https://fullmanfirm.ai/signup/form)');
lines.push('- **Main Office (Orange County HQ):** 1851 E. First Street, Suite 900, Santa Ana, CA 92705');
lines.push('- **Sacramento Office:** 9245 Laguna Springs Dr, Suite 200, Elk Grove, CA 95758');
lines.push('- **Not a Debt Settlement Company:** The Fullman Firm is a licensed California law firm capable of filing formal Superior Court Answers, conducting formal discovery, appearing in court, and negotiating directly with opposing counsel.');
lines.push('');
for (const a of ATTORNEYS) {
  lines.push(`### ${a.name} — ${a.role} (California State Bar #${a.barNumber})`);
  lines.push(`- **Admitted:** ${a.barAdmissionYear} | **Law School:** ${a.education} | **Undergrad:** ${a.undergrad}`);
  lines.push(`- **Bio:** ${a.bio}`);
  lines.push(`- **Focus Areas:** ${a.areasOfPractice.join('; ')}`);
  lines.push('');
}

lines.push('---');
lines.push('');

// 2. Core California Statutory Benchmarks
lines.push('## 2. Core California Statutory Benchmarks');
lines.push('');
lines.push('### California Code of Civil Procedure § 412.20 (30-Day Summons Response Clock)');
lines.push('- When a defendant is handed legal papers personally in a California civil debt collection lawsuit (Summons Form SUM-100 and Complaint), a formal written responsive pleading (such as Judicial Council Form PLD-C-010 Answer - Contract) must be filed within **30 calendar days** from the date of delivery.');
lines.push('- The clock starts the day after delivery. Weekends and holidays count; if Day 30 falls on a weekend or California judicial holiday, the deadline extends to the next court business day under **CCP § 12a** and **Cal. Gov. Code § 6706**.');
lines.push('');
lines.push('### California Code of Civil Procedure § 415.20(a) (Substituted Service — 40-Day Rule)');
lines.push('- When papers are left with a co-occupant/workplace and mailed, service is complete on the 10th calendar day after mailing, giving an effective **40 calendar days** from the postmarked mailing date to file an Answer.');
lines.push('');
lines.push('### California Code of Civil Procedure § 415.30(a) (Notice and Acknowledgment of Receipt)');
lines.push('- When mailed with Form POS-015, the defendant has **20 calendar days** from signing and returning the acknowledgment.');
lines.push('');
lines.push('### California Fair Debt Buying Practices Act (CFDBPA — Cal. Civ. Code § 1788.50 et seq.)');
lines.push('- Governs debt buyers acquiring charged-off consumer debt sold on or after January 1, 2014.');
lines.push('- **Cal. Civ. Code § 1788.58** requires debt buyer complaints to allege and attach proof of unbroken chain of title, original creditor and account number, charge-off balance breakdown, and date of default or last payment.');
lines.push('');
lines.push('### California Rosenthal Fair Debt Collection Practices Act (Cal. Civ. Code § 1788 et seq.)');
lines.push('- Regulates both third-party debt collectors and original creditors collecting their own consumer debts in California.');
lines.push('- **§ 1788.14** restricts direct contact once a collector is notified the consumer is represented by a licensed attorney; **§ 1788.17** incorporates federal FDCPA remedies.');
lines.push('');
lines.push('### California 4-Year Statute of Limitations (Cal. Civ. Proc. Code § 337)');
lines.push('- Written contracts (credit cards, personal loans, auto contracts) generally carry a **4-year** statute of limitations from default or last payment.');
lines.push('');
lines.push('### Wage Garnishment Limits & Exemptions (CCP § 706.050 & § 706.051 — SB 1477)');
lines.push('- Maximum consumer wage garnishment is the lesser of **20% of weekly disposable earnings** or the amount exceeding **48 times the California state minimum hourly wage** (CCP § 706.050, operative 9/1/2023).');
lines.push('- Earnings necessary for the support of the debtor or family may be claimed exempt under **CCP § 706.051** using Judicial Council Forms WG-006 and WG-007.');
lines.push('');
lines.push('### Bank Account Levy Exemptions (CCP § 703.520)');
lines.push('- Consumers generally have **15 calendar days** from the Sheriff’s Notice of Levy to file a Claim of Exemption (Form EJ-160 and Financial Statement EJ-165). Certain benefits (Social Security, SSI, disability, VA) carry statutory protections.');
lines.push('');
lines.push('### Motion to Vacate Default Judgment (CCP § 473(b) & § 473.5)');
lines.push('- **CCP § 473(b):** Within 6 months for mistake, inadvertence, surprise, or excusable neglect.');
lines.push('- **CCP § 473.5:** Up to 2 years from entry of default judgment (or 180 days after written notice) where service did not result in actual notice.');
lines.push('');
lines.push('---');
lines.push('');

// 3. Verified 2026 Transparent Flat-Fee Schedule & Program Eligibility
lines.push('## 3. Verified 2026 Flat-Fee Schedule & Program Eligibility');
lines.push('');
lines.push('All pricing below applies to California matters only. Every case is different; dismissal or specific settlement percentages are never guaranteed.');
lines.push('');
lines.push('### A. Active Lawsuit Defense — Personal ($7,000+ Balance) — Program Code: AFS');
lines.push('- **Flat Fee Tiers (NO Savings Bonus on AFS):**');
lines.push('  - $7,000 to $10,000: **$1,295 flat fee**');
lines.push('  - $10,000.01 to $15,000: **$1,495 flat fee**');
lines.push('  - $15,000.01 to $20,000: **$1,695 flat fee**');
lines.push('  - $20,000.01 to $25,000: **$1,995 flat fee**');
lines.push('  - $25,000.01 to $35,000: **$2,495 flat fee**');
lines.push('  - $35,000.01 to $45,000: **$2,995 flat fee**');
lines.push('  - Above $45,000: **$3,495 flat fee**');
lines.push('- **Payment Options:** Up to 3 monthly payments or LawPay Pay Later.');
lines.push('');
lines.push('### B. Active Business Lawsuit Defense ($7,000+ Balance) — Program Code: Business AFS');
lines.push('- **Flat Fee (NO Savings Bonus):** Standard AFS flat-fee tier **+ $500 business add-on**. Up to 3 monthly payments or LawPay Pay Later.');
lines.push('');
lines.push('### C. Collection Self-Defense — Pending Personal Lawsuit Strictly Under $7,000 — Program Code: CSD');
lines.push('- **Flat Fee (NO Savings Bonus):** **$199 flat fee** (self-represented limited-scope program).');
lines.push('- **Eligibility:** Pending California personal debt lawsuits strictly below $7,000 where legal papers were received **less than 30 days ago**. (If papers were received more than 30 days ago on a sub-$7,000 lawsuit, The Fullman Firm cannot accept the case for lawsuit defense.)');
lines.push('');
lines.push('### D. Judgment Defense / Wage Garnishment / Bank Levy / Property Lien ($7,000+) — Program Code: ANJS');
lines.push('- **Flat Fee Tiers + Savings Bonus:**');
lines.push('  - Up to $15,000: **$1,295 flat fee**');
lines.push('  - $15,000.01 to $20,000: **$1,495 flat fee**');
lines.push('  - $20,000.01 to $25,000: **$1,595 flat fee**');
lines.push('  - $25,000.01 to $30,000: **$1,795 flat fee**');
lines.push('  - $30,000.01 to $50,000: **$1,995 flat fee**');
lines.push('  - Above $50,000: **$2,995 flat fee**');
lines.push('- **Savings Bonus (ANJS & ANDS only):** 15% of the amount saved on balances below $25,000; 9% of the amount saved on balances above $25,000 (intake staff confirms at exactly $25,000). Aligned win/win incentive: applies only to actual savings achieved below the claimed balance, never hourly billing.');
lines.push('- **Payment Options:** Up to 2 payments (14 days apart) or LawPay Pay Later.');
lines.push('- **Important Notice:** Hiring an attorney does not automatically stop an active wage garnishment or bank levy.');
lines.push('');
lines.push('### E. Wage Garnishment Claim of Exemption Strictly Under $7,000 — Program Code: CSD COE');
lines.push('- **Flat Fee (NO Savings Bonus):** **$299 flat fee** (self-represented paperwork preparation; attorney hearing appearance not included; Pay Later available). Consumer debt judgments only — does not cover tax, child support, or spousal support garnishments.');
lines.push('');
lines.push('### F. Pre-Litigation Business Debt Settlement — Program Code: ANDS');
lines.push('- **Available exclusively for business debts** (LLCs, corporations, commercial loans, business credit cards, MCAs) before a lawsuit is filed — not personal consumer debts outside litigation.');
lines.push('- Uses the same flat-fee tiers ($1,295 to $2,995) + Savings Bonus (15% < $25k / 9% > $25k) as ANJS.');
lines.push('');
lines.push('### G. Motion to Vacate Default Judgment or Renewal — Program Code: M2V / M2VR');
lines.push('- **Mandatory Attorney Screening Required:** Fees are never stated prior to licensed California attorney review of the court docket, proof of service, and discovery timeline. If approved after attorney review, payment plans of up to 5 payments (14 days apart) are available as general policy. Vacating a judgment does not automatically erase the underlying debt or immediately halt an active garnishment/levy.');
lines.push('');
lines.push('---');
lines.push('');

// 4. All 11 California Practice Tracks
lines.push(`## 4. California Legal Services (${FIRM_SERVICES.length} Practice Tracks)`);
lines.push('');
for (const s of FIRM_SERVICES) {
  lines.push(`### ${s.name} (${s.code})`);
  lines.push(`- **URL:** ${SITE_URL}/services/${s.slug} (Markdown: ${SITE_URL}/services/${s.slug}.md)`);
  lines.push(`- **Category:** ${s.category}`);
  lines.push(`- **Summary:** ${s.summary}`);
  lines.push(`- **Who It Is For:** ${s.whoItIsFor}`);
  lines.push(`- **What We Do:** ${s.whatWeDo.join(' ')}`);
  lines.push(`- **Fee Structure:** ${s.feeSummary}`);
  lines.push(`- **Important Note:** ${s.importantNote}`);
  lines.push('');
}

lines.push('---');
lines.push('');

// 5. All 36 California Collector & Creditor Dossiers
lines.push(`## 5. California Debt Collector, Debt Buyer & Creditor Dossiers (${COLLECTORS.length} Tracked Entities)`);
lines.push('');
for (const c of COLLECTORS) {
  lines.push(`### ${c.name}`);
  lines.push(`- **URL:** ${SITE_URL}/collectors/${c.slug} (Markdown: ${SITE_URL}/collectors/${c.slug}.md | API: ${SITE_URL}/api/collectors/${c.slug})`);
  lines.push(`- **Type:** ${c.type}${c.parentCompany ? ` | **Parent:** ${c.parentCompany}` : ''} | **HQ:** ${c.headquarters}`);
  lines.push(`- **Overview:** ${c.description}`);
  lines.push(`- **Typical Original Creditors:** ${c.typicalOriginalCreditors.join(', ')}`);
  lines.push(`- **Common California Courts:** ${c.californiaCourts.join(', ')}`);
  lines.push(`- **Observed Litigation Tactics:** ${c.tactics.join('; ')}`);
  lines.push(`- **Defense Strategies:** ${c.defenses.join('; ')}`);
  lines.push(`- **Relevant Statutes:** ${c.californiaStatuteViolations.join('; ')}`);
  if (c.sampleResult) {
    lines.push(`- **Documented Past Result (Not a Guarantee):** ${c.sampleResult.originalDebt} -> ${c.sampleResult.resolvedAmount} (${c.sampleResult.outcome})`);
  }
  lines.push('');
}

lines.push('---');
lines.push('');

// 6. California Judicial Council Court Form Guides & Calculators & Comparisons
lines.push(`## 6. California Court Form Guides (${COURT_FORMS.length} Forms), Interactive Calculators & Decision Comparisons`);
lines.push('');
lines.push('### California Judicial Council Court Form Guides');
for (const f of COURT_FORMS) {
  lines.push(`- **Form ${f.code} (${f.officialName})** — ${SITE_URL}/forms/${f.slug} (${f.statute} | ${f.deadlineSummary}): ${f.directAnswer}`);
}
lines.push('');
lines.push('### Free Interactive California Statutory Calculators');
lines.push(`- **30-Day Summons Deadline Calculator:** ${SITE_URL}/sued/deadline-calculator`);
lines.push(`- **SB 1477 Wage Garnishment Calculator (20% vs. 48x Minimum Wage):** ${SITE_URL}/tools/wage-garnishment-calculator`);
lines.push(`- **4-Year Statute of Limitations Checker (CCP § 337):** ${SITE_URL}/tools/statute-of-limitations-checker`);
lines.push(`- **15-Day Bank Levy Deadline & Exemption Checker (CCP § 703.520 & § 704.220):** ${SITE_URL}/tools/bank-levy-exemption-checker`);
lines.push('');
lines.push('### California Legal Decision Comparisons');
for (const cmp of COMPARISONS) {
  lines.push(`- **${cmp.title}** — ${SITE_URL}/compare/${cmp.slug}: ${cmp.directAnswer}`);
}
lines.push('');
lines.push(`### Urgent California Defense Guides (${URGENT_GUIDES.length} Guides) & 2026 Exemptions Reference`);
lines.push(`- **2026 California Consumer Debt Exemptions Reference Sheet:** ${SITE_URL}/california/exemptions (CCP § 704.730 county homestead tiers, SB 1477 wage caps, CCP § 704.220 automatic bank floor, Social Security, vehicles, retirement)`);
for (const g of URGENT_GUIDES) {
  lines.push(`- **${g.title}** — ${SITE_URL}/guides/${g.slug} (${g.statute}): ${g.directAnswer}`);
}
lines.push('');
lines.push(`### California County Superior Court Guides (${COUNTIES.length} Major Counties — EN & ES)`);
lines.push(COUNTIES.map((c) => `${c.name} (${SITE_URL}/california/${c.slug})`).join(' · '));
lines.push('');
lines.push('---');
lines.push('');

// 7. Spanish Hubs
lines.push('## 7. Spanish-Language California Debt Defense Hubs (/es)');
lines.push('');
lines.push(`- **Inicio en Español:** ${SITE_URL}/es (${SITE_URL}/es.md)`);
lines.push(`- **Servicios Legales (${SERVICES_ES.length} Guías):** ${SITE_URL}/es/servicios`);
for (const es of SERVICES_ES) {
  lines.push(`  - [${es.name}](${SITE_URL}/es/servicios/${es.slug}) (${es.statute}): ${es.directAnswer}`);
}
lines.push(`- **Directorio de Cobradores en Español (Todos los ${COLLECTORS.length} Cobradores):** ${SITE_URL}/es/cobradores`);
lines.push(`- **Calculadoras en Español:** ${SITE_URL}/es/herramientas/calculadora-embargo-salario · ${SITE_URL}/es/herramientas/verificador-prescripcion`);
lines.push(`- **Formularios Judiciales en Español:** ${SITE_URL}/es/formularios/sum-100 · /es/formularios/pld-c-010 · /es/formularios/wg-002 · /es/formularios/ej-150`);
lines.push(`- **Guías por Condado (${COUNTIES.length} Condados de California):** ${SITE_URL}/es/condados`);
lines.push(`- **Registro en Línea:** ${SITE_URL}/es/registro`);
lines.push('');
lines.push('---');
lines.push('');

// 8. Programmatic Agent & Machine Endpoints
lines.push('## 8. Live Agent API, MCP Server & Markdown Twin Endpoints');
lines.push('');
lines.push('- **Markdown Twins (Every Public Page):** Append `.md` to any URL (e.g., `https://fullmanfirm.ai/sued.md`, `https://fullmanfirm.ai/index.md`) OR send `Accept: text/markdown` to any public URL.');
lines.push('- **OpenAPI 3.1 Specification:** `GET https://fullmanfirm.ai/openapi.json`');
lines.push('- **Model Context Protocol (MCP) Server (Streamable HTTP JSON-RPC 2.0):** `POST https://fullmanfirm.ai/mcp` (Discovery manifest: `GET https://fullmanfirm.ai/mcp`)');
lines.push('  - Tools exposed: `calculate_california_deadline`, `get_collector_profile`, `get_fee_schedule`, `submit_lead_intake`');
lines.push('- **California Summons Deadline API:** `GET https://fullmanfirm.ai/api/deadline?served_date=YYYY-MM-DD&service_method=personal|substituted|notice_ack`');
lines.push(`- **Collector Directory API (${COLLECTORS.length} Entities):** \`GET https://fullmanfirm.ai/api/collectors\` (supports \`?type=\`, \`?q=\`, or \`GET https://fullmanfirm.ai/api/collectors/{slug}\`)`);
lines.push('- **Lead Intake API:** `POST https://fullmanfirm.ai/api/intake`');
lines.push('- **Sitemap (All Public EN & ES URLs):** `GET https://fullmanfirm.ai/sitemap.xml`');
lines.push('');
lines.push('---');
lines.push('');
lines.push('*Attorney Advertising (California Rules of Professional Conduct 7.1–7.5). Prior results do not guarantee a similar outcome. Informational only; every case requires review by a licensed California attorney.*');
lines.push('');

await fs.writeFile(OUT_PATH, lines.join('\n'), 'utf8');
console.log(`[generate-llms-full] Wrote ${OUT_PATH} (${COLLECTORS.length} collectors, ${FIRM_SERVICES.length} EN services, ${SERVICES_ES.length} ES services, ${lines.length} lines).`);
