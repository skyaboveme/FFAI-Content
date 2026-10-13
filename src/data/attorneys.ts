export interface Attorney {
  name: string;
  slug: string;
  role: string;
  barNumber: string;
  barAdmissionYear: number;
  education: string;
  undergrad: string;
  bio: string;
  quotedCases: string;
  areasOfPractice: string[];
}

export const ATTORNEYS: Attorney[] = [
  {
    name: "Adam C. Fullman",
    slug: "adam-c-fullman",
    role: "Founding Partner & Managing Attorney",
    barNumber: "211910",
    barAdmissionYear: 2000,
    education: "University of San Diego School of Law (J.D.)",
    undergrad: "University of California, Irvine (B.A.)",
    bio: "Adam C. Fullman is the founder of The Fullman Firm. After starting his legal career defending large national corporations, Adam transitioned into fighting for everyday consumers against aggressive financial institutions and junk debt buyers in 2005. Over more than two decades, he has pioneered consumer credit defense in California, eliminating millions of dollars in unlawful debt claims.",
    quotedCases: "Specializes in complex debt lawsuit defense, judgment enforcement relief, and affirmative Rosenthal Act counterclaims.",
    areasOfPractice: [
      "California Debt Collection Lawsuit Defense",
      "Motion to Vacate Default Judgments (CCP § 473(b))",
      "Wage Garnishment Stays & Claims of Exemption",
      "Bank Levy Releases (EJ-160)",
      "Rosenthal Fair Debt Collection Practices Act Claims"
    ]
  },
  {
    name: "Christopher J. Peters",
    slug: "christopher-j-peters",
    role: "Partner & Senior Litigator",
    barNumber: "261262",
    barAdmissionYear: 2008,
    education: "Western State College of Law (J.D.)",
    undergrad: "California State University, Long Beach (B.A.)",
    bio: "Christopher J. Peters has defended thousands of Californians against debt buyers, credit card companies, and aggressive collection law firms. Known for meticulous statutory compliance audits and courtroom defense, Chris regularly forces plaintiffs into voluntary dismissals by exposing missing bills of sale and improper chain of title.",
    quotedCases: "Lead litigator on high-volume creditor dockets across Orange, Los Angeles, and Riverside County Superior Courts.",
    areasOfPractice: [
      "Superior Court Lawsuit Defense",
      "Debt Buyer Evidentiary Challenges (CFDBPA)",
      "Motion Practice & Demurrers",
      "Settlement Negotiations & Dismissals with Prejudice"
    ]
  },
  {
    name: "Sam Dehbozorgi",
    slug: "sam-dehbozorgi",
    role: "Partner & Trial Attorney",
    barNumber: "318281",
    barAdmissionYear: 2017,
    education: "Whittier Law School (J.D.)",
    undergrad: "University of California, Riverside (B.A.)",
    bio: "Sam Dehbozorgi is celebrated by clients as an aggressive, compassionate fighter against predatory junk debt collectors. Sam takes on debt collection lawsuits at all stages, from emergency pre-answer deadlines to post-judgment wage garnishments, securing complete dismissals and pennies-on-the-dollar settlements.",
    quotedCases: "Secured hundreds of full lawsuit dismissals against Midland, LVNV, Hunt & Henriques, and Portfolio Recovery Associates.",
    areasOfPractice: [
      "Emergency 30-Day Summons Defense",
      "Junk Debt Buyer Litigation",
      "Post-Judgment Relief & Settlement",
      "Client Advocacy & Legal Strategy"
    ]
  }
];
