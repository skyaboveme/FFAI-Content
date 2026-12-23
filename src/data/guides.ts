export interface UrgentGuide {
  slug: string;
  title: string;
  shortTitle: string;
  badge: string;
  statute: string;
  botAction: string;
  botKicker: string;
  botHeadline: string;
  metaDescription: string;
  directAnswer: string;
  facts: Array<{ label: string; value: string; isMono: boolean }>;
  sections: Array<{ heading: string; paragraphs: string[]; bullets?: string[] }>;
  faqs: Array<{ question: string; answer: string }>;
}

export const URGENT_GUIDES: UrgentGuide[] = [
  {
    slug: 'missed-30-day-lawsuit-deadline-california',
    title: 'I Missed My 30-Day Debt Lawsuit Deadline in California — Is It Too Late?',
    shortTitle: 'Missed 30-Day Lawsuit Deadline',
    badge: 'Urgent Deadline Recovery',
    statute: 'Cal. Civ. Proc. Code § 412.20, § 585 & § 473(b)',
    botAction: 'Sent me a new lawsuit (Summons)',
    botKicker: 'Past Day 30? · Urgent California Docket & Default Check',
    botHeadline: 'Missed your 30-day California deadline? How can our attorneys help?',
    metaDescription:
      'Missed the 30-day deadline to answer a California debt collection lawsuit? Learn whether you can still file an Answer before default is entered, or how to vacate a default judgment.',
    directAnswer:
      'Missing Day 30 does NOT automatically mean your case is over. In California, default only takes effect when the plaintiff files Form CIV-100 AND the court clerk actually enters default on the docket. If default has not been entered yet, an attorney can often still file your Answer immediately; if default or judgment is already entered, California law allows attorneys to evaluate a Motion to Vacate (CCP § 473(b) / § 473.5) or Judgment Defense & Settlement (ANJS).',
    facts: [
      { label: 'Default Trigger', value: 'Clerk Entry of Form CIV-100 (Not Midnight on Day 30)', isMono: false },
      { label: 'Motion to Vacate (Mistake/Neglect)', value: 'Within 6 Months (CCP § 473(b))', isMono: true },
      { label: 'Motion to Vacate (No Notice)', value: 'Up to 2 Years (CCP § 473.5)', isMono: true },
      { label: 'Substituted Service Window', value: '40 Days From Mailing (CCP § 415.20)', isMono: true },
    ],
    sections: [
      {
        heading: '1. First Check: Were You Actually Past Deadline?',
        paragraphs: [
          'Many Californians think they missed their deadline when they still have days remaining. If the process server left papers with a family member or roommate and mailed a copy (substituted service), California gives you 40 calendar days from the postmarked mailing date under CCP § 415.20(a) — not 30 days.',
          'Also check whether your 30th or 40th day fell on a Saturday, Sunday, or California court holiday: under CCP § 12a, the deadline automatically extends to the next court business day.',
        ],
      },
      {
        heading: '2. What If Default Has NOT Been Entered Yet?',
        paragraphs: [
          'A default is not automatic at midnight on Day 30. Until the plaintiff submits Form CIV-100 and the Superior Court clerk enters default on the docket, the court can still accept a late Answer (Form PLD-C-010). Speed is critical — checking your docket today and e-filing right away can save months of post-judgment fighting.',
        ],
      },
      {
        heading: '3. What If Default or Default Judgment Is Already Entered?',
        paragraphs: [
          'Even after default is entered, you still have concrete California legal options depending on your facts:',
        ],
        bullets: [
          'Motion to Vacate for Mistake or Excusable Neglect (CCP § 473(b)): Evaluated by an attorney within 6 months of default entry.',
          'Motion to Vacate for Lack of Actual Notice (CCP § 473.5): Evaluated if improper delivery meant you never knew about the lawsuit.',
          'Attorney Negotiated Judgment Settlement (ANJS): For judgments $7,000+, our attorneys audit the docket and negotiate discounted resolution to protect paychecks and bank accounts.',
          'Important: Mandatory attorney screening is required before quoting any Motion to Vacate fee, and hiring counsel does not automatically pause an active garnishment or levy.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can I still file an Answer on Day 35 in California?',
        answer:
          'If the plaintiff has not yet had default entered by the Superior Court clerk on the docket, an Answer can often still be filed. Check the court register of actions immediately and act the same day.',
      },
      {
        question: 'What if my past-due lawsuit is under $7,000?',
        answer:
          'For pending personal lawsuits strictly under $7,000 where papers were received more than 30 days ago, we route you directly to CollectionDefense.com for California self-help document preparation options.',
      },
    ],
  },
  {
    slug: 'doorstep-or-roommate-service-california-debt-lawsuit',
    title: 'A Process Server Left Court Papers on My Door or With My Roommate — Is That Legal in California?',
    shortTitle: 'Doorstep / Roommate Service Rules',
    badge: 'California Service of Process',
    statute: 'Cal. Civ. Proc. Code § 415.10, § 415.20 & § 473.5',
    botAction: 'Sent me a new lawsuit (Summons)',
    botKicker: 'Improper Service Audit · California CCP § 415.20',
    botHeadline: 'Questions about how legal papers were delivered? How can we help?',
    metaDescription:
      'Process server left debt lawsuit papers on your porch, taped to your door, or handed them to a roommate in California? Learn what counts as valid service and how to avoid a default trap.',
    directAnswer:
      'Leaving lawsuit papers unattended on a doorstep or taped to a door is generally NOT valid service in California without a special court order. Leaving papers with a competent adult co-occupant or roommate CAN be valid “substituted service” under CCP § 415.20(a) ONLY IF the server first made reasonable attempts to serve you personally AND mails a follow-up copy — giving you 40 days from mailing. Even if service looks defective, never ignore the papers because a false Proof of Service (POS-010) can still trigger a default judgment.',
    facts: [
      { label: 'Personal Service', value: 'Handed to You Directly — 30 Calendar Days', isMono: false },
      { label: 'Substituted Service (Roommate/Adult)', value: 'Left + Mailed — 40 Calendar Days (CCP § 415.20)', isMono: true },
      { label: 'Porch Drop / Taped to Door', value: 'Generally Invalid Without Court Posting Order', isMono: false },
      { label: 'Proof of Service Audit', value: 'Inspect Judicial Council Form POS-010', isMono: true },
    ],
    sections: [
      {
        heading: '1. Why You Should NEVER Ignore Defective “Drop” Service',
        paragraphs: [
          'The biggest trap in California debt litigation is assuming “they didn’t serve me properly, so I don’t have to do anything.” Process servers frequently file a sworn Form POS-010 claiming valid personal or substituted service anyway — and the court clerk enters a default judgment based on that paper unless you challenge it.',
          'Once you know a lawsuit exists, having California counsel check the docket immediately protects you from waking up months later to a frozen bank account or wage garnishment.',
        ],
      },
      {
        heading: '2. Requirements for Valid Substituted Service (CCP § 415.20)',
        paragraphs: [
          'For substituted service at your home or workplace to be valid in California, all of the following must occur:',
        ],
        bullets: [
          'Reasonable Diligence: The server must make multiple good-faith attempts (typically 3+ visits at varied times of day) to hand the papers to you personally first.',
          'Competent Adult Recipient: Papers must be left with a competent member of your household (at least 18) or person apparently in charge at your workplace, and the server must explain what the papers are.',
          'Follow-Up Mailing: A copy must be mailed first-class postage prepaid to that address — service is deemed complete 10 days after mailing, giving 40 calendar days total.',
        ],
      },
      {
        heading: '3. Challenging Improper Service After Default ("Sewer Service")',
        paragraphs: [
          'If a judgment was already entered against you and you only discovered it through a wage garnishment, bank levy, or title report, our attorneys inspect Form POS-010 for impossible dates, wrong addresses, or false descriptions to evaluate a Motion to Vacate under CCP § 473.5 or CCP § 473(d).',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can a process server leave a California summons with my teenager?',
        answer:
          'Under CCP § 415.20(b), substituted service requires leaving the papers with a competent member of the household who is at least 18 years old.',
      },
      {
        question: 'Does proving improper service cancel the debt?',
        answer:
          'No. Quashing defective service or vacating a default judgment sets aside the improper service or default, but the underlying debt claim remains to be defended or negotiated.',
      },
    ],
  },
  {
    slug: 'california-judgment-renewal-10-years',
    title: 'Old California Debt Judgment Renewed After 10 Years — How to Fight It',
    shortTitle: '10-Year Judgment Renewal (M2VR)',
    badge: 'Judgment Renewal Defense',
    statute: 'Cal. Civ. Proc. Code § 683.020, § 683.170 & § 685.010',
    botAction: 'Vacate a default judgment (Motion to Vacate)',
    botKicker: 'Judgment Renewal Defense · 60-Day CCP § 683.170 Window',
    botHeadline: 'Old California judgment just renewed? How can our attorneys help?',
    metaDescription:
      'Received a Notice of Renewal of Judgment (Form EJ-195) in California? Learn your strict 60-day window under CCP § 683.170 to move to vacate renewal and how to resolve old judgments.',
    directAnswer:
      'California money judgments last 10 years and can be renewed for another 10 years — compounding accrued 10% annual statutory interest into a much larger new principal balance. However, under Cal. Civ. Proc. Code § 683.170, you have 60 calendar days after service of the Notice of Renewal of Judgment (Form EJ-195) to file a Motion to Vacate Renewal (M2VR) if the original judgment was void, improperly served, already paid, or miscalculated.',
    facts: [
      { label: 'Judgment Lifespan', value: '10 Years (Renewable Under CCP § 683.110)', isMono: true },
      { label: 'Motion to Vacate Renewal Window', value: '60 Calendar Days From Service of Form EJ-195 (CCP § 683.170)', isMono: true },
      { label: 'Interest Compounding Risk', value: '10% Annual Interest Rolls Into New Principal on Renewal', isMono: false },
      { label: 'Key Renewal Forms', value: 'Form EJ-190 (Application) & Form EJ-195 (Notice of Renewal)', isMono: true },
    ],
    sections: [
      {
        heading: '1. Why Renewed California Judgments Explode in Size',
        paragraphs: [
          'A $10,000 judgment entered 9.5 years ago can nearly double to ~$19,500 when renewed at 10% statutory interest — and once renewed, future interest runs on the newly compounded total. Many consumers first learn about an old judgment when Form EJ-195 arrives in the mail or shows up on a home title search.',
        ],
      },
      {
        heading: '2. Strict 60-Day Window for Motion to Vacate Renewal (M2VR)',
        paragraphs: [
          'Under CCP § 683.170, a California attorney can challenge a judgment renewal within 60 days of service of the Notice of Renewal on any ground that would be a defense to an action on the judgment — including lack of proper service in the original lawsuit, mistaken identity, prior satisfaction, or improper interest calculation.',
          'Mandatory attorney screening is required before quoting any Motion to Vacate or Motion to Vacate Renewal fee, because viability depends closely on the original court docket and service record.',
        ],
      },
      {
        heading: '3. Negotiating Resolution on Old Renewed Judgments',
        paragraphs: [
          'Even when a renewal is procedurally valid, debt buyers holding 10-year-old judgments often have missing files or strong incentives to settle for a discounted lump sum rather than chase collection for another decade. Our Attorney Negotiated Judgment Settlement (ANJS) team audits the docket and negotiates satisfaction and lien releases.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can a creditor renew a California consumer debt judgment more than once?',
        answer:
          'Under California AB 2424 / SB 1200 reforms to CCP § 683.110 (for certain personal consumer debts under $50,000 or medical debts under $200,000), California restricted renewals to a single 5-year renewal and reduced post-judgment interest to 5% on qualifying newly entered/renewed consumer judgments. An attorney should audit whether the creditor violated these statutory caps.',
      },
    ],
  },
  {
    slug: 'can-debt-collector-take-my-house-california-homestead',
    title: 'Can a Debt Collector Take My House in California? (Homestead Exemption Guide)',
    shortTitle: 'Protect Your Home & Homestead Exemption',
    badge: 'California Home Protection',
    statute: 'Cal. Civ. Proc. Code § 704.730 & § 697.310',
    botAction: 'Put a lien on my property (Abstract of Judgment)',
    botKicker: 'California Homestead & Property Lien Protection',
    botHeadline: 'Worried about a debt collector putting a lien on your home?',
    metaDescription:
      'Can a credit card or debt buyer take your house in California? Learn California’s automatic homestead exemption ($361k–$722k+ by county median price), Abstracts of Judgment, and lien removal.',
    directAnswer:
      'In California, unsecured creditors cannot take your home before winning a court judgment — and even after judgment, California’s automatic homestead exemption (Cal. Civ. Proc. Code § 704.730, indexed annually for inflation) protects between roughly $360,000 and $720,000+ of home equity based on your county’s median home price. However, creditors routinely record an Abstract of Judgment (Form EJ-001) that attaches a lien, blocks refinancing or escrow closing, and grows at statutory interest until negotiated and released.',
    facts: [
      { label: 'Homestead Statute', value: 'Cal. Civ. Proc. Code § 704.730 (AB 1885 Indexed)', isMono: true },
      { label: 'Automatic Protection', value: 'Applies Automatically to Primary Residence', isMono: false },
      { label: 'Primary Lien Threat', value: 'Abstract of Judgment (Form EJ-001) Blocking Sale/Refi', isMono: false },
      { label: 'Forced Sale Defense', value: 'Defend Application for Order for Sale of Dwelling', isMono: false },
    ],
    sections: [
      {
        heading: '1. Forced Home Sale vs. Recorded Property Lien',
        paragraphs: [
          'Forced sales of primary residences over credit card judgments are relatively rare because California requires a court order (Application for Sale of Dwelling) proving that the home’s value exceeds all senior mortgages PLUS the homeowner’s full homestead exemption plus sale costs.',
          'The far more common threat is a recorded Abstract of Judgment (Form EJ-001). That lien sits quietly on county title records until you try to sell, refinance, or pull a HELOC — at which point the title company requires the judgment to be paid or released before closing.',
        ],
      },
      {
        heading: '2. How California Homestead Limits Work',
        paragraphs: [
          'Under AB 1885 (CCP § 704.730), California replaced its old $75k/$100k/$175k tiers with a county-indexed formula: the greater of a statewide inflation-adjusted floor (originally $300,000, indexed annually) or your county’s prior-year median single-family home sale price, up to an indexed ceiling (originally $600,000, now exceeding $720,000 in high-cost Bay Area and Southern California counties).',
        ],
      },
      {
        heading: '3. Clearing a Judgment Lien Before Escrow or Refinancing',
        paragraphs: [
          'If you already discovered a lien on your home — or received an Application for Sale of Dwelling — starting negotiations early gives our attorneys maximum room to audit the judgment, assert homestead protections, negotiate a discounted payoff, and record a formal Acknowledgment of Satisfaction of Judgment.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Do I have to file a Homestead Declaration to be protected in California?',
        answer:
          'No. California’s statutory homestead exemption applies automatically to your principal dwelling against a forced judicial sale. (A recorded Homestead Declaration can offer extra procedural protections during a voluntary sale, which an attorney can explain in context.)',
      },
    ],
  },
  {
    slug: 'joint-bank-account-frozen-spouse-debt-california',
    title: 'Joint Bank Account Frozen for a Spouse’s or Family Member’s Debt in California',
    shortTitle: 'Joint Bank Account Levy Rules',
    badge: 'Community Property & Third-Party Claims',
    statute: 'Cal. Civ. Proc. Code § 700.160, § 720.110 & Fam. Code § 910',
    botAction: 'Taking money from my bank account (Bank Levy)',
    botKicker: 'Joint Bank Account Levy · Urgent 15-Day Review',
    botHeadline: 'Joint bank account frozen in California? How can our attorneys help?',
    metaDescription:
      'Debt collector froze a joint bank account in California for your spouse’s or relative’s debt? Learn California community property rules, Third-Party Claims (CCP § 720.110), and 15-day deadlines.',
    directAnswer:
      'Under California community property law (Cal. Fam. Code § 910), a judgment creditor of one spouse can often levy a joint or community bank account — even if the other spouse was not named in the lawsuit. However, if the frozen funds belong to a non-spouse co-owner (such as an elderly parent or adult child) OR are exempt separate funds (such as Social Security, disability, or protected earnings), you can act urgently within the 15-day window using a Claim of Exemption (Form EJ-160) or Third-Party Claim (CCP § 720.110).',
    facts: [
      { label: 'Community Property Rule', value: 'Cal. Fam. Code § 910 (Spousal Joint Accounts)', isMono: true },
      { label: 'Non-Spouse Co-Owner Defense', value: 'Third-Party Claim of Ownership (CCP § 720.110)', isMono: true },
      { label: 'Exemption Filing Window', value: '15 Days Personal / 20 Days Mailed (CCP § 703.520)', isMono: true },
      { label: 'Automatic Bank Floor', value: 'Minimum Basic Living Exemption (CCP § 704.220)', isMono: true },
    ],
    sections: [
      {
        heading: '1. Spouse Joint Account vs. Parent / Roommate Joint Account',
        paragraphs: [
          'California treats spousal joint accounts very differently from non-spouse joint accounts:',
        ],
        bullets: [
          'Spouses: Community earnings deposited during marriage are generally reachable for debts incurred before or during marriage (with specific exceptions for pre-marital debt in segregated earnings accounts under Fam. Code § 911).',
          'Non-Spouse Co-Owners (e.g., parent/child convenience account): Money deposited exclusively by the non-debtor co-owner can be reclaimed through a Third-Party Claim (CCP § 720.110) with bank deposit tracing proof.',
        ],
      },
      {
        heading: '2. Urgent Next Steps Before Funds Are Disbursed',
        paragraphs: [
          'Do not deposit new paychecks into a levied bank account while a Writ is active. Gather 60 days of statements showing exactly whose money and what benefit sources funded the balance, and contact California defense counsel immediately so we can evaluate exemptions, Third-Party Claims, or resolving the underlying judgment before funds are released.',
        ],
      },
    ],
    faqs: [
      {
        question: 'My elderly parent put my name on their account for emergencies — can my creditor take their Social Security?',
        answer:
          'No. Funds belonging strictly to a non-debtor parent (and especially Social Security/pension deposits) can be protected through federal benefit lookback rules, Form EJ-160, and a California Third-Party Claim (CCP § 720.110) with deposit tracing proof.',
      },
    ],
  },
  {
    slug: 'business-loan-mca-personal-guarantee-lawsuit-california',
    title: 'Sued Over a Business Loan, Personal Guarantee, or MCA in California',
    shortTitle: 'Business Loan, MCA & Personal Guarantee Defense',
    badge: 'California Business Debt Defense',
    statute: 'Cal. Civ. Proc. Code § 412.20 & Commercial Code',
    botAction: 'Business debt negotiation (Pre-Litigation)',
    botKicker: 'California Business Debt · Pre-Litigation (ANDS) & Lawsuit Defense',
    botHeadline: 'Facing a California business debt, MCA, or personal guarantee claim?',
    metaDescription:
      'Sued or threatened over a California business credit card, Funding Circle loan, Merchant Cash Advance (MCA), or personal guarantee? Learn how Business AFS and pre-litigation ANDS protect your LLC and personal assets.',
    directAnswer:
      'California business owners facing defaulted business credit cards (Amex Business, Chase, Bank of America), commercial term loans (Funding Circle / FC Marketplace), equipment leases, or Merchant Cash Advances (MCAs) often face dual exposure: both the LLC/corporation AND the owner personally under a Personal Guarantee. Unlike personal consumer debts, The Fullman Firm can help business owners BOTH proactively before a lawsuit is filed (Pre-Litigation Business Debt Settlement / ANDS) and in active Superior Court litigation (Business AFS).',
    facts: [
      { label: 'Pre-Litigation Business Settlement', value: 'ANDS — Flat Fee ($1,295–$2,995) + Savings Bonus (15% / 9%)', isMono: false },
      { label: 'Active Business Lawsuit Defense', value: 'Business AFS — Standard AFS Tier + $500 Add-On (No Savings Bonus)', isMono: false },
      { label: 'Entities Represented', value: 'LLCs, Corporations, Sole Proprietors & Personal Guarantors', isMono: false },
      { label: 'Court Response Clock', value: '30 Calendar Days From Delivery (CCP § 412.20)', isMono: true },
    ],
    sections: [
      {
        heading: '1. Why LLCs and Corporations MUST Have an Attorney in California Court',
        paragraphs: [
          'Under California law, a corporation or LLC generally cannot represent itself in Superior Court without a licensed California attorney. If a lender sues your LLC and you try to file an Answer as the owner without counsel, the court can strike the entity’s Answer and enter a default judgment against your business.',
        ],
      },
      {
        heading: '2. Personal Guarantees & Business Bank Levies',
        paragraphs: [
          'Most small-business credit cards, Funding Circle loans, and MCAs require owners to sign an unconditional Personal Guarantee. That means closing the LLC does not automatically erase personal liability — lenders routinely sue both the business and the guarantor individually to reach personal bank accounts and real estate.',
        ],
      },
      {
        heading: '3. Two Dedicated California Business Debt Programs',
        paragraphs: [
          'We match your defense directly to whether a lawsuit has been filed yet:',
        ],
        bullets: [
          'Before a Lawsuit Is Filed (ANDS): Attorney Negotiated Debt Settlement exclusively for business debts — flat fee from $1,295 (up to $15k) to $2,995 (over $50k) plus a Savings Bonus (15% < $25k / 9% > $25k) aligned strictly to dollars saved.',
          'After a Lawsuit Is Filed (Business AFS, $7,000+): Full Superior Court representation for your entity and personal guarantor — standard AFS flat-fee tier plus $500 business add-on (up to 3 monthly payments or LawPay Pay Later; no Savings Bonus).',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can The Fullman Firm negotiate my business debt before I get sued?',
        answer:
          'Yes. Pre-litigation Attorney Negotiated Debt Settlement (ANDS) is available specifically for California business debts before a lawsuit is filed.',
      },
      {
        question: 'What if an MCA lender filed a UCC-1 lien or threatens my business bank account?',
        answer:
          'Act immediately before a judgment or freeze hits your operating cash flow. Our attorneys review the MCA contract, personal guarantee exposure, and court venue to build a negotiation or litigation defense strategy.',
      },
    ],
  },
];

export function getUrgentGuideBySlug(slug: string): UrgentGuide | undefined {
  return URGENT_GUIDES.find((g) => g.slug === slug);
}
