export interface CaseResult {
  plaintiff: string;
  originalDebt: number;
  resolvedAmount: number;
  percentageSaved: number;
  outcome: "Dismissed with Prejudice" | "Dismissed" | "Settled" | "Judgment Vacated" | "Garnishment Released";
  countyCourt: string;
  collectorSlug?: string;
  year: number;
  notes: string;
}

export const CASE_RESULTS: CaseResult[] = [
  {
    plaintiff: "Midland Credit Management",
    originalDebt: 9450,
    resolvedAmount: 0,
    percentageSaved: 100,
    outcome: "Dismissed with Prejudice",
    countyCourt: "Orange County Superior Court",
    collectorSlug: "midland-credit-management",
    year: 2026,
    notes: "Challenged chain of title and hearsay affidavit under Cal. Civ. Code § 1788.58; plaintiff voluntarily dismissed."
  },
  {
    plaintiff: "Portfolio Recovery Associates",
    originalDebt: 12800,
    resolvedAmount: 0,
    percentageSaved: 100,
    outcome: "Dismissed with Prejudice",
    countyCourt: "Los Angeles County Superior Court",
    collectorSlug: "portfolio-recovery-associates",
    year: 2026,
    notes: "Discovery revealed incomplete bill of sale; full lawsuit dismissal entered."
  },
  {
    plaintiff: "National Collegiate Student Loan Trust",
    originalDebt: 38400,
    resolvedAmount: 0,
    percentageSaved: 100,
    outcome: "Dismissed with Prejudice",
    countyCourt: "Los Angeles County Superior Court",
    collectorSlug: "national-collegiate-student-loan-trust",
    year: 2026,
    notes: "Exposed lack of loan assignment schedule into trust; court entered complete defense judgment."
  },
  {
    plaintiff: "LVNV Funding / Resurgent",
    originalDebt: 6850,
    resolvedAmount: 1800,
    percentageSaved: 74,
    outcome: "Settled",
    countyCourt: "Riverside County Superior Court",
    collectorSlug: "lvnv-funding",
    year: 2026,
    notes: "Settled for 26% of face value payable over interest-free monthly terms."
  },
  {
    plaintiff: "Hunt & Henriques (Capital One)",
    originalDebt: 8900,
    resolvedAmount: 3200,
    percentageSaved: 64,
    outcome: "Settled",
    countyCourt: "Santa Clara County Superior Court",
    collectorSlug: "hunt-and-henriques",
    year: 2026,
    notes: "Avoided default judgment; negotiated 64% reduction without wage garnishment."
  },
  {
    plaintiff: "Zwicker & Associates (American Express)",
    originalDebt: 24500,
    resolvedAmount: 9800,
    percentageSaved: 60,
    outcome: "Settled",
    countyCourt: "San Diego County Superior Court",
    collectorSlug: "zwicker-and-associates",
    year: 2026,
    notes: "Settled high-balance corporate card claim for 40% with zero public judgment."
  },
  {
    plaintiff: "Harris & Zide (Default Judgment Enforcement)",
    originalDebt: 10600,
    resolvedAmount: 0,
    percentageSaved: 100,
    outcome: "Judgment Vacated",
    countyCourt: "Sacramento County Superior Court",
    collectorSlug: "harris-and-zide",
    year: 2026,
    notes: "Filed CCP § 473.5 Motion demonstrating defective substitute service; judgment vacated and dismissed."
  },
  {
    plaintiff: "Mandarich Law Group (Crown Asset)",
    originalDebt: 11200,
    resolvedAmount: 0,
    percentageSaved: 100,
    outcome: "Dismissed",
    countyCourt: "San Bernardino County Superior Court",
    collectorSlug: "mandarich-law-group",
    year: 2026,
    notes: "Plaintiff abandoned claim following verified Answer and request for production of documents."
  },
  {
    plaintiff: "Major Auto Finance Company",
    originalDebt: 12400,
    resolvedAmount: 0,
    percentageSaved: 100,
    outcome: "Dismissed with Prejudice",
    countyCourt: "Orange County Superior Court",
    year: 2026,
    notes: "Audited notice of intent to dispose under Rees-Levering Act; plaintiff dismissed entire claim."
  }
];
