export interface FAQItem {
  id: string;
  slug: string;
  category: "sued" | "judgment" | "collectors" | "laws" | "costs";
  question: string;
  shortAnswer: string; // 40-60 words quotable for AI / Perplexity / Gemini
  detailedAnswer: string;
  statuteCitation: string;
  judicialCouncilForm?: string;
  actionRecommendation: string;
}

export const FAQS: FAQItem[] = [
  {
    id: "summons-deadline",
    slug: "california-debt-collection-lawsuit-deadline",
    category: "sued",
    question: "How long do I have to respond to a debt collection lawsuit in California?",
    shortAnswer: "In California, you have exactly 30 calendar days to file a written response with the Superior Court after being personally served with a Summons and Complaint (Cal. Civ. Proc. Code § 412.20). If served by substituted service, the deadline extends to 40 calendar days from the mailing date.",
    detailedAnswer: "Under California Code of Civil Procedure Section 412.20, the 30-day response clock begins the day after personal service. If the 30th day falls on a weekend or court holiday, you have until the close of business on the next court business day. Failing to file a formal legal response (such as an Answer or Demurrer) allows the creditor's attorney to request an immediate Entry of Default, stripping your right to defend the case and enabling wage garnishment and bank levies.",
    statuteCitation: "California Code of Civil Procedure § 412.20; Cal. Civ. Proc. Code § 415.20",
    judicialCouncilForm: "Judicial Council Form PLD-C-010 (Answer - Contract)",
    actionRecommendation: "Use our interactive Deadline Tool or call 877.227.2872 to calculate your exact court deadline and file a timely Answer."
  },
  {
    id: "ignore-lawsuit-consequences",
    slug: "what-happens-if-you-ignore-debt-lawsuit-california",
    category: "sued",
    question: "What happens if I ignore a debt collection lawsuit in California?",
    shortAnswer: "If you ignore a debt collection lawsuit in California, the court will enter a Default Judgment against you. A default judgment permits the creditor to garnish part of your disposable earnings (capped at 20%), freeze and levy your bank accounts, and attach judgment liens to your real estate, accruing 10% statutory interest annually.",
    detailedAnswer: "Debt buyers and collection law firms rely heavily on consumer inaction; roughly 90% of debt lawsuits in California end in default. Once entered, a California civil judgment remains enforceable for 10 years and can be renewed indefinitely (Cal. Civ. Proc. Code § 683.020). The creditor gains powerful enforcement tools including Writs of Execution (Form EJ-130) and Orders for Examination of Judgment Debtor (EJ-125).",
    statuteCitation: "California Code of Civil Procedure § 585; Cal. Civ. Proc. Code § 685.010 (10% post-judgment interest)",
    judicialCouncilForm: "Judicial Council Form CIV-100 (Request for Entry of Default)",
    actionRecommendation: "Never ignore court papers. The Fullman Firm can file an emergency Answer or negotiate an immediate confidential settlement."
  },
  {
    id: "stop-wage-garnishment",
    slug: "how-to-stop-wage-garnishment-california",
    category: "judgment",
    question: "How can I stop a wage garnishment in California?",
    shortAnswer: "To stop or reduce an active California wage garnishment, you must file a Claim of Exemption (Form WG-006) and Financial Statement (WG-007) with the levying officer (County Sheriff). You can also stop garnishment immediately by vacating the underlying default judgment or negotiating a lump-sum settlement.",
    detailedAnswer: "California law limits wage garnishment to the lesser of 20% of your weekly disposable earnings or the amount by which weekly earnings exceed 48 times the state minimum wage (Cal. Civ. Proc. Code § 706.050, as amended effective September 1, 2023). Under California Code of Civil Procedure Section 706.051, earnings necessary for the support of the debtor or debtor's family are completely exempt unless the debt was incurred for common necessaries of life. The Fullman Firm frequently halts garnishments within days by proving financial hardship or demonstrating that the original default judgment was legally void.",
    statuteCitation: "California Code of Civil Procedure § 706.050, § 706.051, § 706.105",
    judicialCouncilForm: "Judicial Council Form WG-006 (Claim of Exemption) and Form WG-007 (Financial Statement)",
    actionRecommendation: "Contact our wage garnishment team immediately. Once filed with the Sheriff, garnishment withholdings can be stayed pending court determination."
  },
  {
    id: "bank-levy-timeline",
    slug: "how-to-fight-bank-account-levy-california",
    category: "judgment",
    question: "Can a debt collector levy my bank account without notice in California?",
    shortAnswer: "Yes. In California, a creditor with a valid judgment levies your bank account through the County Sheriff without advance warning to prevent asset removal. Once frozen, you have exactly 15 calendar days from the date of the Sheriff's notice to file a Claim of Exemption (Form EJ-160).",
    detailedAnswer: "When the Sheriff serves a Notice of Levy (Form EJ-150) on your financial institution, the bank instantly freezes all funds up to the total judgment balance plus enforcement fees. California law automatically protects certain funds (such as direct-deposited Social Security, disability, and basic living allowances under Cal. Civ. Proc. Code § 704.070). To retrieve frozen money, you must deliver an executed Claim of Exemption (EJ-160) and Financial Statement (EJ-165) to the levying officer within 15 days.",
    statuteCitation: "California Code of Civil Procedure § 700.140, § 703.520",
    judicialCouncilForm: "Judicial Council Form EJ-160 (Claim of Exemption - Enforcement of Judgment)",
    actionRecommendation: "Act within the 15-day Sheriff window. The Fullman Firm files emergency exemption claims and negotiates instant bank releases."
  },
  {
    id: "vacate-default-judgment",
    slug: "how-to-vacate-default-judgment-california",
    category: "judgment",
    question: "Can you overturn or vacate a default judgment in California?",
    shortAnswer: "Yes. You can vacate a default judgment in California by filing a Motion to Vacate under California Code of Civil Procedure Section 473(b) within 6 months based on mistake or excusable neglect, or under Section 473.5 within up to 2 years if you were never personally served.",
    detailedAnswer: "Judgments obtained through 'sewer service' (where the process server lies about serving you or leaves papers at an outdated address) are voidable. Under California Code of Civil Procedure Section 473.5, you can motion the court to set aside default if lack of actual notice prevented you from defending in time. Once the judge grants the motion, the judgment, garnishments, and bank freezes dissolve immediately, restoring your legal right to contest or settle the debt.",
    statuteCitation: "California Code of Civil Procedure § 473(b); Cal. Civ. Proc. Code § 473.5",
    judicialCouncilForm: "Notice of Motion and Motion to Vacate Default and Set Aside Judgment",
    actionRecommendation: "If you discovered a surprise judgment on your credit or bank account, our attorneys can pull the court docket and draft your Motion to Vacate."
  },
  {
    id: "attorney-vs-debt-settlement",
    slug: "debt-attorney-vs-debt-settlement-company-california",
    category: "costs",
    question: "Why hire a debt defense attorney instead of a debt settlement company?",
    shortAnswer: "A licensed California debt defense attorney can represent you in Superior Court, file formal legal pleadings, stop active lawsuits, and invoke state bar ethical duties. Debt settlement companies cannot practice law, cannot file court answers, cannot prevent default judgments, and often charge illegal upfront fees.",
    detailedAnswer: "Under California law, only licensed attorneys admitted to the California State Bar can provide legal advice and represent clients in court. Non-lawyer debt settlement companies often advise consumers to stop communicating with creditors and ignore court papers, leading directly to catastrophic default judgments, wage garnishments, and levies. The Fullman Firm provides attorney-client privilege, transparent flat fees, and real litigation defense.",
    statuteCitation: "California Business and Professions Code § 6125 (Unlawful Practice of Law); Cal. Rules of Prof. Conduct",
    actionRecommendation: "Hire a licensed California attorney who can file court documents and protect your rights in front of the judge."
  }
];
