export interface CourtFormGuide {
  code: string;
  slug: string;
  officialName: string;
  shortTitle: string;
  category: 'Lawsuit & Summons' | 'Default & Service' | 'Wage Garnishment' | 'Bank Levy & Property Lien';
  statute: string;
  deadlineSummary: string;
  urgencyLevel: 'Critical' | 'High' | 'Important';
  directAnswer: string;
  botAction: string;
  botKicker: string;
  headline: string;
  metaDescription: string;
  whatItMeans: string;
  keyFieldsToCheck: Array<{ field: string; meaning: string }>;
  whatToDoNext: string[];
  commonMistakes: string[];
  relatedForms: string[];
  faqs: Array<{ question: string; answer: string }>;
}

export const COURT_FORMS: CourtFormGuide[] = [
  {
    code: 'SUM-100',
    slug: 'sum-100',
    officialName: 'Summons (Civil)',
    shortTitle: 'California Civil Summons',
    category: 'Lawsuit & Summons',
    statute: 'Cal. Civ. Proc. Code § 412.20',
    deadlineSummary: '30 calendar days from personal delivery (40 days for substituted service)',
    urgencyLevel: 'Critical',
    directAnswer:
      'Form SUM-100 is an official California Superior Court Summons notifying you that a creditor, bank, or debt buyer has filed a civil lawsuit against you. Under Cal. Civ. Proc. Code § 412.20, you generally have 30 calendar days from personal delivery (or 40 days from mailing for substituted service) to file a written Answer (Form PLD-C-010) to help prevent an automatic default judgment.',
    botAction: 'Sent me a new lawsuit (Summons)',
    botKicker: 'Form SUM-100 (California Civil Summons) · 30-Day Clock',
    headline: 'Received California Form SUM-100? How can our debt attorneys help?',
    metaDescription:
      'Received Judicial Council Form SUM-100 (Summons) in California? Understand the 30-day response deadline under CCP § 412.20, what every line means, and how to block a default judgment.',
    whatItMeans:
      'When a debt collector or lender sues you in California Superior Court, Form SUM-100 is the cover page that starts your statutory response clock. Calling the plaintiff’s lawyer or sending a letter does NOT stop the clock — only filing a formal written response with the court clerk prevents default.',
    keyFieldsToCheck: [
      { field: 'NOTICE TO DEFENDANT (Top Box)', meaning: 'Lists the exact legal names being sued (individual and/or business entity).' },
      { field: 'YOU ARE BEING SUED BY PLAINTIFF', meaning: 'Identifies the creditor or debt buyer suing you (such as Midland Credit Management, Portfolio Recovery Associates, or Citibank).' },
      { field: 'CASE NUMBER (Right Box)', meaning: 'Your Superior Court docket number — needed to file an Answer or check court records.' },
      { field: 'Name & Address of Court', meaning: 'The specific California Superior Court courthouse where the case is pending.' },
      { field: 'Plaintiff’s Attorney Box (Bottom)', meaning: 'Shows the collection law firm prosecuting the case (e.g., Hunt & Henriques, Mandarich Law Group, Zwicker & Associates).' },
    ],
    whatToDoNext: [
      'Write down the exact date the legal papers were handed to you or left at your home and mailed.',
      'Calculate your statutory filing deadline (30 calendar days for personal delivery; 40 calendar days from mailing for substituted service under CCP § 415.20).',
      'Do not ignore the Summons or call the collection law firm to admit the debt before understanding your defenses.',
      'Have a licensed California debt defense attorney file your formal Answer (Form PLD-C-010) and demand proof of the debt and chain of title.',
    ],
    commonMistakes: [
      'Thinking a phone call to the creditor’s attorney pauses the 30-day court deadline.',
      'Assuming a debt buyer already has admissible proof of the account — under Cal. Civ. Code § 1788.58, debt buyers must meet strict statutory pleading and evidence rules.',
      'Waiting until Day 29 or 30, when court e-filing cutoff times and document review leave almost no margin.',
    ],
    relatedForms: ['pld-c-001', 'pld-c-010', 'civ-100', 'pos-010'],
    faqs: [
      {
        question: 'Does Form SUM-100 mean I have to go to court immediately?',
        answer:
          'No. Form SUM-100 does not require an immediate courtroom appearance, but it DOES require filing a written responsive pleading (usually Form PLD-C-010) with the Superior Court clerk within 30 calendar days of personal delivery.',
      },
      {
        question: 'What happens if I miss the 30-day deadline on Form SUM-100?',
        answer:
          'On Day 31, the plaintiff can file Form CIV-100 (Request for Entry of Default) to obtain a default judgment. Once judgment is entered, the creditor can pursue wage garnishment, bank account levies, and real property liens while accruing 10% annual statutory interest.',
      },
    ],
  },
  {
    code: 'PLD-C-001',
    slug: 'pld-c-001',
    officialName: 'Complaint — Contract',
    shortTitle: 'California Debt Collection Complaint',
    category: 'Lawsuit & Summons',
    statute: 'Cal. Civ. Code § 1788.58 & CCP § 425.10',
    deadlineSummary: 'Must be answered within 30 days of Summons delivery (40 days substituted)',
    urgencyLevel: 'Critical',
    directAnswer:
      'Form PLD-C-001 is the civil Complaint attached behind your Summons (SUM-100). It lists the dollar amount the collector claims you owe, the legal theories (breach of contract, common counts, open book account, or account stated), and any exhibits the plaintiff attached to try to prove ownership.',
    botAction: 'Sent me a new lawsuit (Summons)',
    botKicker: 'Form PLD-C-001 (Complaint — Contract) · Lawsuit Defense',
    headline: 'Received California Form PLD-C-001? How can our debt attorneys help?',
    metaDescription:
      'Learn how to read California Judicial Council Form PLD-C-001 (Complaint — Contract), spot missing debt-buyer documentation under Civ. Code § 1788.58, and respond on time.',
    whatItMeans:
      'The Complaint states allegations — NOT proven facts. In California, the plaintiff bears the legal burden to prove every element of its claim. Debt buyers filing Form PLD-C-001 must also comply with mandatory California Fair Debt Buying Practices Act (CFDBPA § 1788.58) disclosures.',
    keyFieldsToCheck: [
      { field: 'Item 1–3 (Jurisdiction & Limited/Unlimited)', meaning: 'Shows whether the claim is Limited Civil ($35,000 or less) or Unlimited Civil (over $35,000).' },
      { field: 'Item 8 (Causes of Action)', meaning: 'Indicates whether they are suing for Breach of Contract, Common Counts (Open Book / Account Stated), or both.' },
      { field: 'Item 10 (Prayer for Relief)', meaning: 'The exact principal balance, interest, and attorney fees or court costs the plaintiff is demanding.' },
      { field: 'Attached Exhibits', meaning: 'Check whether an original signed contract, monthly statement, or bill of sale is actually attached — missing or generic exhibits are major defense leverage.' },
    ],
    whatToDoNext: [
      'Check the Prayer for Relief (Item 10) to see the exact claimed balance.',
      'Check whether the named plaintiff is the original bank or a third-party debt buyer subject to Cal. Civ. Code § 1788.58.',
      'Check the last payment or default date alleged to evaluate California’s 4-year statute of limitations (CCP § 337).',
      'File a formal Answer (Form PLD-C-010) raising affirmative defenses before your 30-day deadline expires.',
    ],
    commonMistakes: [
      'Assuming the claimed balance on Form PLD-C-001 is final or accurate without auditing interest, fees, and assignment proof.',
      'Sending an informal email or handwritten explanation to the court instead of a properly served Judicial Council Answer.',
    ],
    relatedForms: ['sum-100', 'pld-c-010', 'civ-100'],
    faqs: [
      {
        question: 'What is the difference between Limited Civil and Unlimited Civil on Form PLD-C-001?',
        answer:
          'In California Superior Court, Limited Civil cases involve claims of $35,000 or less (following streamlined discovery limits), while Unlimited Civil cases involve claims above $35,000 with broader discovery and higher court filing fees.',
      },
      {
        question: 'Do debt buyers have to attach proof to Form PLD-C-001?',
        answer:
          'Yes. Under Cal. Civ. Code § 1788.58, a debt buyer suing on charged-off consumer debt must allege specific facts about the original creditor, account number, balance breakdown, date of default, and chain of ownership, and attach a copy of the contract or statutory documentation.',
      },
    ],
  },
  {
    code: 'PLD-C-010',
    slug: 'pld-c-010',
    officialName: 'Answer — Contract',
    shortTitle: 'California Lawsuit Answer Form',
    category: 'Lawsuit & Summons',
    statute: 'Cal. Civ. Proc. Code § 431.30',
    deadlineSummary: 'Must be filed & served within 30 calendar days of personal delivery',
    urgencyLevel: 'High',
    directAnswer:
      'Judicial Council Form PLD-C-010 (Answer — Contract) is the formal responsive pleading filed in California Superior Court to deny a debt collector’s allegations, assert California affirmative defenses (such as Statute of Limitations, Lack of Standing, and CFDBPA non-compliance), and block an automatic default judgment.',
    botAction: 'Sent me a new lawsuit (Summons)',
    botKicker: 'Form PLD-C-010 (Answer — Contract) · File Before Day 30',
    headline: 'Need to file California Form PLD-C-010? How can our debt attorneys help?',
    metaDescription:
      'Guide to California Judicial Council Form PLD-C-010 (Answer — Contract): what affirmative defenses matter, filing fees, service requirements, and how attorneys use it to stop default judgments.',
    whatItMeans:
      'Filing Form PLD-C-010 changes the entire dynamic of a California debt lawsuit. Instead of winning automatically by default on Day 31, the collector must now prove its case under California evidence rules, respond to formal discovery, and negotiate against licensed California defense counsel.',
    keyFieldsToCheck: [
      { field: 'Item 3 (General vs. Specific Denial)', meaning: 'General denial applies in most unverified complaints; verified complaints or certain limited cases require specific paragraph-by-paragraph denials.' },
      { field: 'Item 4 (Affirmative Defenses)', meaning: 'Critical legal defenses (4-year Statute of Limitations, CFDBPA § 1788.58, Lack of Standing, Unclean Hands, Offset) — defenses omitted here can be waived.' },
      { field: 'Proof of Service', meaning: 'A copy of the Answer must be properly served on plaintiff’s counsel by someone over 18 who is not a party to the case.' },
      { field: 'Court Filing Fee / Fee Waiver', meaning: 'California Superior Courts charge a first-appearance filing fee (unless you qualify for Form FW-001 Fee Waiver).' },
    ],
    whatToDoNext: [
      'Confirm whether the Complaint is verified or unverified so the proper denial box is used.',
      'Preserve every applicable California affirmative defense in Item 4.',
      'Serve plaintiff’s counsel and file the Answer + Proof of Service with the Superior Court clerk before Day 30.',
      'Prepare for Case Management Conferences and formal discovery requests that follow filing an Answer.',
    ],
    commonMistakes: [
      'Filing Form PLD-C-010 with the court without serving a copy on the plaintiff’s attorney.',
      'Leaving Item 4 blank and accidentally waiving key affirmative defenses like the 4-year statute of limitations.',
      'Missing post-Answer discovery deadlines (such as Requests for Admissions), which can let a collector win even after an Answer is filed.',
    ],
    relatedForms: ['sum-100', 'pld-c-001', 'civ-100'],
    faqs: [
      {
        question: 'Does filing Form PLD-C-010 make the debt lawsuit go away automatically?',
        answer:
          'No. Filing Form PLD-C-010 prevents an automatic default judgment and keeps your case alive so you can challenge the collector’s proof, conduct discovery, and negotiate a lower settlement or seek dismissal where supported by the facts.',
      },
      {
        question: 'Can The Fullman Firm prepare and file Form PLD-C-010 for me?',
        answer:
          'Yes. For qualifying California lawsuits of $7,000 or more, our attorneys draft, serve, and file your Answer and handle the entire defense for a transparent flat fee starting at $1,295. For qualifying pending personal lawsuits strictly under $7,000 received less than 30 days ago, we also offer our $199 Collection Self-Defense (CSD) program.',
      },
    ],
  },
  {
    code: 'CIV-100',
    slug: 'civ-100',
    officialName: 'Request for Entry of Default',
    shortTitle: 'California Request for Entry of Default',
    category: 'Default & Service',
    statute: 'Cal. Civ. Proc. Code § 585 & § 473(b)',
    deadlineSummary: 'Immediate action required — clerk can enter default as soon as Day 31',
    urgencyLevel: 'Critical',
    directAnswer:
      'Form CIV-100 means the debt collector has asked the California Superior Court clerk to enter a Default (or Default Judgment) because no Answer was filed before your 30-day deadline. Once default is entered, you cannot simply file an Answer — an attorney must evaluate moving to set aside/vacate the default under CCP § 473(b) or § 473.5 or negotiating judgment resolution.',
    botAction: 'Vacate a default judgment (Motion to Vacate)',
    botKicker: 'Form CIV-100 (Request for Entry of Default) · Urgent Review',
    headline: 'Received California Form CIV-100? How can our debt attorneys help?',
    metaDescription:
      'Got a copy of California Form CIV-100 (Request for Entry of Default)? Learn what it means, whether default has already been entered, and how to fight or vacate a default judgment.',
    whatItMeans:
      'Plaintiff’s counsel mails you a copy of Form CIV-100 when asking the court to cut off your right to respond. If the clerk has not yet processed the form, rapid filing may still beat entry of default; if default or judgment is already entered, California provides statutory paths to seek relief (including Motion to Vacate if you had excusable neglect or never received actual notice).',
    keyFieldsToCheck: [
      { field: 'Box 1 (Entry of Default vs. Court/Clerk Judgment)', meaning: 'Shows whether the plaintiff is requesting default only or a full money judgment right now.' },
      { field: 'Item 2 (Judgment to Be Entered)', meaning: 'Lists the exact principal, interest, attorney fees, and court costs requested.' },
      { field: 'FOR COURT USE ONLY (Bottom Box)', meaning: 'Check whether the court clerk actually stamped and dated "Default entered as requested" — if blank, it may just be a mailed service copy.' },
      { field: 'Item 6 (Declaration of Mailing)', meaning: 'Shows the address and date plaintiff’s counsel mailed the notice.' },
    ],
    whatToDoNext: [
      'Check the court docket immediately to see if default has actually been entered by the clerk yet.',
      'If you never knew about the original lawsuit before seeing Form CIV-100, flag your case for Motion to Vacate attorney screening (CCP § 473.5).',
      'If judgment is already entered, evaluate Motion to Vacate vs. Attorney Negotiated Judgment Settlement (ANJS) before wage garnishment or bank levy begins.',
    ],
    commonMistakes: [
      'Assuming a case is hopeless once Form CIV-100 arrives — many defaults can be challenged or resolved on significantly reduced terms.',
      'Waiting months after discovering Form CIV-100: CCP § 473(b) carries a strict 6-month statutory outer limit.',
    ],
    relatedForms: ['pos-010', 'sum-100', 'wg-002', 'ej-150'],
    faqs: [
      {
        question: 'If I never received the original Summons, can I vacate a Form CIV-100 default?',
        answer:
          'Under Cal. Civ. Proc. Code § 473.5, if improper service meant you lacked actual notice of the lawsuit in time to defend, a California attorney can evaluate filing a Motion to Vacate within up to 2 years of judgment entry (or 180 days after written notice). Mandatory attorney screening is required first.',
      },
      {
        question: 'Does hiring a lawyer automatically stop garnishment once a default judgment exists?',
        answer:
          'No. Hiring an attorney or filing a Motion to Vacate does not automatically halt an active wage garnishment or bank levy, which is why acting immediately after receiving Form CIV-100 is critical.',
      },
    ],
  },
  {
    code: 'WG-002',
    slug: 'wg-002',
    officialName: 'Earnings Withholding Order',
    shortTitle: 'California Wage Garnishment Order',
    category: 'Wage Garnishment',
    statute: 'Cal. Civ. Proc. Code § 706.050 (SB 1477)',
    deadlineSummary: 'Employer begins withholding on the first pay period ending 10+ days after service',
    urgencyLevel: 'Critical',
    directAnswer:
      'Form WG-002 (Earnings Withholding Order) is the official California wage garnishment order served on your employer by a County Sheriff or registered process server. Under SB 1477 (Cal. Civ. Proc. Code § 706.050), consumer debt garnishments are capped at the lesser of 20% of weekly disposable earnings or the amount exceeding 48 times California’s state minimum wage — and you can file a Claim of Exemption (Form WG-006) to seek further reduction or termination.',
    botAction: 'Garnishing my paycheck (Wage Garnishment)',
    botKicker: 'Form WG-002 (Earnings Withholding Order) · Protect Your Paycheck',
    headline: 'Received California Form WG-002? How can our debt attorneys help?',
    metaDescription:
      'Employer handed you California Form WG-002 (Earnings Withholding Order)? Learn the 20% SB 1477 garnishment cap, Claim of Exemption (WG-006) rules, and how to resolve the judgment.',
    whatItMeans:
      'A creditor can only issue Form WG-002 after obtaining a court judgment against you. Your employer is legally required to start deducting money from your paycheck unless the order is modified, exempted through a Claim of Exemption, or terminated through a negotiated judgment settlement or court order.',
    keyFieldsToCheck: [
      { field: 'Levying Officer (Top Left)', meaning: 'The County Sheriff’s office administering the garnishment — this is where a Claim of Exemption (WG-006) must be delivered.' },
      { field: 'Total Amount to Be Withheld', meaning: 'Shows the judgment balance plus accrued 10% annual statutory interest and Sheriff fees.' },
      { field: 'Court Case Number & Judgment Creditor', meaning: 'Identifies the exact judgment and creditor/law firm collecting from your paycheck.' },
    ],
    whatToDoNext: [
      'Check whether you ever received notice of the original lawsuit — if not, request Motion to Vacate attorney screening immediately.',
      'For consumer judgments strictly under $7,000, evaluate our $299 flat-fee Collection Self-Defense Claim of Exemption (COE) preparation program.',
      'For judgments $7,000+, speak with our attorneys about Judgment Defense & Settlement (ANJS) to resolve the underlying judgment and pursue termination of the garnishment.',
      'Act before your next payroll cutoff to preserve the most leverage.',
    ],
    commonMistakes: [
      'Waiting until multiple paychecks have already been garnished before seeking legal help.',
      'Filing Form WG-006 with the court instead of the Levying Officer (County Sheriff) listed on Form WG-002.',
    ],
    relatedForms: ['wg-006', 'civ-100', 'ej-150', 'pos-010'],
    faqs: [
      {
        question: 'How much can Form WG-002 take from my paycheck in California?',
        answer:
          'Under California SB 1477 (CCP § 706.050), a consumer debt garnishment cannot exceed the lesser of 20% of your weekly disposable earnings or the amount by which weekly disposable earnings exceed 48 times the California state minimum hourly wage (or higher applicable local minimum wage).',
      },
      {
        question: 'Will hiring an attorney stop Form WG-002 deductions immediately?',
        answer:
          'No. Submitting a Claim of Exemption or retaining counsel does not stop payroll deductions overnight. Employers must keep withholding until they receive a formal modification or termination notice from the Sheriff or court.',
      },
    ],
  },
  {
    code: 'WG-006',
    slug: 'wg-006',
    officialName: 'Claim of Exemption (Wage Garnishment)',
    shortTitle: 'Wage Garnishment Claim of Exemption',
    category: 'Wage Garnishment',
    statute: 'Cal. Civ. Proc. Code § 706.051',
    deadlineSummary: 'Can be filed anytime during an active garnishment; act before your next pay cycle',
    urgencyLevel: 'High',
    directAnswer:
      'Form WG-006 (paired with Financial Statement Form WG-007) lets a California employee ask the Levying Officer and court to reduce or completely stop a consumer wage garnishment because the earnings are necessary for the support of the employee or their family under Cal. Civ. Proc. Code § 706.051.',
    botAction: 'Garnishing my paycheck (Wage Garnishment)',
    botKicker: 'Form WG-006 (Claim of Exemption — Wage Garnishment)',
    headline: 'Filing California Form WG-006? How can our debt attorneys help?',
    metaDescription:
      'How California Judicial Council Form WG-006 and WG-007 reduce or stop wage garnishments under CCP § 706.051, where to file them, and how to avoid rejection.',
    whatItMeans:
      'California law protects wages needed for essential living expenses (rent/mortgage, groceries, utilities, transportation, childcare, healthcare) unless the underlying debt was for common necessaries of life. Form WG-006 must be accompanied by a complete, accurate Financial Statement (Form WG-007) and delivered to the County Sheriff listed on your Form WG-002.',
    keyFieldsToCheck: [
      { field: 'Item 4 (Amount Exempt)', meaning: 'Specify whether you are claiming all earnings exempt or proposing a smaller affordable deduction per pay period.' },
      { field: 'Companion Form WG-007', meaning: 'Detailed monthly household income and living expense breakdown — incomplete or inconsistent budgets invite creditor opposition.' },
      { field: 'Levying Officer File Number', meaning: 'Must match the Sheriff file number on Form WG-002 so the Levying Officer processes your claim.' },
    ],
    whatToDoNext: [
      'Gather your Form WG-002 garnishment notice plus two recent months of paystubs, bank statements, and monthly expense records.',
      'For consumer debt judgments strictly below $7,000, our $299 flat-fee Collection Self-Defense Claim of Exemption (COE) program prepares your forms and submission instructions (self-represented; attorney hearing appearance not included).',
      'For judgments $7,000+, evaluate Attorney Negotiated Judgment Settlement (ANJS) so the underlying judgment is resolved permanently rather than facing repeated garnishments.',
    ],
    commonMistakes: [
      'Submitting Form WG-006 without attaching Financial Statement Form WG-007.',
      'Trying to use WG-006 for tax (IRS/FTB), child support, or spousal support garnishments — different statutory rules apply.',
    ],
    relatedForms: ['wg-002', 'ej-160', 'civ-100'],
    faqs: [
      {
        question: 'Where do I submit Form WG-006 in California?',
        answer:
          'Deliver the original signed Form WG-006 and Form WG-007 (plus copies) to the Levying Officer (County Sheriff) named at the top of your Form WG-002 Earnings Withholding Order — NOT directly to the courthouse.',
      },
      {
        question: 'Does a Claim of Exemption erase the underlying judgment?',
        answer:
          'No. A successful Claim of Exemption reduces or stops current paycheck deductions while your financial hardship continues, but the judgment remains active and continues accruing interest until settled or satisfied.',
      },
    ],
  },
  {
    code: 'EJ-150',
    slug: 'ej-150',
    officialName: 'Notice of Levy',
    shortTitle: 'California Bank Account Notice of Levy',
    category: 'Bank Levy & Property Lien',
    statute: 'Cal. Civ. Proc. Code § 703.520 & § 704.220',
    deadlineSummary: '15 calendar days from delivery of Notice of Levy (20 days if mailed)',
    urgencyLevel: 'Critical',
    directAnswer:
      'Form EJ-150 (Notice of Levy) notifies you that a County Sheriff has levied and frozen funds in your California bank account under a Writ of Execution (Form EJ-130). You generally have 15 calendar days from personal delivery (20 days if served by mail within California) to deliver a Claim of Exemption (Form EJ-160) to the Levying Officer before the bank disburses frozen funds to the creditor.',
    botAction: 'Taking money from my bank account (Bank Levy)',
    botKicker: 'Form EJ-150 (Notice of Levy) · 15-Day Exemption Window',
    headline: 'Received California Form EJ-150? How can our debt attorneys help?',
    metaDescription:
      'Bank account frozen under California Form EJ-150 (Notice of Levy)? Learn your strict 15-day Claim of Exemption window (CCP § 703.520), exempt funds, and urgent defense options.',
    whatItMeans:
      'Creditors in California are not required to warn you before freezing a bank account. Once the bank receives the Writ of Execution and Form EJ-150, it places a hold on funds up to the levy amount (subject to California’s automatic minimum account exemption under CCP § 704.220 and protected federal benefit lookbacks). Timing is urgent before the Levying Officer releases funds to the creditor.',
    keyFieldsToCheck: [
      { field: 'Date of Notice / Mailing', meaning: 'Starts your strict 15-day (or 20-day mailed) statutory Claim of Exemption window under CCP § 703.520.' },
      { field: 'Levying Officer File Number & Address', meaning: 'The County Sheriff office holding the levy where Form EJ-160 must be delivered.' },
      { field: 'Amount to Satisfy Judgment', meaning: 'Total judgment balance, accrued 10% statutory interest, and Sheriff levy fees.' },
    ],
    whatToDoNext: [
      'Check the exact date of the bank freeze and whether funds have already been sent to the Sheriff or creditor.',
      'Identify whether any frozen funds came from exempt sources (Social Security, SSI, VA benefits, disability, unemployment, or 75%+ of recently deposited paid earnings).',
      'Contact California judgment defense counsel immediately — if funds have not been disbursed, attorneys can evaluate urgent Claim of Exemption steps, Motion to Vacate screening (if you never knew about the lawsuit), or negotiating for levied funds to be credited toward settling the judgment (not guaranteed; timing is critical).',
    ],
    commonMistakes: [
      'Assuming frozen money is automatically gone forever without checking exemptions or disbursement status.',
      'Missing the strict 15-day statutory deadline to deliver Form EJ-160 to the County Sheriff.',
    ],
    relatedForms: ['ej-160', 'wg-002', 'civ-100', 'ej-001'],
    faqs: [
      {
        question: 'Are Social Security or disability funds protected from a Form EJ-150 bank levy?',
        answer:
          'Yes. Federal and California law protect directly deposited Social Security, SSI, VA, and qualifying public disability benefits, and California’s CCP § 704.220 also provides an automatic minimum protection amount in a single deposit account.',
      },
      {
        question: 'Can levied bank funds be applied toward a negotiated settlement?',
        answer:
          'Depending on timing and whether the Levying Officer has released the funds, attorneys may explore negotiating for levied funds to count toward settling the judgment — though recovery or credit can never be guaranteed and speed is critical.',
      },
    ],
  },
  {
    code: 'EJ-160',
    slug: 'ej-160',
    officialName: 'Claim of Exemption (Enforcement of Judgment)',
    shortTitle: 'Bank Levy Claim of Exemption Form',
    category: 'Bank Levy & Property Lien',
    statute: 'Cal. Civ. Proc. Code § 703.520',
    deadlineSummary: '15 calendar days from Notice of Levy delivery (20 days if mailed)',
    urgencyLevel: 'Critical',
    directAnswer:
      'Judicial Council Form EJ-160 (paired with Financial Statement Form EJ-165 when claiming hardship/needs-based exemptions) is used to release exempt funds frozen in a California bank levy. Under Cal. Civ. Proc. Code § 703.520, it must be delivered to the Levying Officer (County Sheriff) within 15 days of delivery of the Notice of Levy (20 days if mailed in California).',
    botAction: 'Taking money from my bank account (Bank Levy)',
    botKicker: 'Form EJ-160 (Bank Levy Claim of Exemption) · Urgent Filing',
    headline: 'Need California Form EJ-160? How can our debt attorneys help?',
    metaDescription:
      'How to use California Form EJ-160 (Claim of Exemption) within 15 days of a bank levy under CCP § 703.520, required statutory citations, and how to resolve the underlying judgment.',
    whatItMeans:
      'Form EJ-160 requires citing the exact California Code of Civil Procedure section that exempts your frozen funds (for example, CCP § 704.070 for paid earnings, CCP § 704.080 for public benefits, or CCP § 704.220 for minimum basic living funds) and attaching tracing proof such as bank statements and paystubs.',
    keyFieldsToCheck: [
      { field: 'Item 4 (Property Claimed Exempt)', meaning: 'Identify the exact bank account and dollar amount frozen.' },
      { field: 'Item 5 (Code Section Cited)', meaning: 'Must cite the specific California statute supporting the exemption (e.g., CCP § 704.070, § 704.080, § 704.220).' },
      { field: 'Item 6 (Facts & Tracing Proof)', meaning: 'Attach bank statements showing deposits came from exempt wages or benefits.' },
    ],
    whatToDoNext: [
      'Gather 60 days of bank statements showing the source of the frozen deposits.',
      'Deliver Form EJ-160 (and EJ-165 if applicable) to the County Sheriff listed on Form EJ-150 before the 15-day window closes.',
      'Resolve the underlying judgment through Attorney Negotiated Judgment Settlement (ANJS) or Motion to Vacate screening so the creditor does not levy your account again next month.',
    ],
    commonMistakes: [
      'Leaving Item 5 (statutory code section) blank or failing to include bank statements tracing exempt deposits.',
      'Filing Form EJ-160 at the courthouse instead of delivering it to the County Sheriff handling the levy.',
    ],
    relatedForms: ['ej-150', 'wg-006', 'civ-100'],
    faqs: [
      {
        question: 'What if the creditor opposes my Form EJ-160 Claim of Exemption?',
        answer:
          'If the judgment creditor files a Notice of Opposition, the Superior Court schedules a hearing to decide whether the funds are exempt. Having clean tracing documents and California legal counsel helps protect your claim and position the case for settlement.',
      },
    ],
  },
  {
    code: 'EJ-001',
    slug: 'ej-001',
    officialName: 'Abstract of Judgment — Civil and Small Claims',
    shortTitle: 'California Property Judgment Lien',
    category: 'Bank Levy & Property Lien',
    statute: 'Cal. Civ. Proc. Code § 697.310 & § 704.730',
    deadlineSummary: 'Remains attached for 10 years (renewable) until satisfied & released',
    urgencyLevel: 'Important',
    directAnswer:
      'Form EJ-001 (Abstract of Judgment) is the court document a judgment creditor records with a California County Recorder to place a real property lien on your home or real estate. Once recorded, it can block refinancing, stall escrow during a home sale, and accrue 10% annual statutory interest until negotiated and released via an Acknowledgment of Satisfaction of Judgment.',
    botAction: 'Put a lien on my property (Abstract of Judgment)',
    botKicker: 'Form EJ-001 (Abstract of Judgment) · Property Lien Relief',
    headline: 'Found a California Form EJ-001 lien on your home? How can our attorneys help?',
    metaDescription:
      'Discovered California Form EJ-001 (Abstract of Judgment) blocking a home sale or refinance? Learn how judgment liens work, California homestead exemptions, and how to negotiate lien release.',
    whatItMeans:
      'Many California homeowners first discover Form EJ-001 in a preliminary title report during a sale or refinance — sometimes years after an old “zombie” default judgment. Recording an Abstract of Judgment attaches a lien to any non-exempt real property you own (or later acquire) in that county.',
    keyFieldsToCheck: [
      { field: 'County Recorder Stamp (Top Right)', meaning: 'Shows the exact recording date, county, and instrument number.' },
      { field: 'Total Amount of Judgment (Item 1)', meaning: 'The original judgment balance — actual payoff demands often include years of 10% annual statutory interest.' },
      { field: 'Date Judgment Entered / Renewed', meaning: 'Determines whether the 10-year judgment period is active, renewed, or expired.' },
    ],
    whatToDoNext: [
      'Share any pending escrow or refinance closing date immediately — lien negotiations and county recording take time.',
      'Audit the underlying judgment docket and proof of service to check for procedural leverage or improper renewal.',
      'Have California judgment defense attorneys negotiate a discounted payoff and coordinate a recorded Acknowledgment of Satisfaction of Judgment (Form EJ-100) to clear title.',
    ],
    commonMistakes: [
      'Paying the creditor’s full inflated escrow demand (principal + years of 10% interest) without having a defense attorney audit the judgment and negotiate.',
      'Waiting until the week of escrow closing to start lien release negotiations.',
    ],
    relatedForms: ['civ-100', 'pos-010', 'ej-150'],
    faqs: [
      {
        question: 'Can a Form EJ-001 lien be removed for less than the full balance?',
        answer:
          'Often yes. Our California attorneys audit the underlying docket, judgment renewal compliance, and California homestead exemption protections (CCP § 704.730) to negotiate reduced payoffs and formal lien releases — though exact savings and closing timelines can never be guaranteed.',
      },
    ],
  },
  {
    code: 'POS-010',
    slug: 'pos-010',
    officialName: 'Proof of Service of Summons',
    shortTitle: 'California Proof of Service (Sewer Service Audit)',
    category: 'Default & Service',
    statute: 'Cal. Civ. Proc. Code § 415.10, § 415.20 & § 473.5',
    deadlineSummary: 'Up to 2 years from judgment entry under CCP § 473.5 if no actual notice',
    urgencyLevel: 'High',
    directAnswer:
      'Form POS-010 (Proof of Service of Summons) is the process server’s sworn statement telling the California court when, where, and how legal papers were delivered to you. Attorneys audit Form POS-010 closely to verify your exact 30- or 40-day deadline — and to uncover “sewer service” defects that can support a Motion to Vacate a Default Judgment under CCP § 473.5.',
    botAction: 'Vacate a default judgment (Motion to Vacate)',
    botKicker: 'Form POS-010 (Proof of Service) · Service & Default Review',
    headline: 'Questions about California Form POS-010? How can our debt attorneys help?',
    metaDescription:
      'Learn how California defense attorneys audit Form POS-010 (Proof of Service of Summons) to verify 30-day vs 40-day deadlines and challenge improper service on a Motion to Vacate.',
    whatItMeans:
      'Before a creditor can win a default judgment, it must file Form POS-010 proving valid service under California law. Errors on Form POS-010 — such as serving an old address where you no longer lived, failing to attempt due diligence before substituted service, or failing to mail the follow-up copy — can be crucial grounds for challenging a default judgment.',
    keyFieldsToCheck: [
      { field: 'Item 5a (Personal Service)', meaning: 'Claims the papers were handed directly to you — triggers a 30-calendar-day clock.' },
      { field: 'Item 5b (Substituted Service)', meaning: 'Claims papers were left with a co-occupant/workplace AND mailed — triggers a 40-calendar-day clock from the mailing date and requires prior due-diligence attempts.' },
      { field: 'Address & Physical Description', meaning: 'Check whether you actually lived at that address on that date and whether the claimed recipient matches anyone in your household.' },
    ],
    whatToDoNext: [
      'Pull Form POS-010 from your Superior Court docket if you discovered a judgment or garnishment without ever seeing a lawsuit.',
      'Gather objective proof if the address or date is wrong (lease, utility bills, driver’s license, travel/work records).',
      'Request mandatory attorney screening with The Fullman Firm to evaluate whether a Motion to Vacate (M2V) is viable for your facts.',
    ],
    commonMistakes: [
      'Assuming a process server’s Form POS-010 cannot be challenged when you never lived at the listed address.',
      'Waiting too long after discovering the judgment — CCP § 473.5 requires acting within 180 days after written notice of entry of judgment (and within 2 years of entry).',
    ],
    relatedForms: ['civ-100', 'sum-100', 'wg-002', 'ej-150'],
    faqs: [
      {
        question: 'Is leaving court papers on my doorstep without handing them to anyone valid service in California?',
        answer:
          'Generally no. Under California law, personal service requires delivery to you, and substituted service (CCP § 415.20) requires leaving papers with a competent adult at your home or workplace after reasonable diligence plus mailing a follow-up copy. Improper “drop” service may provide grounds to challenge a default.',
      },
    ],
  },
];

export function getFormBySlug(slug: string): CourtFormGuide | undefined {
  return COURT_FORMS.find((f) => f.slug === slug);
}
