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
  sampleResult: {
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
    headquarters: "McLean, VA (Retains CA law firms)",
    description: "Capital One aggressively sues delinquent California cardholders directly, utilizing law firms like Hunt & Henriques or internal legal counsel.",
    typicalOriginalCreditors: ["Capital One Quicksilver", "Capital One Platinum", "Capital One Spark Business"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: ["Suing with authentic account statements", "Quickly seeking summary judgment"],
    defenses: [
      "Challenge computational methods and late fees",
      "Negotiate 40% to 50% structured settlements before default",
      "Assert financial hardship for reduced lump-sum"
    ],
    californiaStatuteViolations: ["Cal. Civ. Proc. Code § 412.20"],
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
    headquarters: "Greenwood, DE",
    description: "Discover Bank sues delinquent California cardholders through law firms such as Zwicker & Associates and Hunt & Henriques.",
    typicalOriginalCreditors: ["Discover it Card", "Discover Personal Loans"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: ["Standardized lawsuits", "Fast pursuit of defaults"],
    defenses: ["Timely response filing", "Aggressive pre-trial settlement conference negotiations"],
    californiaStatuteViolations: ["Cal. Civ. Proc. Code § 412.20"],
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
    description: "Velocity Investments buys charged-off consumer installment loans and credit lines, hiring California litigation attorneys to sue consumers.",
    typicalOriginalCreditors: ["Upstart", "Prosper", "LendingClub", "Avant"],
    californiaCourts: ["Statewide Superior Courts"],
    tactics: ["Filing breach of contract lawsuits with electronic signatures"],
    defenses: ["Challenge digital signature authenticity and transfer chain"],
    californiaStatuteViolations: ["California Uniform Electronic Transactions Act (UETA)"],
    sampleResult: {
      originalDebt: "$13,400.00",
      resolvedAmount: "$3,500.00",
      outcome: "Settled for 26%"
    }
  }
];
