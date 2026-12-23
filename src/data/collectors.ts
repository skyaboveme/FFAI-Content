export interface CollectorProfile {
  name: string;
  slug: string;
  type: "Debt Buyer" | "Collection Law Firm" | "Original Creditor Litigation";
  parentCompany?: string;
  headquarters: string;
  description: string;
  typicalOriginalCreditors: string[];
  californiaCourts: string[];
  tactics: string[];
  defenses: string[];
  californiaStatuteViolations: string[];
  /** Only present when the firm has a documented, reviewed result. Never invent one. */
  sampleResult?: {
    originalDebt: string;
    resolvedAmount: string;
    outcome: string;
  };
}

export const COLLECTORS: CollectorProfile[] = [
  {
    name: "Midland Credit Management (MCM / Encore Capital)",
    slug: "midland-credit-management",
    type: "Debt Buyer",
    parentCompany: "Encore Capital Group (NASDAQ: ECPG)",
    headquarters: "San Diego, CA",
    description: "Midland Credit Management is the largest purchaser of charged-off consumer debt in the United States. In California, Midland files tens of thousands of limited civil lawsuits annually through internal collection attorneys or outside counsel.",
    typicalOriginalCreditors: ["Citibank", "Synchrony Bank", "Capital One", "Comenity Bank", "Credit One Bank"],
    californiaCourts: ["Orange County Superior Court", "Los Angeles County Superior Court", "San Diego County Superior Court", "Riverside County Superior Court"],
    tactics: [
      "Filing mass boilerplate complaints relying on computerized robocall affidavits",
      "Banking on unrepresented consumers failing to file an Answer within 30 days to get default judgments",
      "Demanding full principal balance plus 10% statutory post-judgment interest if default is entered"
    ],
    defenses: [
      "Demand chain of title under the California Fair Debt Buying Practices Act (Civ. Code § 1788.50)",
      "Object to hearsay affidavits where the affiant has no personal knowledge of the original creditor's records",
      "Challenge lack of authenticated bill of sale matching the debtor's specific account number",
      "Negotiate deep principal discount (often 30% to 50% or complete dismissal with prejudice)"
    ],
    californiaStatuteViolations: ["Cal. Civ. Code § 1788.58 (Mandatory lawsuit documentation requirements)", "Cal. Civ. Code § 1788.17 (Rosenthal Act incorporation of FDCPA)"],
    sampleResult: {
      originalDebt: "$9,450.00",
      resolvedAmount: "$0.00",
      outcome: "Full Dismissal with Prejudice (Orange County Superior Court)"
    }
  },
  {
    name: "Portfolio Recovery Associates (PRA Group)",
    slug: "portfolio-recovery-associates",
    type: "Debt Buyer",
    parentCompany: "PRA Group, Inc. (NASDAQ: PRAA)",
    headquarters: "Norfolk, VA (Files statewide in California)",
    description: "Portfolio Recovery Associates is a publicly traded junk debt buyer that acquires non-performing loans, credit card balances, and defaulted consumer debt for pennies on the dollar before filing lawsuits across California.",
    typicalOriginalCreditors: ["Wells Fargo", "Synchrony Bank", "US Bank", "Barclays Bank Delaware", "PayPal Credit"],
    californiaCourts: ["Los Angeles County Superior Court", "San Bernardino County Superior Court", "Sacramento County Superior Court", "Fresno County Superior Court"],
    tactics: [
      "Attaching generic generic forward-flow agreements without specific account schedules",
      "Using mass robo-signed declarations from custodians with no personal knowledge",
      "Seeking maximum statutory interest and court fees"
    ],
    defenses: [
      "Scrutinize compliance with California Civil Code § 1788.52 (Notice requirements prior to legal action)",
      "Demand unredacted exhibits showing continuous assignment unbroken from original creditor",
      "File verified general denial or affirmative defenses forcing settlement or abandonment"
    ],
    californiaStatuteViolations: ["Cal. Civ. Code § 1788.52", "15 U.S.C. § 1692e"],
    sampleResult: {
      originalDebt: "$12,800.00",
      resolvedAmount: "$0.00",
      outcome: "Lawsuit Dismissed; Debt Completely Eliminated"
    }
  },
  {
    name: "LVNV Funding, LLC / Resurgent Capital Services",
    slug: "lvnv-funding",
    type: "Debt Buyer",
    parentCompany: "Sherman Financial Group",
    headquarters: "Greenville, SC (Managed by Resurgent Capital Services)",
    description: "LVNV Funding purchases distressed debt and uses collection agencies and local California debt litigation firms to initiate lawsuits. LVNV owns no offices in California, making evidentiary foundation difficult when challenged.",
    typicalOriginalCreditors: ["Credit One Bank", "WebBank", "Avant", "Genesis FS Card Services", "Santander Consumer USA"],
    californiaCourts: ["Orange County Superior Court", "Riverside County Superior Court", "Ventura County Superior Court", "Contra Costa County Superior Court"],
    tactics: [
      "Assigning accounts through complex shell entities (Sherman Originator -> Sherman Acquisition -> LVNV)",
      "Relying on local collection attorneys who handle hundreds of cases simultaneously and hope for defaults"
    ],
    defenses: [
      "Challenge multiple assignments across Sherman entities for gaps in chain of title",
      "Cross-examine the admissibility of computerized account transfer spreadsheets under Cal. Evid. Code § 1271",
      "Force dismissal or steep lump-sum settlement"
    ],
    californiaStatuteViolations: ["Cal. Civ. Code § 1788.50 et seq.", "Cal. Civ. Code § 1788.13"],
    sampleResult: {
      originalDebt: "$6,850.00",
      resolvedAmount: "$1,800.00",
      outcome: "Settled for 26% on manageable installment terms"
    }
  },
  {
    name: "Hunt & Henriques, Attorneys at Law",
    slug: "hunt-and-henriques",
    type: "Collection Law Firm",
    headquarters: "San Jose, CA",
    description: "Hunt & Henriques is one of the highest-volume collection law firms in California, representing major financial institutions and debt buyers in civil court actions.",
    typicalOriginalCreditors: ["Capital One", "Discover Bank", "Bank of America", "Synchrony Bank", "Midland Credit Management"],
    californiaCourts: ["Santa Clara County Superior Court", "Alameda County Superior Court", "San Francisco County Superior Court", "Los Angeles County Superior Court"],
    tactics: [
      "Rapid filing of limited civil complaints",
      "Prompt submission of Request for Entry of Default on day 31 if no response is filed",
      "Aggressive post-judgment wage garnishments and bank levies"
    ],
    defenses: [
      "Immediate filing of Judicial Council Answer (PLD-C-010) before 30-day cutoff",
      "Engage directly with managing attorneys to leverage litigation risks into substantial debt reductions",
      "Audit contract terms for arbitration clauses or billing error defense"
    ],
    californiaStatuteViolations: ["Cal. Civ. Proc. Code § 412.20", "Cal. Civ. Code § 1788.17"],
    sampleResult: {
      originalDebt: "$8,900.00",
      resolvedAmount: "$3,200.00",
      outcome: "Settled without trial; garnishment avoided"
    }
  },
  {
    name: "Mandarich Law Group, LLP",
    slug: "mandarich-law-group",
    type: "Collection Law Firm",
    headquarters: "Chatsworth, CA",
    description: "Mandarich Law Group represents national debt purchasers and lenders in collection lawsuits across Southern and Northern California courts.",
    typicalOriginalCreditors: ["Velocity Investments", "Crown Asset Management", "CACH, LLC", "U.S. Bank"],
    californiaCourts: ["Los Angeles County Superior Court", "San Diego County Superior Court", "Kern County Superior Court"],
    tactics: [
      "Aggressive court calendar appearances",
      "Filing motions for summary judgment supported by computerized business records affidavits"
    ],
    defenses: [
      "Dissect purchase contracts for non-assignment clauses",
      "Serve discovery requests exposing missing original loan documents",
      "Negotiate low lump-sum payoffs or zero-dollar dismissals"
    ],
    californiaStatuteViolations: ["Cal. Civ. Code § 1788.58", "Cal. Civ. Proc. Code § 437c"],
    sampleResult: {
      originalDebt: "$11,200.00",
      resolvedAmount: "$0.00",
      outcome: "Voluntary Dismissal with Prejudice after defense appearance"
    }
  },
  {
    name: "Zwicker & Associates, P.C.",
    slug: "zwicker-and-associates",
    type: "Collection Law Firm",
    headquarters: "Andover, MA (California offices in Anaheim and Concord)",
    description: "Zwicker & Associates is a national litigation firm that represents prime credit card issuers including American Express and Discover in high-stakes debt recovery.",
    typicalOriginalCreditors: ["American Express", "Discover Bank", "Upgrade", "Marcus by Goldman Sachs"],
    californiaCourts: ["Orange County Superior Court", "Los Angeles County Superior Court", "Contra Costa County Superior Court"],
    tactics: [
      "Direct lawsuit filings on behalf of original creditors with original cardholder agreements",
      "Demanding substantial settlements or full balance entries"
    ],
    defenses: [
      "Verify complete billing history and challenge unauthorized charges or late fee compounding",
      "Structure long-term interest-free settlement plans to prevent judgment entry",
      "Review cardholder agreement for binding private arbitration remedies"
    ],
    californiaStatuteViolations: ["Cal. Civ. Code § 1788.14", "Truth in Lending Act (TILA)"],
    sampleResult: {
      originalDebt: "$18,500.00",
      resolvedAmount: "$7,400.00",
      outcome: "Settled for 40% with zero judgment on client credit record"
    }
  },
  {
    name: "The Moore Law Group, APC",
    slug: "the-moore-law-group",
    type: "Collection Law Firm",
    headquarters: "Santa Ana, CA",
    description: "The Moore Law Group handles collections and lawsuits on behalf of creditors, credit card issuers, and debt buyers throughout California.",
    typicalOriginalCreditors: ["Citibank", "Barclays Bank", "U.S. Bank", "TD Bank USA"],
    californiaCourts: ["Orange County Superior Court", "San Bernardino County Superior Court", "Riverside County Superior Court"],
    tactics: [
      "Prompt litigation filings in local municipal districts",
      "Filing wage garnishment applications immediately after 30-day default window expires"
    ],
    defenses: [
      "File timely Answer denying common counts and account stated allegations",
      "Leverage local Orange County court presence to negotiate favorable client resolutions",
      "Enforce California exemption statutes on income and assets"
    ],
    californiaStatuteViolations: ["Cal. Civ. Proc. Code § 706.050", "Cal. Civ. Code § 1788.17"],
    sampleResult: {
      originalDebt: "$7,300.00",
      resolvedAmount: "$2,600.00",
      outcome: "Settled in full with flexible monthly payments"
    }
  },
  {
    name: "Patenaude & Felix, A.P.C.",
    slug: "patenaude-and-felix",
    type: "Collection Law Firm",
    headquarters: "San Diego, CA",
    description: "Patenaude & Felix is a debt collection law firm that represents national banks, auto lenders, and credit unions in debt recovery litigation across California.",
    typicalOriginalCreditors: ["JPMorgan Chase", "Capital One", "Navy Federal Credit Union", "TD Bank"],
    californiaCourts: ["San Diego County Superior Court", "Imperial County Superior Court", "San Bernardino County Superior Court"],
    tactics: [
      "Suing for auto loan deficiencies and high-balance credit cards",
      "Using aggressive collection letters threatening litigation prior to filing"
    ],
    defenses: [
      "Audit automobile repossession notice requirements under the California Rees-Levering Motor Vehicle Sales and Finance Act",
      "Demand proof of commercially reasonable resale of collateral",
      "Compel settlement at fraction of deficiency balance"
    ],
    californiaStatuteViolations: ["Cal. Civ. Code § 2981 et seq. (Rees-Levering Act)", "Cal. Civ. Code § 1788.17"],
    sampleResult: {
      originalDebt: "$14,900.00",
      resolvedAmount: "$4,100.00",
      outcome: "Settled deficiency claim; full dismissal filed with court"
    }
  },
  {
    name: "Harris & Zide, Attorneys at Law",
    slug: "harris-and-zide",
    type: "Collection Law Firm",
    headquarters: "San Mateo, CA",
    description: "Harris & Zide specializes in representing debt buyers who purchase distressed credit accounts and look to enforce judgments in California.",
    typicalOriginalCreditors: ["Cavalry SPV I", "Jefferson Capital Systems", "Crown Asset Management"],
    californiaCourts: ["Alameda County Superior Court", "Sacramento County Superior Court", "Santa Clara County Superior Court"],
    tactics: [
      "Executing post-judgment enforcement writs years after default judgment was taken",
      "Filing bank account levies without warning"
    ],
    defenses: [
      "File Motion to Vacate Default Judgment (CCP § 473(b) or CCP § 473.5) for improper service of process",
      "File Emergency Claim of Exemption (EJ-160) to recover levied bank funds",
      "Challenge stale judgments lacking timely renewal under CCP § 683.020"
    ],
    californiaStatuteViolations: ["Cal. Civ. Proc. Code § 473.5", "Cal. Civ. Proc. Code § 683.020"],
    sampleResult: {
      originalDebt: "$10,600.00",
      resolvedAmount: "$0.00",
      outcome: "Default Judgment Vacated; Lawsuit Dismissed with Prejudice"
    }
  },
  {
    name: "Cavalry SPV I, LLC",
    slug: "cavalry-spv-i",
    type: "Debt Buyer",
    parentCompany: "Cavalry Investments, LLC",
    headquarters: "Valhalla, NY (Files across California)",
    description: "Cavalry SPV I is a high-volume debt purchaser that buys delinquent credit card portfolios and files collection lawsuits in California Superior Courts.",
    typicalOriginalCreditors: ["Citibank", "Department Store Cards", "Synchrony Bank", "Comenity Capital"],
    californiaCourts: ["Los Angeles County Superior Court", "Orange County Superior Court", "Riverside County Superior Court"],
    tactics: [
      "Suing right before California's 4-year statute of limitations expires (CCP § 337)",
      "Attempting to prove debt ownership through minimal assignment schedules"
    ],
    defenses: [
      "Raise Statute of Limitations defense under California Code of Civil Procedure § 337 (4 years for breach of written contract)",
      "Strict enforcement of California Fair Debt Buying Practices Act disclosures",
      "Negotiate resolution before expensive court appearances"
    ],
    californiaStatuteViolations: ["Cal. Civ. Proc. Code § 337", "Cal. Civ. Code § 1788.58"],
    sampleResult: {
      originalDebt: "$8,100.00",
      resolvedAmount: "$1,900.00",
      outcome: "Settled for 23% of face value"
    }
  },
  {
    name: "Rory W. Clark, Attorney at Law",
    slug: "rory-clark",
    type: "Collection Law Firm",
    headquarters: "Woodland Hills, CA",
    description: "The Law Offices of Rory W. Clark represents debt buyers and creditors in Southern California debt collection lawsuits, often targeting unrepresented consumers.",
    typicalOriginalCreditors: ["Crown Asset Management", "Velocity Investments", "Galaxy Capital"],
    californiaCourts: ["Los Angeles County Superior Court", "Ventura County Superior Court"],
    tactics: ["Fast-track default judgment filings", "Enforcement of bank levies and garnishments"],
    defenses: ["Timely general denial", "Dispute of interest calculation", "Settlement negotiation"],
    californiaStatuteViolations: ["Cal. Civ. Code § 1788.17"],
    sampleResult: {
      originalDebt: "$5,400.00",
      resolvedAmount: "$1,200.00",
      outcome: "Settled without trial"
    }
  },
  {
    name: "CIR Law Offices, LLP",
    slug: "cir-law-offices",
    type: "Collection Law Firm",
    headquarters: "San Diego, CA",
    description: "CIR Law Offices handles collection lawsuits across California for institutional debt owners, credit unions, and medical bill purchasers.",
    typicalOriginalCreditors: ["Credit Unions", "Medical Providers", "Regional Banks"],
    californiaCourts: ["San Diego County Superior Court", "Riverside County Superior Court"],
    tactics: ["Pursuing consumer debts with high collection fee markups", "Garnishments"],
    defenses: ["Audit of fee agreements", "Demurrer for failure to state specific facts", "Negotiated discount"],
    californiaStatuteViolations: ["Cal. Civ. Code § 1788.14"],
    sampleResult: {
      originalDebt: "$6,900.00",
      resolvedAmount: "$2,100.00",
      outcome: "Settled for 30%"
    }
  },
  {
    name: "JH Portfolio Debt Equities, LLC",
    slug: "jh-portfolio-debt-equities",
    type: "Debt Buyer",
    headquarters: "San Jose, CA",
    description: "JH Portfolio acquires older consumer debt and employs California collection firms to sue consumers in limited civil actions.",
    typicalOriginalCreditors: ["Fintech Personal Loans", "Payday Loan Portfolios", "Credit Cards"],
    californiaCourts: ["Santa Clara County Superior Court", "Alameda County Superior Court"],
    tactics: ["Suing on aging balances", "Demanding quick payment agreements"],
    defenses: ["Statute of limitations check", "Chain of custody evidentiary challenge"],
    californiaStatuteViolations: ["Cal. Civ. Code § 1788.50"],
    sampleResult: {
      originalDebt: "$4,800.00",
      resolvedAmount: "$0.00",
      outcome: "Dismissed due to missing chain of title documents"
    }
  },
  {
    name: "National Collegiate Student Loan Trust (NCSLT)",
    slug: "national-collegiate-student-loan-trust",
    type: "Debt Buyer",
    headquarters: "Wilmington, DE (Litigates statewide in California)",
    description: "A group of securitization trusts that purchased private student loans. NCSLT routinely sues student borrowers across California, frequently lacking complete loan promissory notes and assignment chains.",
    typicalOriginalCreditors: ["Charter One", "Bank of America", "Union Federal Savings Bank"],
    californiaCourts: ["Statewide California Superior Courts"],
    tactics: ["Filing large-dollar lawsuits ($20,000 to $100,000+)", "Relying on generic trust pooling agreements"],
    defenses: [
      "Demand proof that the specific student loan was properly transferred into the named trust before closing date",
      "Object to robo-signed servicing declarations",
      "Force dismissal with prejudice due to evidentiary collapse"
    ],
    californiaStatuteViolations: ["Cal. Evid. Code § 1271", "Cal. Civ. Code § 1788.58"],
    sampleResult: {
      originalDebt: "$38,400.00",
      resolvedAmount: "$0.00",
      outcome: "Complete Dismissal with Prejudice (Los Angeles Superior Court)"
    }
  },
  {
    name: "Capital One, N.A. (Direct Litigation)",
    slug: "capital-one",
    type: "Original Creditor Litigation",
    parentCompany: "Capital One Financial Corporation (NYSE: COF)",
    headquarters: "McLean, VA (Retains CA law firms)",
    description: "Capital One sues delinquent California cardholders directly as the original creditor, usually through retained outside collection counsel. Because the bank is suing on its own account, standing is rarely the issue; the fight is over the balance, the interest and fees charged, the cardholder agreement, and the age of the debt.",
    typicalOriginalCreditors: ["Capital One Quicksilver", "Capital One Platinum", "Capital One Spark Business", "Capital One Savor", "Capital One Venture"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: [
      "Suing on account-stated and breach-of-contract theories supported by a records-custodian declaration and account statements",
      "Quickly moving for default, or for summary judgment if an Answer is filed without supporting evidence",
      "Pursuing statutory interest and costs once judgment is entered"
    ],
    defenses: [
      "Demand the signed or governing cardholder agreement and every monthly statement; an account-stated claim needs proof you received and accepted the statements",
      "Audit the balance: separate principal from interest, late fees and over-limit fees, and challenge amounts that the agreement does not authorize",
      "Check the date of last payment against the four-year written-contract limitations period (Code Civ. Proc. § 337)",
      "Evaluate whether the cardholder agreement contains an arbitration clause and whether it was waived by the bank's choice to litigate",
      "Negotiate a structured settlement before default (often 40% to 50% of the balance) or assert hardship for a reduced lump sum"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act reaches creditors collecting their own debts)",
      "15 U.S.C. § 1692e and § 1692f (FDCPA applies to retained collection law firms)",
      "Cal. Civ. Proc. Code § 412.20"
    ],
    sampleResult: {
      originalDebt: "$9,100.00",
      resolvedAmount: "$3,600.00",
      outcome: "Settled for 39% over 12 interest-free months"
    }
  },
  {
    name: "Citibank, N.A. (Direct Litigation)",
    slug: "citibank",
    type: "Original Creditor Litigation",
    headquarters: "Sioux Falls, SD",
    description: "Citibank files direct debt recovery lawsuits against California consumers using high-volume collection litigation partners.",
    typicalOriginalCreditors: ["Citi Double Cash", "Citi Diamond Preferred", "Costco Anywhere Visa"],
    californiaCourts: ["Orange County Superior Court", "Los Angeles County Superior Court"],
    tactics: ["Using standardized declarations of records custodians", "Demanding statutory interest"],
    defenses: ["Arbitration clause invocation", "Settlement negotiation before trial call"],
    californiaStatuteViolations: ["Cal. Civ. Code § 1788.17"],
    sampleResult: {
      originalDebt: "$15,200.00",
      resolvedAmount: "$5,500.00",
      outcome: "Settled for 36% without judgment"
    }
  },
  {
    name: "American Express National Bank",
    slug: "american-express",
    type: "Original Creditor Litigation",
    headquarters: "New York, NY",
    description: "American Express retains firms like Zwicker & Associates to sue California cardholders for substantial personal and business card balances.",
    typicalOriginalCreditors: ["Amex Platinum", "Amex Gold", "Blue Cash Everyday", "Business Gold"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: ["Aggressive court appearances", "High settlement threshold demands"],
    defenses: ["Enforce cardholder arbitration agreements", "Audit disputed charges and fee calculations"],
    californiaStatuteViolations: ["Federal Truth in Lending Act"],
    sampleResult: {
      originalDebt: "$24,500.00",
      resolvedAmount: "$9,800.00",
      outcome: "Settled for 40% with zero public judgment"
    }
  },
  {
    name: "Discover Bank",
    slug: "discover-bank",
    type: "Original Creditor Litigation",
    parentCompany: "Discover Financial Services (now part of Capital One Financial Corporation)",
    headquarters: "Riverwoods, IL (Discover Bank is chartered in Greenwood, DE)",
    description: "Discover Bank sues delinquent California cardholders and personal-loan borrowers as the original creditor, typically through retained collection law firms. Discover's corporate parent was acquired by Capital One in 2025, so expect continuing changes in servicing and litigation counsel; always confirm who the named plaintiff is on your summons.",
    typicalOriginalCreditors: ["Discover it Card", "Discover Personal Loans", "Discover Student Loans (private)"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: [
      "Filing standardized breach-of-contract and account-stated complaints through retained counsel",
      "Seeking a fast default when the Answer deadline is missed",
      "Supporting claims with a records-custodian declaration and account statements"
    ],
    defenses: [
      "File a timely Answer so no default can be entered (30 calendar days, Code Civ. Proc. § 412.20)",
      "Demand the cardholder or loan agreement and complete statement history; test the interest and fee computations",
      "Check the last-payment date against the four-year limitations period (Code Civ. Proc. § 337)",
      "Negotiate at the pre-trial settlement conference once the plaintiff must prove its documents"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act reaches creditors collecting their own debts)",
      "Cal. Civ. Proc. Code § 412.20"
    ],
    sampleResult: {
      originalDebt: "$7,900.00",
      resolvedAmount: "$3,100.00",
      outcome: "Settled for 39% payable over 18 months"
    }
  },
  {
    name: "Crown Asset Management, LLC",
    slug: "crown-asset-management",
    type: "Debt Buyer",
    headquarters: "Duluth, GA",
    description: "Crown Asset Management purchases distressed debt portfolios from banks and online lenders, initiating collection actions in California.",
    typicalOriginalCreditors: ["LendingClub", "Prosper", "Regional Banks"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: ["Litigating through contract law firms like Mandarich and Rory Clark"],
    defenses: ["Expose missing loan origination documents and licensing compliance"],
    californiaStatuteViolations: ["Cal. Civ. Code § 1788.58"],
    sampleResult: {
      originalDebt: "$10,200.00",
      resolvedAmount: "$2,800.00",
      outcome: "Settled for 27% with complete release"
    }
  },
  {
    name: "Velocity Investments, LLC",
    slug: "velocity-investments",
    type: "Debt Buyer",
    headquarters: "Wall, NJ",
    description: "Velocity Investments buys charged-off consumer installment loans and credit lines, then hires California litigation attorneys to sue. Its portfolios skew toward online and fintech lenders, so these cases usually turn on whether the original loan was validly formed electronically and whether the chain of assignment is documented.",
    typicalOriginalCreditors: ["Upstart", "Prosper", "LendingClub", "Avant", "Online installment lenders"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: [
      "Filing breach-of-contract lawsuits that rely on electronically signed loan agreements",
      "Attaching generic bills of sale that do not identify your specific account",
      "Relying on a records-custodian declaration from someone with no personal knowledge of the original lender's systems"
    ],
    defenses: [
      "Challenge authenticity and attribution of the electronic signature under the Uniform Electronic Transactions Act (Civ. Code § 1633.9)",
      "Demand the complete chain of title; a debt buyer must plead the specific facts required by Civ. Code § 1788.58",
      "Verify that the original lender held the California license required to make the loan, since lending without one can limit enforceability",
      "Check the last-payment date against the four-year limitations period (Code Civ. Proc. § 337)"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.58 (Mandatory lawsuit documentation requirements)",
      "Cal. Civ. Code § 1633.9 (Attribution of electronic signatures under UETA)",
      "Cal. Civ. Code § 1788.52"
    ],
    sampleResult: {
      originalDebt: "$13,400.00",
      resolvedAmount: "$3,500.00",
      outcome: "Settled for 26%"
    }
  },
  {
    name: "Jefferson Capital Systems, LLC",
    slug: "jefferson-capital-systems",
    type: "Debt Buyer",
    parentCompany: "Jefferson Capital, Inc.",
    headquarters: "St. Cloud, MN (Collects in California)",
    description: "Jefferson Capital Systems buys charged-off consumer receivables, including credit card and personal-loan accounts, and collects them through its own call centers and retained law firms. As a debt buyer collecting in California it is covered by the California Fair Debt Buying Practices Act and the Rosenthal Act.",
    typicalOriginalCreditors: ["Credit card issuers", "Personal installment lenders", "Retail store card issuers"],
    californiaCourts: ["Los Angeles County Superior Court", "Orange County Superior Court", "San Diego County Superior Court"],
    tactics: [
      "Pleading common counts (account stated, money lent) in a short form complaint",
      "Seeking default judgment on a Request for Entry of Default (Form CIV-100) when no Answer is filed within 30 days",
      "Relying on declarations that summarize purchase records instead of attaching account-level documents"
    ],
    defenses: [
      "Demand proof the plaintiff owns this specific account: the bill of sale, the schedule listing your account, and every prior assignment",
      "Test the complaint against the pleading requirements of Civ. Code § 1788.58",
      "Challenge the balance, including post-charge-off interest and fees that the original agreement does not support",
      "Evaluate the date of last payment against the four-year limitations period (Code Civ. Proc. § 337)"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.52",
      "Cal. Civ. Code § 1788.58",
      "Cal. Civ. Code § 1788.17 (Rosenthal Act incorporation of FDCPA)"
    ]
  },
  {
    name: "Unifund CCR, LLC",
    slug: "unifund-ccr",
    type: "Debt Buyer",
    parentCompany: "Unifund Corporation (privately held)",
    headquarters: "Cincinnati, OH (Collects in California)",
    description: "Unifund CCR buys portfolios of charged-off consumer credit card debt, often older accounts, and collects through retained attorneys. With older debt, the first questions are whether the four-year limitations period has already run and whether Unifund can document each link in the chain of ownership.",
    typicalOriginalCreditors: ["Credit card issuers (varies by portfolio)", "Retail store card issuers"],
    californiaCourts: ["Los Angeles County Superior Court", "San Bernardino County Superior Court", "Riverside County Superior Court"],
    tactics: [
      "Suing on aged accounts and relying on the consumer not to raise the statute of limitations",
      "Filing form complaints supported by an assignment affidavit instead of account-level proof",
      "Seeking default judgment and post-judgment enforcement quickly after day 30"
    ],
    defenses: [
      "Raise the statute of limitations as an affirmative defense: four years from breach for written contracts (Code Civ. Proc. § 337)",
      "Suing or threatening to sue on a debt known to be time-barred can itself violate the Rosenthal Act and the FDCPA (Civ. Code § 1788.17; 15 U.S.C. § 1692e(5))",
      "Demand each assignment in the chain and a schedule that identifies your account number",
      "Beware of payments or written acknowledgments that may restart the clock; do not make them without legal advice"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.52",
      "Cal. Civ. Code § 1788.58",
      "Cal. Civ. Proc. Code § 337"
    ]
  },
  {
    name: "JPMorgan Chase Bank, N.A. (Chase Card Services)",
    slug: "chase-bank",
    type: "Original Creditor Litigation",
    parentCompany: "JPMorgan Chase & Co. (NYSE: JPM)",
    headquarters: "New York, NY (Retains CA law firms)",
    description: "Chase is the original creditor on its own credit cards, auto loans and personal lines of credit. When a California cardholder stops paying, Chase may sue directly through retained outside counsel or charge the account off and sell it to a debt buyer. If you are sued, the summons will tell you which one it is.",
    typicalOriginalCreditors: ["Chase Freedom", "Chase Sapphire", "Chase Slate", "Chase co-branded airline and hotel cards", "Chase personal and business credit lines"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: [
      "Retaining outside collection counsel to file breach-of-contract and account-stated complaints",
      "Supporting claims with a records-custodian declaration and monthly statements",
      "Seeking judgment promptly when no Answer is filed, then pursuing wage garnishment or bank levy"
    ],
    defenses: [
      "Confirm the plaintiff: if Chase sold the account, the named plaintiff must be able to prove ownership under Civ. Code § 1788.58",
      "Demand the cardholder agreement, application and full statement history; challenge fees and interest the agreement does not authorize",
      "Check the last-payment date against the four-year limitations period (Code Civ. Proc. § 337)",
      "Review the agreement for an arbitration clause and consider whether it is advantageous to invoke it",
      "Negotiate a reduced lump-sum or a structured settlement before trial"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act reaches creditors collecting their own debts)",
      "15 U.S.C. § 1692e and § 1692f (FDCPA applies to retained collection law firms)",
      "Cal. Civ. Proc. Code § 412.20"
    ]
  },
  {
    name: "Synchrony Bank",
    slug: "synchrony-bank",
    type: "Original Creditor Litigation",
    parentCompany: "Synchrony Financial (NYSE: SYF)",
    headquarters: "Stamford, CT (Retains CA law firms)",
    description: "Synchrony Bank issues private-label and co-branded store cards and financing accounts for retailers and online platforms. Many delinquent Synchrony accounts are sold to debt buyers, so a California consumer may be sued by Synchrony itself or by an assignee; the named plaintiff determines which legal rules and defenses matter most.",
    typicalOriginalCreditors: ["PayPal Credit", "Amazon Store Card", "Lowe's Advantage", "Sam's Club Mastercard", "CareCredit", "Old Navy and Gap cards"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: [
      "Filing form complaints through retained counsel when Synchrony keeps the account",
      "Selling charged-off store-card accounts in bulk to debt buyers who then file suit",
      "Supporting claims with a records-custodian declaration and account statements"
    ],
    defenses: [
      "Identify who currently owns the account; if it was sold, the plaintiff must plead and prove the assignment (Civ. Code § 1788.58)",
      "Demand the credit application and cardholder agreement; if the account carried promotional deferred-interest financing, audit exactly how and when the deferred interest was charged",
      "Check the last-payment date against the four-year limitations period (Code Civ. Proc. § 337)",
      "Negotiate a reduced lump-sum or payment plan before the case is set for trial"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act reaches creditors collecting their own debts)",
      "Cal. Civ. Code § 1788.58 (when the plaintiff is a debt buyer)",
      "Cal. Civ. Proc. Code § 412.20"
    ]
  },
  {
    name: "Gurstel Law Firm, P.C.",
    slug: "gurstel-law-firm",
    type: "Collection Law Firm",
    headquarters: "Golden Valley, MN (California offices & statewide filings)",
    description: "Gurstel Law Firm, P.C. is a multi-state creditors' rights law firm that files high volumes of debt collection lawsuits across California Superior Courts on behalf of original banks, online lenders, and debt buyers.",
    typicalOriginalCreditors: ["Capital One", "Citibank", "Synchrony Bank", "Wells Fargo", "American Express", "Cavalry SPV I"],
    californiaCourts: ["Los Angeles County Superior Court", "Orange County Superior Court", "San Diego County Superior Court", "Riverside County Superior Court", "Sacramento County Superior Court"],
    tactics: [
      "Filing standardized limited civil breach-of-contract and account-stated complaints at scale",
      "Moving rapidly for entry of default judgment once the 30-day response window expires",
      "Enforcing entered judgments through Earnings Withholding Orders (wage garnishments) and bank levies"
    ],
    defenses: [
      "File a timely formal Answer (Form PLD-C-010) within 30 days of personal service to block default judgment",
      "Audit whether the named client is an original creditor or debt buyer subject to Cal. Civ. Code § 1788.58 documentation mandates",
      "Serve formal discovery requiring the signed contract, complete statement history, and chain of assignment",
      "Leverage litigation defenses to negotiate a reduced lump-sum or affordable structured settlement"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Proc. Code § 412.20 (30-day response deadline)",
      "Cal. Civ. Code § 1788.17 (Rosenthal Act / FDCPA incorporation)",
      "15 U.S.C. § 1692e and § 1692f (FDCPA)"
    ]
  },
  {
    name: "Suttell & Hammer, APC",
    slug: "suttell-and-hammer",
    type: "Collection Law Firm",
    headquarters: "Bellevue, WA (California offices & statewide litigation)",
    description: "Suttell & Hammer, APC is a regional debt collection law firm active throughout California Superior Courts, frequently representing major credit card issuers, auto lenders, and third-party debt buyers.",
    typicalOriginalCreditors: ["Discover Bank", "Bank of America", "Capital One", "JPMorgan Chase Bank", "Midland Credit Management", "Portfolio Recovery Associates"],
    californiaCourts: ["Los Angeles County Superior Court", "Orange County Superior Court", "Santa Clara County Superior Court", "Alameda County Superior Court", "San Bernardino County Superior Court"],
    tactics: [
      "Filing volume collection complaints relying on billing-statement attachments and custodian declarations",
      "Seeking post-judgment wage garnishments, bank account levies, and Abstracts of Judgment against real property",
      "Pressuring unrepresented defendants into stipulated judgments carrying full balances"
    ],
    defenses: [
      "Block default judgment immediately by filing a California Superior Court Answer before day 30",
      "Demand complete evidentiary foundation under Cal. Evid. Code § 1271 and challenge out-of-state declarations",
      "Verify the four-year California statute of limitations (Cal. Civ. Proc. Code § 337) from the date of last payment",
      "Avoid signing unfavorable stipulated judgments without attorney review; negotiate a discounted resolution instead"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Proc. Code § 412.20",
      "Cal. Civ. Code § 1788.17 (Rosenthal Fair Debt Collection Practices Act)",
      "Cal. Civ. Proc. Code § 337 (4-year statute of limitations)"
    ]
  },
  {
    name: "Scott & Associates, P.C.",
    slug: "scott-and-associates",
    type: "Collection Law Firm",
    headquarters: "Carrollton, TX (Files statewide in California)",
    description: "Scott & Associates, P.C. is a national debt collection litigation firm representing debt buyers and financial institutions in California civil lawsuits, often pursuing charged-off credit card and personal loan balances.",
    typicalOriginalCreditors: ["Midland Credit Management", "LVNV Funding", "Crown Asset Management", "Jefferson Capital Systems", "Citibank"],
    californiaCourts: ["Los Angeles County Superior Court", "San Diego County Superior Court", "Riverside County Superior Court", "Sacramento County Superior Court", "Fresno County Superior Court"],
    tactics: [
      "Filing high-volume debt buyer complaints across California limited civil courts",
      "Relying on standardized declarations and account summaries when defendants fail to contest the claim",
      "Pursuing rapid default judgments and wage garnishments if no Answer is filed"
    ],
    defenses: [
      "Challenge debt-buyer pleading compliance under the California Fair Debt Buying Practices Act (Cal. Civ. Code § 1788.58)",
      "Demand unredacted bills of sale, assignment chains, and original account agreements in discovery",
      "Inspect proof of service closely if a default judgment was entered without actual notice (CCP § 473.5)",
      "Negotiate a reduced settlement once plaintiff faces real evidentiary proof burdens"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.58 (CFDBPA mandatory complaint documentation)",
      "Cal. Civ. Code § 1788.17",
      "15 U.S.C. § 1692e"
    ]
  },
  {
    name: "Winn Law Group, APC",
    slug: "winn-law-group",
    type: "Collection Law Firm",
    headquarters: "Fullerton, CA",
    description: "Winn Law Group, APC is a Southern California debt collection law firm based in Orange County that files thousands of credit card, personal loan, and debt-buyer lawsuits across California courts.",
    typicalOriginalCreditors: ["Cavalry SPV I", "Capital One", "Synchrony Bank", "Citibank", "Bank of America", "Midland Credit Management"],
    californiaCourts: ["Orange County Superior Court", "Los Angeles County Superior Court", "Riverside County Superior Court", "San Bernardino County Superior Court", "San Diego County Superior Court"],
    tactics: [
      "Frequent filings in Orange County and Los Angeles Superior Courts for major banks and debt buyers",
      "Requesting default judgment immediately after the 30-day statutory deadline lapses",
      "Recording Abstracts of Judgment and issuing bank levies and wage garnishments on entered judgments"
    ],
    defenses: [
      "Respond formally within 30 calendar days to preserve all affirmative defenses and prevent default",
      "Audit plaintiff's standing, assignment documents, and calculation of interest and late fees",
      "Raise Fair Debt Buying Practices Act defenses where Winn Law Group represents an assignee or debt buyer",
      "Engage experienced California defense counsel to pursue dismissal or discounted settlement terms"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Proc. Code § 412.20",
      "Cal. Civ. Code § 1788.50 et seq.",
      "Cal. Civ. Code § 1788.17"
    ]
  },
  {
    name: "OneMain Financial",
    slug: "onemain-financial",
    type: "Original Creditor Litigation",
    parentCompany: "OneMain Holdings, Inc. (NYSE: OMF)",
    headquarters: "Evansville, IN (Branches and filings across California)",
    description: "OneMain Financial originates high-interest installment personal loans and vehicle-secured personal loans in California. When a borrower falls behind, OneMain may sue directly through retained California counsel or assign the account to a debt buyer.",
    typicalOriginalCreditors: ["OneMain Financial Personal Loans", "OneMain Secured Installment Loans", "Springleaf Financial"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: [
      "Filing breach-of-contract complaints seeking remaining principal, accrued interest, and collection costs",
      "Including add-on insurance or ancillary product charges in the claimed balance",
      "Pursuing deficiency balances if a vehicle securing the loan was repossessed and sold"
    ],
    defenses: [
      "Audit the loan contract, payment ledger, and interest/fee calculations under California Financing Law",
      "If a vehicle was repossessed, audit compliance with California post-repossession notice rules (Rees-Levering / UCC)",
      "Verify whether OneMain still owns the loan or sold it to a debt buyer subject to Cal. Civ. Code § 1788.58",
      "File a timely Answer within 30 days and negotiate a reduced payoff or manageable payment terms"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act applies to original creditors)",
      "Cal. Civ. Proc. Code § 337 (4-year statute of limitations)",
      "Cal. Civ. Proc. Code § 412.20"
    ]
  },
  {
    name: "SoFi Lending Corp.",
    slug: "sofi-lending",
    type: "Original Creditor Litigation",
    parentCompany: "SoFi Technologies, Inc. (NASDAQ: SOFI)",
    headquarters: "San Francisco, CA",
    description: "SoFi Lending Corp. (SoFi Bank, N.A.) originates large unsecured personal loans, credit cards, and private student loan refinances. Because SoFi balances frequently exceed $15,000 to $50,000, lawsuits are often filed in unlimited or upper limited civil divisions.",
    typicalOriginalCreditors: ["SoFi Personal Loans", "SoFi Credit Card", "SoFi Private Student Loan Refinance"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: [
      "Filing breach-of-contract suits through national collection firms on high-balance unsecured personal loans",
      "Relying on electronically signed promissory notes and automated payment ledgers",
      "Seeking full balance judgments that can trigger substantial wage garnishments or real-property liens"
    ],
    defenses: [
      "File a formal Answer within 30 days to stop default judgment and protect income and bank accounts",
      "Examine the electronic loan agreement for binding arbitration clauses and exact fee/interest terms",
      "Audit the complete payment history and confirm chain of ownership if securitized or transferred to a trust",
      "Use litigation defense leverage to negotiate a reduced lump-sum or structured settlement"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act)",
      "Cal. Civ. Proc. Code § 412.20",
      "Cal. Civ. Proc. Code § 337"
    ]
  },
  {
    name: "Navy Federal Credit Union",
    slug: "navy-federal-credit-union",
    type: "Original Creditor Litigation",
    headquarters: "Vienna, VA (Retains California collection counsel)",
    description: "Navy Federal Credit Union serves military members, veterans, and their families with credit cards, personal loans, and auto financing. Delinquent California accounts are frequently litigated through retained collection law firms.",
    typicalOriginalCreditors: ["Navy Federal Credit Cards", "Navy Federal Personal Loans", "Navy Federal Auto Loans"],
    californiaCourts: ["San Diego County Superior Court", "Orange County Superior Court", "Los Angeles County Superior Court", "Riverside County Superior Court", "Statewide Superior Courts"],
    tactics: [
      "Filing breach-of-contract suits in California counties with large military and veteran communities such as San Diego and Riverside",
      "Exercising cross-collateralization or statutory setoff clauses across linked deposit accounts",
      "Pursuing auto deficiency claims after vehicle repossession"
    ],
    defenses: [
      "Check active-duty Servicemembers Civil Relief Act (SCRA) protections, interest caps, and default-judgment bars",
      "Verify VA disability and protected military benefit exemptions against bank levies and garnishments",
      "Audit auto-loan deficiency notices strictly under California's Rees-Levering Act (Cal. Civ. Code § 2983.2)",
      "File an Answer within 30 days and negotiate reduced resolution terms before judgment"
    ],
    californiaStatuteViolations: [
      "50 U.S.C. § 3901 et seq. (Servicemembers Civil Relief Act)",
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act)",
      "Cal. Civ. Code § 2983.2 (Rees-Levering Auto Deficiency Notice)"
    ]
  },
  {
    name: "Ally Financial",
    slug: "ally-financial",
    type: "Original Creditor Litigation",
    parentCompany: "Ally Financial Inc. (NYSE: ALLY)",
    headquarters: "Detroit, MI (Files statewide in California)",
    description: "Ally Financial is one of the largest auto lenders in the United States. In California, Ally frequently files deficiency lawsuits after repossessing and auctioning a financed vehicle, seeking the difference between the loan balance and auction proceeds.",
    typicalOriginalCreditors: ["Ally Auto Finance", "Ally Bank Credit Cards", "Ally Personal Loans"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: [
      "Suing California drivers for auto loan deficiency balances months or years after repossession",
      "Adding repossession, storage, auction, and attorney fees onto the claimed deficiency",
      "Seeking default judgments to garnish wages or freeze bank accounts"
    ],
    defenses: [
      "Audit Ally's post-repossession Notice of Intent to Dispose under California's Rees-Levering Motor Vehicle Sales Finance Act (Cal. Civ. Code § 2983.2) — any statutory defect can bar a deficiency judgment completely",
      "Challenge commercial reasonableness of the vehicle auction sale and itemized repossession fees",
      "Verify the four-year statute of limitations (Cal. Civ. Proc. Code § 337)",
      "File a timely Answer within 30 days and leverage statutory defects for dismissal or steep reduction"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 2983.2 (Rees-Levering Act — strict deficiency bar for defective notices)",
      "Cal. Com. Code § 9610 (Commercially reasonable disposition of collateral)",
      "Cal. Civ. Code § 1788.2(c)"
    ]
  },
  {
    name: "Santander Consumer USA",
    slug: "santander-consumer-usa",
    type: "Original Creditor Litigation",
    parentCompany: "Santander Holdings USA",
    headquarters: "Dallas, TX (Files statewide in California)",
    description: "Santander Consumer USA is a major subprime and near-prime auto finance lender. California lawsuits involving Santander — or debt buyers that purchased Santander accounts — commonly center on post-repossession auto deficiency balances.",
    typicalOriginalCreditors: ["Santander Auto Finance", "Chrysler Capital", "RoadLoans"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: [
      "Filing deficiency lawsuits after voluntary surrenders or involuntary vehicle repossessions",
      "Selling charged-off auto deficiency accounts to debt buyers such as LVNV Funding or Jefferson Capital",
      "Seeking default judgments when borrowers assume surrendering the car ended their liability"
    ],
    defenses: [
      "Audit the Notice of Intent to Dispose strictly under California's Rees-Levering Act (Cal. Civ. Code § 2983.2) — defective notices eliminate the right to collect a deficiency",
      "If sued by a debt buyer instead of Santander, enforce Cal. Civ. Code § 1788.58 chain-of-title requirements",
      "Challenge inflated repossession, transport, and auction fees as well as GAP insurance credit omissions",
      "Respond within 30 days to block default and negotiate dismissal or reduced settlement"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 2983.2 (Rees-Levering Act)",
      "Cal. Civ. Code § 1788.58 (when assigned to a debt buyer)",
      "Cal. Civ. Code § 1788.2(c)"
    ]
  },
  {
    name: "Credit Acceptance Corporation",
    slug: "credit-acceptance",
    type: "Original Creditor Litigation",
    parentCompany: "Credit Acceptance Corporation (NASDAQ: CACC)",
    headquarters: "Southfield, MI (Files statewide in California)",
    description: "Credit Acceptance Corporation finances subprime auto retail installment contracts through independent California dealerships and actively litigates post-repossession deficiency claims through California collection counsel.",
    typicalOriginalCreditors: ["Credit Acceptance Auto Contracts"],
    californiaCourts: ["Los Angeles County Superior Court", "San Bernardino County Superior Court", "Riverside County Superior Court", "Sacramento County Superior Court", "Statewide Superior Courts"],
    tactics: [
      "Filing auto deficiency lawsuits shortly after vehicle repossession and wholesale auction",
      "Pursuing wage garnishments and bank levies promptly after obtaining default judgments",
      "Reliance on dealership-assigned retail installment sale contracts"
    ],
    defenses: [
      "Inspect the post-repossession notice line-by-line under Cal. Civ. Code § 2983.2 (Rees-Levering Act) for mandatory disclosures and timing",
      "Review the underlying retail installment contract for arbitration clauses and dealership disclosure errors",
      "Verify full credit for unearned finance charges, service contracts, and GAP refunds",
      "File a timely Answer within 30 days to prevent default judgment and build settlement leverage"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 2983.2 (Rees-Levering Act)",
      "Cal. Civ. Code § 2981 et seq. (Automobile Sales Finance Act)",
      "Cal. Civ. Code § 1788.2(c)"
    ]
  },
  {
    name: "Westlake Financial Services",
    slug: "westlake-financial",
    type: "Original Creditor Litigation",
    parentCompany: "Nowlake Technology / Hankey Group",
    headquarters: "Los Angeles, CA",
    description: "Westlake Financial Services is a Los Angeles-headquartered auto finance company that purchases retail installment contracts from California dealers and pursues deficiency lawsuits and judgment enforcement statewide.",
    typicalOriginalCreditors: ["Westlake Financial Auto Loans", "Western Funding", "LoanCenter"],
    californiaCourts: ["Los Angeles County Superior Court", "Orange County Superior Court", "Riverside County Superior Court", "San Bernardino County Superior Court", "Statewide Superior Courts"],
    tactics: [
      "Litigating auto loan deficiency balances in Los Angeles and across California Superior Courts",
      "Using in-house legal teams and outside collection firms to seek rapid defaults",
      "Enforcing entered judgments via wage garnishment and bank levies"
    ],
    defenses: [
      "Enforce California's strict Rees-Levering post-repossession notice rules (Cal. Civ. Code § 2983.2)",
      "Audit contract disclosures, add-on cancellation credits (GAP/warranty), and auction accounting",
      "Verify the four-year statute of limitations and whether an arbitration clause applies",
      "Respond within 30 days to protect paychecks and bank accounts while negotiating resolution"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 2983.2 (Rees-Levering Act)",
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act)",
      "Cal. Civ. Proc. Code § 412.20"
    ]
  },
  {
    name: "LendingClub Corporation",
    slug: "lendingclub",
    type: "Original Creditor Litigation",
    parentCompany: "LendingClub Bank, N.A. (NYSE: LC)",
    headquarters: "San Francisco, CA",
    description: "LendingClub originates unsecured online personal loans and debt consolidation loans. Delinquent California accounts are either litigated by retained counsel or sold in bulk to third-party debt buyers such as Velocity Investments, Crown Asset Management, or LVNV Funding.",
    typicalOriginalCreditors: ["LendingClub Personal Loans", "WebBank / LendingClub Platform Loans"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: [
      "Assigning charged-off online personal loans through WebBank -> LendingClub -> third-party debt buyers",
      "Relying on digital borrower agreements and electronic certificates of loan sale",
      "Pursuing high-balance personal loan claims where default leads quickly to wage garnishment"
    ],
    defenses: [
      "Check the named plaintiff: because many LendingClub loans pass through WebBank and multiple buyers, demand unbroken chain-of-title proof under Cal. Civ. Code § 1788.58",
      "Challenge authentication of electronic loan agreements and computerized transfer logs under Cal. Evid. Code § 1271",
      "Review the borrower agreement for binding arbitration provisions and verify the 4-year statute of limitations",
      "File a timely Answer within 30 days to stop default judgment and negotiate a discounted resolution"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.58 (when sued by a debt buyer)",
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act)",
      "Cal. Civ. Proc. Code § 337"
    ]
  },
  {
    name: "Rausch Sturm LLP",
    slug: "rausch-sturm",
    type: "Collection Law Firm",
    headquarters: "Brookfield, WI (California Litigation Offices)",
    description: "Rausch Sturm LLP is a high-volume national creditors' rights law firm that files thousands of limited and unlimited civil collection lawsuits across California Superior Courts on behalf of major banks and debt buyers.",
    typicalOriginalCreditors: ["TD Bank / Target Card", "Capital One", "Bank of America", "Midland Credit Management", "Discover Bank"],
    californiaCourts: ["Los Angeles County Superior Court", "Orange County Superior Court", "San Diego County Superior Court", "Riverside County Superior Court", "Sacramento County Superior Court"],
    tactics: [
      "Filing standardized breach-of-contract and account-stated complaints across California courts",
      "Moving rapidly for default judgment if no formal Answer is filed within 30 calendar days",
      "Using post-judgment wage garnishments and bank levies when consumers fail to respond"
    ],
    defenses: [
      "File a timely Judicial Council Answer (Form PLD-C-010) within 30 days to prevent default judgment",
      "Demand authenticated account statements, signed agreements, and complete chain-of-title exhibits in discovery",
      "Audit compliance with California Fair Debt Buying Practices Act (Cal. Civ. Code § 1788.58) when suing for a debt buyer",
      "Leverage litigation defenses to negotiate a reduced settlement or pursue dismissal where supported by the record"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.58 (CFDBPA pleading requirements for debt buyer clients)",
      "Cal. Civ. Code § 1788.17 (Rosenthal Act)",
      "15 U.S.C. § 1692e"
    ]
  },
  {
    name: "Persolve Legal Group, LLP",
    slug: "persolve-legal-group",
    type: "Collection Law Firm",
    headquarters: "Chatsworth, CA",
    description: "Persolve Legal Group, LLP is a California-based collection law firm focused on consumer debt buyer litigation, credit card balances, and auto loan deficiency lawsuits across California Superior Courts.",
    typicalOriginalCreditors: ["Persolve Recoveries, LLC", "Auto Finance Companies", "Regional Credit Unions", "Third-Party Debt Buyers"],
    californiaCourts: ["Los Angeles County Superior Court", "San Bernardino County Superior Court", "Riverside County Superior Court", "Orange County Superior Court"],
    tactics: [
      "Litigating assigned auto deficiency and credit card accounts purchased by affiliated debt buyers",
      "Relying on standardized declarations and account summaries to support default or summary judgment",
      "Enforcing entered judgments through California wage garnishments and bank levies"
    ],
    defenses: [
      "Challenge debt-buyer documentation and unbroken chain of title under Cal. Civ. Code § 1788.58",
      "Audit auto deficiency claims for strict Rees-Levering post-repossession notice compliance (Cal. Civ. Code § 2983.2)",
      "Verify the California 4-year statute of limitations (Cal. Civ. Proc. Code § 337)",
      "File an Answer on time to protect paychecks and bank accounts while negotiating from leverage"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.58 (CFDBPA)",
      "Cal. Civ. Code § 2983.2 (Rees-Levering Act for auto claims)",
      "Cal. Civ. Code § 1788.17"
    ]
  },
  {
    name: "Nelson & Kennard, Attorneys at Law",
    slug: "nelson-and-kennard",
    type: "Collection Law Firm",
    headquarters: "McClellan (Sacramento), CA",
    description: "Nelson & Kennard is one of California's largest collection law firms, filing high-volume consumer credit card and debt buyer lawsuits statewide from Northern California to Southern California.",
    typicalOriginalCreditors: ["Bank of America", "Capital One", "Cavalry SPV I", "Citibank", "OneMain Financial"],
    californiaCourts: ["Sacramento County Superior Court", "Los Angeles County Superior Court", "Alameda County Superior Court", "Santa Clara County Superior Court", "Orange County Superior Court"],
    tactics: [
      "High-volume statewide civil filings with rapid default requests after Day 30",
      "Serving form discovery and motions for summary judgment on unrepresented defendants",
      "Recording Abstracts of Judgment and issuing Earnings Withholding Orders after judgment"
    ],
    defenses: [
      "File a formal Answer within 30 calendar days under Cal. Civ. Proc. Code § 412.20",
      "Serve targeted discovery demanding admissible account records and assignment documentation",
      "Inspect proof of service for improper delivery if a default judgment was entered without actual notice",
      "Use California statutory defenses to negotiate reduced payoffs or structured resolution"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.17 (Rosenthal Act)",
      "Cal. Civ. Code § 1788.58 (when representing debt buyers)",
      "Cal. Civ. Proc. Code § 412.20"
    ]
  },
  {
    name: "Stenger & Stenger, P.C.",
    slug: "stenger-and-stenger",
    type: "Collection Law Firm",
    headquarters: "Grand Rapids, MI (California Litigation Practice)",
    description: "Stenger & Stenger, P.C. is a multi-state creditors' rights firm that prosecutes consumer credit card, personal loan, and debt buyer lawsuits in California Superior Courts.",
    typicalOriginalCreditors: ["Midland Credit Management", "LVNV Funding", "Citibank", "Capital One", "Synchrony Bank"],
    californiaCourts: ["Los Angeles County Superior Court", "Orange County Superior Court", "San Diego County Superior Court", "San Bernardino County Superior Court"],
    tactics: [
      "Filing automated limited civil complaints relying on computerized account summaries",
      "Seeking default judgments with court costs and statutory interest when consumers miss the 30-day window",
      "Initiating bank levies and wage garnishments promptly after judgment entry"
    ],
    defenses: [
      "Respond within 30 calendar days (Form PLD-C-010) to block default judgment",
      "Require strict evidentiary foundation under Cal. Evid. Code § 1271 for third-party billing spreadsheets",
      "Verify CFDBPA § 1788.58 attachments on every debt-buyer complaint",
      "Negotiate structured reductions through California defense counsel"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.58",
      "Cal. Civ. Code § 1788.17",
      "15 U.S.C. § 1692g"
    ]
  },
  {
    name: "Law Offices of Kenosian & Miele, LLP",
    slug: "kenosian-and-miele",
    type: "Collection Law Firm",
    headquarters: "Los Angeles, CA",
    description: "Law Offices of Kenosian & Miele, LLP is a Southern California collection litigation firm representing debt buyers and commercial assignees across California Superior Courts.",
    typicalOriginalCreditors: ["Unifund CCR", "Debt Management Partners", "PMAB", "Third-Party Debt Buyers"],
    californiaCourts: ["Los Angeles County Superior Court", "Orange County Superior Court", "Ventura County Superior Court", "Riverside County Superior Court"],
    tactics: [
      "Filing high-volume debt buyer complaints based on purchased charge-off portfolios",
      "Pursuing post-judgment renewals, property liens, and wage garnishments",
      "Relying on boilerplate custodian declarations to prove assigned balances"
    ],
    defenses: [
      "Demand complete chain-of-title records and original account statements under Cal. Civ. Code § 1788.58",
      "Check judgment renewal timelines and service records if facing an older judgment",
      "Raise the California 4-year statute of limitations (CCP § 337) where applicable",
      "Engage licensed California counsel to handle negotiations and court appearances"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.58 (CFDBPA)",
      "Cal. Civ. Code § 1788.17",
      "Cal. Civ. Proc. Code § 337"
    ]
  },
  {
    name: "Lippmann Recupero, LLC",
    slug: "lippmann-recupero",
    type: "Collection Law Firm",
    headquarters: "Tucson, AZ (California Litigation Practice)",
    description: "Lippmann Recupero, LLC is a creditors' rights law firm that files collection lawsuits in California Superior Courts for personal lenders, banks, and debt buyers.",
    typicalOriginalCreditors: ["Personal Loan Lenders", "Credit Card Issuers", "Debt Buyers"],
    californiaCourts: ["Los Angeles County Superior Court", "Orange County Superior Court", "San Diego County Superior Court", "Riverside County Superior Court"],
    tactics: [
      "Filing civil complaints seeking full charged-off balances plus court costs",
      "Requesting entry of default rapidly when defendants do not file an Answer within 30 days",
      "Pursuing enforcement remedies once judgment is entered"
    ],
    defenses: [
      "File a timely responsive pleading (Form PLD-C-010) before the 30-day statutory deadline",
      "Audit assignment documentation, electronic loan agreements, and payment histories",
      "Check cardholder or loan agreements for arbitration provisions and fee-shifting terms",
      "Use litigation posture to seek a discounted resolution"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.17",
      "Cal. Civ. Code § 1788.58 (for debt-buyer claims)",
      "Cal. Civ. Proc. Code § 412.20"
    ]
  },
  {
    name: "Credit One Bank, N.A.",
    slug: "credit-one-bank",
    type: "Original Creditor Litigation",
    headquarters: "Las Vegas, NV (Litigates & Sells Accounts in California)",
    description: "Credit One Bank is a high-volume credit card issuer whose charged-off California accounts are frequently litigated or sold in large portfolios to debt buyers including LVNV Funding, Midland Credit Management, and Sherman Originator.",
    typicalOriginalCreditors: ["Credit One Bank Credit Cards"],
    californiaCourts: ["Statewide California Superior Courts"],
    tactics: [
      "Accumulating high interest and annual/monthly fee charges before charge-off",
      "Assigning accounts through multi-tier debt-buyer chains (MHC Receivables -> FNBM -> Sherman -> LVNV)",
      "Relying on standardized monthly statements without signed original cardholder contracts"
    ],
    defenses: [
      "Scrutinize multi-entity assignment chains (MHC Receivables / FNBM / Sherman) for gaps under Cal. Civ. Code § 1788.58",
      "Audit balance calculations for disputed post-default fees and interest",
      "Review the cardholder agreement for arbitration provisions and verify the 4-year statute of limitations",
      "File a timely Answer within 30 days to block default judgment and wage garnishment"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.58 (when sued by a debt buyer)",
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act)",
      "Cal. Civ. Proc. Code § 337"
    ]
  },
  {
    name: "Wells Fargo Bank, N.A.",
    slug: "wells-fargo-bank",
    type: "Original Creditor Litigation",
    headquarters: "San Francisco, CA",
    description: "Wells Fargo Bank files direct collection lawsuits in California Superior Courts over unpaid personal credit cards, personal lines of credit, and small-business credit accounts through retained California collection counsel.",
    typicalOriginalCreditors: ["Wells Fargo Credit Cards", "Wells Fargo Personal Loans", "Wells Fargo Business Lines of Credit"],
    californiaCourts: ["Los Angeles County Superior Court", "Orange County Superior Court", "San Francisco County Superior Court", "Sacramento County Superior Court", "Santa Clara County Superior Court"],
    tactics: [
      "Retaining high-volume California collection law firms to file breach-of-contract and account-stated complaints",
      "Moving for default judgment on Day 31 or summary judgment on undisputed balances",
      "Enforcing judgments via wage garnishments, bank levies, and Abstracts of Judgment"
    ],
    defenses: [
      "File a formal Answer within 30 days to halt default judgment",
      "Audit full billing history, interest rate adjustments, and account-stated elements under California law",
      "Evaluate business vs. personal guarantee liability on commercial credit lines",
      "Negotiate structured reductions or manageable installment terms directly with bank counsel"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act coverage of original creditors)",
      "Cal. Civ. Proc. Code § 337 (4-year statute of limitations)",
      "Cal. Civ. Proc. Code § 412.20"
    ]
  },
  {
    name: "Bank of America, N.A.",
    slug: "bank-of-america",
    type: "Original Creditor Litigation",
    headquarters: "Charlotte, NC (Litigates Statewide in California)",
    description: "Bank of America frequently sues California consumers and small business owners through retained California collection firms such as Hunt & Henriques, Nelson & Kennard, and Winn Law Group.",
    typicalOriginalCreditors: ["Bank of America Credit Cards", "Bank of America Business Advantage Accounts"],
    californiaCourts: ["Los Angeles County Superior Court", "Orange County Superior Court", "San Diego County Superior Court", "Alameda County Superior Court", "Sacramento County Superior Court"],
    tactics: [
      "Delegating California dockets to high-volume collection law firms that file rapidly upon default",
      "Seeking full balance plus court costs and post-judgment statutory interest",
      "Enforcing default judgments with wage garnishments and real property liens"
    ],
    defenses: [
      "File a timely California Superior Court Answer (Form PLD-C-010) within 30 calendar days",
      "Demand complete account documentation and verify all credits, disputes, and interest charges",
      "Assess personal vs. business entity defenses for Business Advantage claims",
      "Use litigation defense leverage to pursue discounted lump-sum or structured settlements"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act)",
      "Cal. Civ. Proc. Code § 337",
      "Cal. Civ. Proc. Code § 412.20"
    ]
  },
  {
    name: "Upgrade, Inc.",
    slug: "upgrade-inc",
    type: "Original Creditor Litigation",
    headquarters: "San Francisco, CA",
    description: "Upgrade originates online personal installment loans and credit lines (often through bank partner Cross River Bank). Defaulted California accounts are either litigated directly or assigned to debt buyers.",
    typicalOriginalCreditors: ["Upgrade Personal Loans", "Cross River Bank / Upgrade Credit Lines"],
    californiaCourts: ["Statewide California Superior Courts"],
    tactics: [
      "Litigating electronically signed online loan notes and digital payment ledgers",
      "Assigning charged-off balances to third-party debt buyers with electronic bills of sale",
      "Moving quickly toward default judgment on mid-to-high personal loan balances"
    ],
    defenses: [
      "Verify standing and chain of assignment between Cross River Bank, Upgrade, and any debt buyer",
      "Challenge admissibility of electronic loan records under Cal. Evid. Code § 1271",
      "Review loan contract arbitration clauses and statutory fee limits",
      "File an Answer within 30 days to prevent default judgment and protect wages"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.58 (when assigned to a debt buyer)",
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act)",
      "Cal. Civ. Proc. Code § 337"
    ]
  },
  {
    name: "Upstart Network, Inc.",
    slug: "upstart-network",
    type: "Original Creditor Litigation",
    headquarters: "San Mateo, CA",
    description: "Upstart is a California-based online lending platform partnering with banks such as Cross River Bank and FinWise Bank. Defaulted loans are frequently transferred to securitized trusts or debt buyers who file lawsuits in California courts.",
    typicalOriginalCreditors: ["Upstart Personal Loans", "Cross River Bank", "FinWise Bank"],
    californiaCourts: ["Statewide California Superior Courts"],
    tactics: [
      "Complex transfers between originating partner bank, Upstart servicer, securitized trusts, and debt buyers",
      "Relying on digital promissory notes and computerized servicing records",
      "Seeking full principal plus accrued interest and court costs"
    ],
    defenses: [
      "Audit every link in the chain of ownership from the originating partner bank to the named plaintiff",
      "Enforce CFDBPA § 1788.58 documentation rules when sued by a debt buyer or assignee",
      "Check electronic authentication and binding arbitration clauses in the promissory note",
      "Respond within 30 days to avoid default judgment and negotiate reduced terms"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.58 (for debt-buyer suits)",
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act)",
      "Cal. Civ. Proc. Code § 337"
    ]
  },
  {
    name: "Prosper Funding LLC",
    slug: "prosper-funding",
    type: "Original Creditor Litigation",
    headquarters: "San Francisco, CA",
    description: "Prosper operates a peer-to-peer and marketplace lending platform with WebBank as originating lender. Charged-off California loans are frequently sold to debt buyers such as Velocity Investments, Crown Asset Management, or LVNV Funding.",
    typicalOriginalCreditors: ["WebBank / Prosper Marketplace Personal Loans"],
    californiaCourts: ["Statewide California Superior Courts"],
    tactics: [
      "Multi-step transfers from WebBank to Prosper Funding and onward to third-party debt buyers",
      "Attaching generic electronic certificates of loan sale without individualized loan schedules",
      "Seeking default judgments against borrowers who do not contest standing"
    ],
    defenses: [
      "Demand complete, unredacted chain-of-title proof from WebBank through every subsequent assignee",
      "Object to hearsay custodian declarations lacking personal knowledge of WebBank's records",
      "Verify the 4-year California statute of limitations and arbitration options",
      "File a timely Answer within 30 days to protect paychecks and bank accounts"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.58 (CFDBPA)",
      "Cal. Civ. Code § 1788.17",
      "Cal. Civ. Proc. Code § 337"
    ]
  },
  {
    name: "Best Egg (Marlette Funding)",
    slug: "best-egg",
    type: "Original Creditor Litigation",
    headquarters: "Wilmington, DE (Litigates & Assigns Loans in California)",
    description: "Best Egg (operated by Marlette Funding with Cross River Bank / Blue Ridge Bank) issues online unsecured personal loans. Delinquent California accounts are frequently litigated by collection firms or assigned to debt buyers.",
    typicalOriginalCreditors: ["Best Egg Personal Loans", "Cross River Bank", "Blue Ridge Bank"],
    californiaCourts: ["Statewide California Superior Courts"],
    tactics: [
      "Assigning defaulted online installment loans to third-party buyers or collection law firms",
      "Filing limited or unlimited civil actions on $10,000 to $50,000 loan balances",
      "Moving rapidly for default judgment if no formal response is filed in 30 days"
    ],
    defenses: [
      "Verify ownership and standing across the originating bank, Marlette Funding, and any assignee",
      "Enforce California Evid. Code § 1271 and CFDBPA § 1788.58 documentation requirements",
      "Inspect loan agreements for arbitration provisions and balance accuracy",
      "Respond within 30 days through California counsel to build settlement leverage"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 1788.58 (when sued by a debt buyer)",
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act)",
      "Cal. Civ. Proc. Code § 337"
    ]
  },
  {
    name: "Funding Circle / FC Marketplace, LLC",
    slug: "funding-circle",
    type: "Original Creditor Litigation",
    headquarters: "San Francisco, CA",
    description: "Funding Circle (FC Marketplace, LLC) originates commercial small-business term loans and lines of credit, frequently backed by personal guarantees from California business owners.",
    typicalOriginalCreditors: ["FC Marketplace, LLC", "Funding Circle Small Business Loans"],
    californiaCourts: ["San Francisco County Superior Court", "Los Angeles County Superior Court", "Orange County Superior Court", "San Diego County Superior Court"],
    tactics: [
      "Suing both the business entity (LLC or corporation) and individual owners under personal guarantees",
      "Filing unlimited civil actions on commercial loan balances over $35,000",
      "Pursuing UCC-1 filings, business bank levies, and property liens on guarantors"
    ],
    defenses: [
      "Defend both the business entity and individual personal guarantors in California Superior Court (Business AFS)",
      "Audit commercial loan accounting, default fees, and assignment standing",
      "Negotiate pre-litigation business debt settlements (ANDS) before a lawsuit is filed where possible",
      "Protect personal and business bank accounts from default judgment enforcement"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Proc. Code § 412.20 (30-day response window)",
      "Cal. Civ. Proc. Code § 337 (4-year written contract statute of limitations)"
    ]
  },
  {
    name: "Ford Motor Credit Company LLC",
    slug: "ford-motor-credit",
    type: "Original Creditor Litigation",
    headquarters: "Dearborn, MI (Litigates Statewide in California)",
    description: "Ford Motor Credit finances vehicle purchases and leases across California and regularly files civil lawsuits seeking post-repossession or lease-turn-in deficiency balances.",
    typicalOriginalCreditors: ["Ford Motor Credit", "Lincoln Automotive Financial Services"],
    californiaCourts: ["Los Angeles County Superior Court", "Orange County Superior Court", "Riverside County Superior Court", "San Diego County Superior Court", "Sacramento County Superior Court"],
    tactics: [
      "Suing borrowers for thousands in claimed deficiency balances after auctioning a repossessed or returned vehicle",
      "Adding repossession, storage, auction, and attorney-fee charges onto the claimed balance",
      "Seeking default judgment and wage garnishment when borrowers do not respond within 30 days"
    ],
    defenses: [
      "Audit the Notice of Intent to Dispose of Motor Vehicle under California's strict Rees-Levering Act (Cal. Civ. Code § 2983.2) — defective notices can bar a deficiency recovery",
      "Verify commercial reasonableness of the auction sale and proper credits for GAP or extended warranty cancellations",
      "Check the 4-year statute of limitations under California Commercial Code § 2725 / CCP § 337",
      "File a timely Answer within 30 days to protect wages and negotiate from strong statutory leverage"
    ],
    californiaStatuteViolations: [
      "Cal. Civ. Code § 2983.2 (Rees-Levering Automobile Sales Finance Act)",
      "Cal. Civ. Code § 1788.2(c) (Rosenthal Act)",
      "Cal. Civ. Proc. Code § 412.20"
    ]
  }
];
