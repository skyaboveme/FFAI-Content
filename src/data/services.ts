export interface FirmService {
  slug: string;
  code: string;
  name: string;
  shortName: string;
  category: 'Lawsuit Defense' | 'Judgment Defense' | 'Business Debt' | 'Specialized Defense';
  tagline: string;
  summary: string;
  whoItIsFor: string;
  whatWeDo: string[];
  feeSummary: string;
  importantNote: string;
  botAction: string;
  botDebtType?: 'PERSONAL' | 'Business (LLC, Corp, Trust)';
  botAutoSend: string;
  fullmanUrl: string;
  faqs: Array<{ question: string; answer: string }>;
}

export const FIRM_SERVICES: FirmService[] = [
  {
    slug: 'lawsuit-defense',
    code: 'AFS / CSD',
    name: 'California Debt Collection Lawsuit Defense',
    shortName: 'Lawsuit Defense',
    category: 'Lawsuit Defense',
    tagline: 'Defend credit card, bank, and debt buyer lawsuits before default judgment is entered.',
    summary:
      'Representing individuals and small businesses across all 58 California counties who have been served with a Summons and Complaint by a creditor, bank, debt buyer, or collection law firm.',
    whoItIsFor:
      'Individuals and businesses sued over a debt in California where judgment has not yet been entered — including claims from Midland Credit Management, Portfolio Recovery Associates, LVNV Funding, Cavalry SPV I, Citibank, Capital One, American Express, and others.',
    whatWeDo: [
      'Respond formally to the California Superior Court to help protect against default judgment.',
      'Evaluate the creditor or debt buyer’s documentation, chain of title, and statutory compliance.',
      'Demand evidence through formal Discovery (Production of Documents, Interrogatories, Admissions) as needed.',
      'Handle opposing counsel communications, court appearances, and case management conferences.',
      'Develop leverage to negotiate the lowest available settlement or pursue dismissal where supported by the facts.',
    ],
    feeSummary:
      'Balances $7,000+: Transparent flat fee from $1,295 to $3,495 by balance tier (+ $500 for Business AFS; up to 3 monthly payments or LawPay Pay Later). Pending personal lawsuits strictly below $7,000 served less than 30 days ago may qualify for our $199 Collection Self-Defense (CSD) limited-scope program.',
    importantNote:
      'Every case is different. Dismissal and settlement savings are never guaranteed. For pending lawsuits under $7,000 served more than 30 days ago, we are unable to offer lawsuit defense services.',
    botAction: 'Sent me a new lawsuit (Summons)',
    botAutoSend: 'Someone handed me legal papers for a debt lawsuit',
    fullmanUrl: 'https://www.fullmanfirm.com/sued-by-a-debt-collector/',
    faqs: [
      {
        question: 'How long do I have to respond to a California debt lawsuit?',
        answer:
          'Under California Code of Civil Procedure § 412.20, personal service generally carries a 30-calendar-day response window (40 days for substituted service). Acting promptly preserves your options, and hiring a firm alone does not automatically extend a court deadline.',
      },
      {
        question: 'What if my lawsuit is for less than $7,000?',
        answer:
          'The Fullman Firm offers an internal Collection Self-Defense (CSD) program for $199 flat fee on qualifying pending lawsuits strictly below $7,000 where papers were served less than 30 days ago. If served more than 30 days ago on a sub-$7,000 lawsuit, we cannot accept the case for lawsuit defense.',
      },
    ],
  },
  {
    slug: 'judgment-defense',
    code: 'ANJS',
    name: 'California Judgment Defense & Settlement',
    shortName: 'Judgment Defense',
    category: 'Judgment Defense',
    tagline: 'Evaluate existing judgments, uncover procedural leverage, and negotiate resolution.',
    summary:
      'When a creditor already holds a California court judgment against you, our attorneys review the underlying case file, evaluate service and procedural compliance, and negotiate a structured resolution to minimize financial impact.',
    whoItIsFor:
      'California individuals and small businesses with an existing money judgment — whether facing active collection (garnishment, levy, property lien) or resolving an older judgment before renewal or enforcement.',
    whatWeDo: [
      'Audit the court docket, proof of service, and judgment paperwork for procedural leverage.',
      'Flag cases with no prior notice of the lawsuit for Motion to Vacate attorney screening.',
      'Negotiate directly with judgment creditors and collection law firms to seek reduced payoff or manageable terms.',
      'Coordinate satisfaction of judgment and release paperwork once settlement terms are completed.',
    ],
    feeSummary:
      'Attorney Negotiated Judgment Settlement (ANJS): Flat fee from $1,295 (up to $15,000) to $2,995 (above $50,000), plus a Savings Bonus (15% on balances below $25,000; 9% above $25,000) based only on the amount saved. Up to 2 payments (14 days apart) or LawPay Pay Later.',
    importantNote:
      'Hiring an attorney does not automatically halt active enforcement. If you never knew about the lawsuit before judgment was entered, an attorney will screen your case for Motion to Vacate options first.',
    botAction: 'Garnishing my paycheck (Wage Garnishment)',
    botAutoSend: 'I have an existing debt judgment in California and need help resolving it',
    fullmanUrl: 'https://www.fullmanfirm.com/judgment-settlement/',
    faqs: [
      {
        question: 'Can you help if the judgment is years old or being renewed?',
        answer:
          'Yes. California judgments can accrue 10% annual interest and be renewed every 10 years. Our attorneys review both original judgments and judgment renewals (including Motion to Vacate Renewal screening where appropriate).',
      },
      {
        question: 'How does the Savings Bonus work on Judgment Defense?',
        answer:
          'The Savings Bonus applies only to the difference between the claimed balance and the final negotiated settlement amount (15% for balances below $25,000; 9% for balances above $25,000; staff confirms at exactly $25,000).',
      },
    ],
  },
  {
    slug: 'wage-garnishment',
    code: 'ANJS / CSD COE',
    name: 'Stop Wage Garnishment in California',
    shortName: 'Wage Garnishment',
    category: 'Judgment Defense',
    tagline: 'Protect your paycheck through Claim of Exemption ($299 under $7k) or full judgment defense.',
    summary:
      'Whether your employer just handed you an Earnings Withholding Order or money is already being deducted from your paycheck, we help you evaluate your options to reduce, stop, or resolve the underlying judgment.',
    whoItIsFor:
      'California employees facing a consumer debt wage garnishment. (Tax, child support, and spousal support garnishments are outside our Claim of Exemption program.)',
    whatWeDo: [
      'For judgments strictly below $7,000: Prepare Claim of Exemption (COE) legal paperwork and submission instructions for $299 flat fee (self-represented program; Pay Later available).',
      'For judgments $7,000+: Full Attorney Negotiated Judgment Settlement (ANJS) to resolve the judgment and pursue termination of the garnishment.',
      'Screen every case where the employee had no prior notice of the lawsuit for Motion to Vacate attorney review.',
    ],
    feeSummary:
      'Judgments strictly below $7,000: $299 flat fee for Collection Self-Defense Claim of Exemption (COE) paperwork prep (self-represented; attorney hearing appearance not included). Judgments $7,000+: ANJS flat fee starting at $1,295 plus applicable Savings Bonus.',
    importantNote:
      'Submitting a Claim of Exemption or retaining counsel does not immediately halt payroll deductions. Timing matters — acting before the next pay cycle preserves the most leverage.',
    botAction: 'Garnishing my paycheck (Wage Garnishment)',
    botAutoSend: "They're taking money out of my paycheck",
    fullmanUrl: 'https://www.fullmanfirm.com/services/wage-garnishment/',
    faqs: [
      {
        question: 'What is included in the $299 Claim of Exemption service?',
        answer:
          'For qualifying consumer debt judgments strictly below $7,000, we review your garnishment papers and two months of paystubs, bank statements, and credit-card statements to prepare your California Claim of Exemption forms and filing instructions. You remain self-represented and an attorney hearing appearance is not included.',
      },
      {
        question: 'Does the $299 program cover IRS, FTB, child support, or spousal support garnishments?',
        answer:
          'No. Our Claim of Exemption program applies only to consumer debt judgments and does not cover tax, child support, or spousal support garnishments.',
      },
    ],
  },
  {
    slug: 'bank-levy',
    code: 'ANJS',
    name: 'Stop or Reverse a California Bank Account Levy',
    shortName: 'Bank Account Levy',
    category: 'Judgment Defense',
    tagline: 'Act fast when your bank freezes funds under a Writ of Execution.',
    summary:
      'When a judgment creditor levies your California bank account, the bank holds frozen funds briefly before sending them to the levying officer. Fast legal evaluation is critical before funds are disbursed.',
    whoItIsFor:
      'California account holders whose personal or business bank account was frozen or levied by a judgment creditor.',
    whatWeDo: [
      'Urgent review of the bank levy notice, underlying judgment, and whether levied funds have been disbursed.',
      'Explore whether levied funds can be credited toward a negotiated settlement of the judgment (not guaranteed; timing is critical).',
      'Screen for Motion to Vacate attorney review if you never received prior notice of the lawsuit.',
    ],
    feeSummary:
      'Judgment Defense (ANJS): Flat fee from $1,295 (up to $15,000) to $2,995 (above $50,000) plus applicable Savings Bonus. Motion to Vacate requires attorney screening before any fee is quoted.',
    importantNote:
      'Timing is urgent — once the levying officer disburses funds to the creditor, options become significantly more limited. Recovery or credit of levied funds cannot be guaranteed.',
    botAction: 'Taking money from my bank account (Bank Levy)',
    botAutoSend: 'A collector froze or took money from my bank account',
    fullmanUrl: 'https://www.fullmanfirm.com/california-bank-levy-attorney/',
    faqs: [
      {
        question: 'My bank already froze my money — is it gone forever?',
        answer:
          'Depending on when the levy happened and whether the levying officer has released the funds, we may be able to explore options including negotiating for levied funds to count toward a settlement. Because timing is critical, contact us immediately with the date of the levy.',
      },
    ],
  },
  {
    slug: 'property-lien',
    code: 'ANJS',
    name: 'Remove Judgment Liens & Protect Your Home',
    shortName: 'Property Liens',
    category: 'Judgment Defense',
    tagline: 'Resolve Abstracts of Judgment blocking a home sale, refinance, or escrow — and fight Applications for Sale of Dwelling.',
    summary:
      'A recorded Abstract of Judgment creates a lien on California real property that can stall escrow, block refinancing, or escalate into an Application for Sale of Dwelling. Our attorneys negotiate judgment resolution and lien releases.',
    whoItIsFor:
      'California homeowners discovering a judgment lien during a sale or refinance, dealing with an old “zombie” judgment lien, or facing an Application for Sale of Dwelling.',
    whatWeDo: [
      'Evaluate the recorded Abstract of Judgment, underlying docket, and accrued interest.',
      'Pursue a negotiated resolution addressing satisfaction of the judgment and release of the property lien.',
      'Defend homeowners facing an Application for Sale of Dwelling and protect California homestead exemptions.',
      'Flag escrow or closing deadlines for urgent team review.',
    ],
    feeSummary:
      'Judgment Defense (ANJS): Flat fee from $1,295 (up to $15,000) to $2,995 (above $50,000) plus applicable Savings Bonus. Starting well before closing gives attorneys the most room to negotiate.',
    importantNote:
      'Recording timelines and creditor negotiations vary; we cannot promise lien release before a specific escrow closing date. Contact us as early as possible with your closing date.',
    botAction: 'Put a lien on my property (Abstract of Judgment)',
    botAutoSend: "There's a judgment lien on my home or property",
    fullmanUrl: 'https://www.fullmanfirm.com/zombie-judgment-liens/',
    faqs: [
      {
        question: 'Can you remove a judgment lien so I can close escrow?',
        answer:
          'We evaluate the judgment and negotiate toward a resolution and release of the lien. Because county recording and payoff processing take time, share your closing date immediately so our team can assess timing.',
      },
    ],
  },
  {
    slug: 'vacate-default-judgment',
    code: 'M2V / M2VR',
    name: 'Vacate a Default Judgment (Improper Service)',
    shortName: 'Vacate Default Judgment',
    category: 'Judgment Defense',
    tagline: 'Never knew about the lawsuit? Our attorneys evaluate whether we can ask the court to set aside the judgment.',
    summary:
      'If a creditor obtained a default judgment or renewed a judgment against you without proper service or actual notice, California law may provide grounds to file a Motion to Vacate Default (M2V) or Motion to Vacate Renewal (M2VR).',
    whoItIsFor:
      'California consumers and business owners who discovered a judgment, garnishment, bank levy, or lien and never received the original lawsuit papers.',
    whatWeDo: [
      'Mandatory attorney screening of the proof of service, docket history, and when you first discovered the judgment.',
      'Evaluate whether legal grounds exist under California law to ask the court to set aside the judgment.',
      'Advise you directly on whether Motion to Vacate, Judgment Defense, or a combined strategy fits your situation.',
    ],
    feeSummary:
      'Mandatory Attorney Screening Required: Motion to Vacate fees are confirmed only after a licensed California attorney reviews your case facts and court docket. (If approved, payment plans of up to 5 payments, 14 days apart, are available as general policy.)',
    importantNote:
      'Filing a Motion to Vacate does not automatically stop an active wage garnishment or bank levy, and vacating a judgment does not automatically erase the underlying debt.',
    botAction: 'Vacate a default judgment (Motion to Vacate)',
    botAutoSend: 'I found out about a judgment and never knew about the lawsuit',
    fullmanUrl: 'https://www.fullmanfirm.com/services/vacate-default-judgment/',
    faqs: [
      {
        question: 'Why does Motion to Vacate require attorney review before quoting a fee?',
        answer:
          'Strict statutory deadlines and proof-of-service requirements govern motions to set aside a judgment in California. An attorney reviews your docket and discovery timeline first so we only recommend the service if there is a viable legal basis.',
      },
    ],
  },
  {
    slug: 'business-debt-defense',
    code: 'Business AFS / ANDS',
    name: 'Business Debt Lawsuit Defense & Settlement',
    shortName: 'Business Debt',
    category: 'Business Debt',
    tagline: 'Protect your LLC, corporation, and personal assets from business credit cards, MCAs, equipment loans, and commercial lawsuits.',
    summary:
      'We represent California business owners, LLCs, corporations, and personal guarantors facing commercial debt — both in active litigation (Business AFS) and proactively before a lawsuit is filed (Attorney Negotiated Debt Settlement / ANDS).',
    whoItIsFor:
      'Small business owners facing defaulted business credit cards (e.g., Amex Business), business lines of credit, FC Marketplace / Funding Circle loans, Merchant Cash Advances (MCAs), equipment leases, or vendor lawsuits.',
    whatWeDo: [
      'Pre-Litigation Business Debt Settlement (ANDS): Attorneys negotiate directly with creditors before a lawsuit is filed to seek reduced payoffs or structured terms.',
      'Business Lawsuit Defense (Business AFS): Defend your entity and personal guarantors in California Superior Court.',
      'Address personal guarantee exposure, business bank levies, and commercial collection law firms.',
    ],
    feeSummary:
      'Pre-Litigation Business Debt Settlement (ANDS): Flat fee from $1,295 (up to $15,000) to $2,995 (above $50,000) plus Savings Bonus (15% < $25k, 9% > $25k); up to 2 payments, 14 days apart. Business Lawsuit Defense (Business AFS, $7,000+): Standard AFS tier + $500 business add-on; up to 3 monthly payments.',
    importantNote:
      'Pre-litigation standalone settlement (ANDS) is available exclusively for business debts — not personal consumer debts that are not in litigation.',
    botAction: 'Business debt negotiation (Pre-Litigation)',
    botDebtType: 'Business (LLC, Corp, Trust)',
    botAutoSend: 'I want to negotiate or defend a business debt in California',
    fullmanUrl: 'https://www.fullmanfirm.com/business-debt-lawsuit/',
    faqs: [
      {
        question: 'Can you negotiate my business debt before I get sued?',
        answer:
          'Yes. Business debts are eligible for our Attorney Negotiated Debt Settlement (ANDS) service even before a lawsuit is filed.',
      },
      {
        question: 'What if my business is already being sued?',
        answer:
          'If a lawsuit has already been filed against your business or you as a personal guarantor, we handle it through Business Lawsuit Defense (Business AFS), which adds $500 to the standard AFS flat-fee tier.',
      },
    ],
  },
  {
    slug: 'medical-debt-defense',
    code: 'AFS / ANJS',
    name: 'California Medical Debt Lawsuit Defense',
    shortName: 'Medical Debt',
    category: 'Specialized Defense',
    tagline: 'Defend hospital, medical provider, and collection agency lawsuits over unpaid medical bills.',
    summary:
      'When unpaid hospital bills, emergency room charges, or medical provider balances turn into a California collection lawsuit or judgment, our attorneys challenge billing errors, documentation gaps, and improper collection tactics.',
    whoItIsFor:
      'California residents sued or facing a judgment over medical debt, hospital bills, or third-party medical collection agencies.',
    whatWeDo: [
      'Respond to medical debt collection lawsuits to protect against default judgment.',
      'Challenge incomplete billing records, assignment chains, and unlawful collection practices.',
      'Negotiate affordable settlements or pursue dismissal where appropriate.',
    ],
    feeSummary:
      'Covered under our standard California Lawsuit Defense (AFS / CSD) and Judgment Defense (ANJS) transparent flat-fee schedules.',
    importantNote:
      'We defend medical debt matters that are in litigation or reduced to judgment in California.',
    botAction: 'Sent me a new lawsuit (Summons)',
    botAutoSend: 'I am being sued over medical debt in California',
    fullmanUrl: 'https://www.fullmanfirm.com/medical-debt-defense-california/',
    faqs: [
      {
        question: 'Do you handle medical debt lawsuits from hospitals or debt collectors?',
        answer:
          'Yes. We represent California consumers sued over medical debts by hospitals, medical groups, and third-party collection agencies or debt buyers.',
      },
    ],
  },
  {
    slug: 'auto-loan-deficiency',
    code: 'AFS / ANJS',
    name: 'Auto Loan & Vehicle Deficiency Lawsuit Defense',
    shortName: 'Auto Deficiency',
    category: 'Specialized Defense',
    tagline: 'Defend repossession deficiency lawsuits from auto lenders and finance companies.',
    summary:
      'After a vehicle repossession or lease turn-in, auto finance companies often sue for thousands in claimed deficiency balances. California enforces strict statutory notice rules (Rees-Levering Act) that lenders must follow before collecting a deficiency.',
    whoItIsFor:
      'California borrowers sued by Ford Motor Credit, GM Financial, Santander Consumer USA, Chrysler Capital, Honda/Toyota/Hyundai/Kia/BMW/Tesla Finance, or auto debt buyers.',
    whatWeDo: [
      'Defend auto deficiency lawsuits in California Superior Court.',
      'Audit post-repossession notices and sale disclosures for statutory compliance defects.',
      'Use legal leverage to negotiate reduced settlements or challenge improper deficiency claims.',
    ],
    feeSummary:
      'Covered under our standard California Lawsuit Defense (AFS / CSD) and Judgment Defense (ANJS) flat-fee tiers.',
    importantNote:
      'Results depend on the specific lender notices, loan contract, and court record; no outcome is guaranteed.',
    botAction: 'Sent me a new lawsuit (Summons)',
    botAutoSend: 'An auto finance company is suing me for a car loan deficiency balance',
    fullmanUrl: 'https://www.fullmanfirm.com/ford-motor-credit/',
    faqs: [
      {
        question: 'Can an auto lender sue me after repossessing my car?',
        answer:
          'Yes, lenders frequently sue for the remaining balance after auctioning a repossessed vehicle, but California’s Rees-Levering Act imposes strict notice requirements that can provide strong defense leverage.',
      },
    ],
  },
  {
    slug: 'private-student-loan-defense',
    code: 'AFS / ANJS',
    name: 'Private Student Loan Lawsuit Defense',
    shortName: 'Private Student Loans',
    category: 'Specialized Defense',
    tagline: 'Fight private student loan trusts and collectors like National Collegiate Student Loan Trust and AES.',
    summary:
      'Private student loans are very different from federal loans — private lenders and securitized trusts frequently struggle to prove chain of ownership and account history in California court.',
    whoItIsFor:
      'California borrowers and co-signers sued by National Collegiate Student Loan Trust (NCSLT), American Education Services (AES), SLM Private Education Loan Trust, or private student loan collectors.',
    whatWeDo: [
      'Defend private student loan collection lawsuits and protect co-signers.',
      'Demand original loan documentation, assignment chains, and complete payment histories through discovery.',
      'Challenge statute-of-limitations issues and negotiate significantly reduced resolutions where appropriate.',
    ],
    feeSummary:
      'Covered under our standard California Lawsuit Defense (AFS) and Judgment Defense (ANJS) transparent flat-fee schedules.',
    importantNote:
      'Applies to private student loan lawsuits and judgments in California (not federal student loan administrative programs).',
    botAction: 'Sent me a new lawsuit (Summons)',
    botAutoSend: 'I am being sued over a private student loan in California',
    fullmanUrl: 'https://www.fullmanfirm.com/american-education-services/',
    faqs: [
      {
        question: 'Do you defend National Collegiate Student Loan Trust (NCSLT) lawsuits?',
        answer:
          'Yes. Our California litigators regularly defend borrowers and co-signers against NCSLT, AES, and other private student loan trusts.',
      },
    ],
  },
  {
    slug: 'consumer-protection',
    code: 'Rosenthal / FDCPA',
    name: 'Consumer Protection & Collector Abuse Defense',
    shortName: 'Consumer Protection',
    category: 'Specialized Defense',
    tagline: 'Enforce California Rosenthal Act & federal FDCPA protections against unlawful collection tactics and wrong-debt claims.',
    summary:
      'California’s Rosenthal Fair Debt Collection Practices Act protects consumers against both original creditors and third-party collectors who use unlawful threats, improper service, identity-theft billing errors, or harassing collection tactics.',
    whoItIsFor:
      'California consumers facing unlawful debt collection practices, identity-theft or mistaken-identity debt lawsuits, or seeking alternatives to bankruptcy.',
    whatWeDo: [
      'Evaluate creditor and debt buyer conduct under the California Rosenthal Act, CFDBPA, and federal FDCPA.',
      'Defend consumers wrongly sued due to clerical errors, expired statutes of limitations, or identity theft.',
      'Help clients evaluate strategic litigation defense and debt resolution as alternatives to bankruptcy.',
    ],
    feeSummary:
      'Evaluated based on your case posture (Lawsuit Defense, Judgment Defense, or attorney review). Start a quick intake with Hope to see which service applies.',
    importantNote:
      'The Fullman Firm is a California consumer defense law firm — not a non-attorney debt settlement company or credit repair agency.',
    botAction: 'Sent me a new lawsuit (Summons)',
    botAutoSend: 'A debt collector is violating my rights or pursuing me for a debt I do not owe',
    fullmanUrl: 'https://www.fullmanfirm.com/consumer-protection-lawyer/',
    faqs: [
      {
        question: 'How is The Fullman Firm different from a debt settlement company?',
        answer:
          'We are a licensed California law firm (CA State Bar #194249, #259843, #303033). Unlike non-attorney debt settlement companies, our attorneys can appear in California Superior Court, file formal Answers, conduct Discovery, and challenge defective lawsuits directly.',
      },
    ],
  },
];

export function getServiceBySlug(slug: string): FirmService | undefined {
  return FIRM_SERVICES.find((s) => s.slug === slug);
}
