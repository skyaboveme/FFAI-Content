export interface Review {
  author: string;
  source: "Google" | "Yelp" | "Trustindex";
  rating: number;
  date: string;
  text: string;
  attorneyOrStaffMentioned?: string;
  caseType: string;
  verified: boolean;
}

export const REVIEWS: Review[] = [
  {
    author: "melnhay",
    source: "Google",
    rating: 5,
    date: "August 10, 2026",
    text: "If you are being sued or dealing with a debt settlement case, I highly recommend contacting The Fullman Firm right away. I was being sued for over $12,000 by one of the largest auto companies. Within just a matter of days, The Fullman Firm literally got my case dismissed! I ended up paying $0 to the plaintiff. They saved me a tremendous amount of money and spared me the stress and uncertainty of going to court.",
    attorneyOrStaffMentioned: "Sam Dehbozorgi & Byron Roca",
    caseType: "Lawsuit Dismissal ($12,000 Auto Debt)",
    verified: true
  },
  {
    author: "Diana M.",
    source: "Yelp",
    rating: 5,
    date: "September 10, 2026",
    text: "Sam and Byron are truly some of the best people I've worked with. They took what was a giant source of anxiety and handled everything with ease. They were professional and would respond quickly anytime I had a question and helped me to resolve the situation. I really do appreciate them and everything they did.",
    attorneyOrStaffMentioned: "Sam Dehbozorgi & Byron Roca",
    caseType: "Debt Lawsuit Defense",
    verified: true
  },
  {
    author: "JJ Barb",
    source: "Trustindex",
    rating: 5,
    date: "August 17, 2026",
    text: "Highly experienced lawyers for the everyday man. The Fullman Firm was amazing to work with. I had a judgment against me and was dealing with a wage garnishment that was causing a lot of stress. Their team acted quickly, got the garnishment stopped, and then negotiated the judgment for significantly less than what I originally owed.",
    attorneyOrStaffMentioned: "The Fullman Firm Legal Team",
    caseType: "Stopped Wage Garnishment & Judgment Settlement",
    verified: true
  },
  {
    author: "Magic Media P.",
    source: "Yelp",
    rating: 5,
    date: "August 18, 2026",
    text: "Fullman Firm is by far one of the best law firms when it comes to handling debt-related matters, court summons, lawsuits, and more. The attorney who handled my case, Byron Roca, was professional, reassuring, and made me feel confident that everything was being taken care of. Having someone who makes you feel supported during a stressful situation makes a huge difference.",
    attorneyOrStaffMentioned: "Byron Roca",
    caseType: "Court Summons & Lawsuit Defense",
    verified: true
  },
  {
    author: "Heather Whiteley",
    source: "Google",
    rating: 5,
    date: "July 30, 2026",
    text: "When I got served for collections, I was scared. I reached out to The Fullman Firm because I had no idea what to do. My attorneys Chris and Sam and case manager Byron took on my case and in a few short months, had this dismissed. Again, still dealing with a personal struggle, Byron offered me the payment arrangements for the dismissal which helped me immensely. If you get served for collections, please don't wait.",
    attorneyOrStaffMentioned: "Christopher Peters, Sam Dehbozorgi & Byron Roca",
    caseType: "Lawsuit Dismissed",
    verified: true
  },
  {
    author: "Alessandra Sarraf",
    source: "Google",
    rating: 5,
    date: "August 4, 2026",
    text: "I don't have enough words to thank The Fullman Firm team, especially Sofia for her dedication to my case. They helped me negotiate the best deal to make possible for me to pay my debt and get to a much better financial situation! They fought for me, always held to their word and were transparent about everything—no hidden fees, no surprises!",
    attorneyOrStaffMentioned: "Sofia Wallach",
    caseType: "Debt Settlement",
    verified: true
  },
  {
    author: "Renato R.",
    source: "Google",
    rating: 5,
    date: "August 12, 2026",
    text: "I talked to a paralegal at another firm who quoted me $2,000 to take on a $9,000 summons. I called The Fullman Firm and they were a lot more accommodating and the price for the same service was a lot cheaper. I signed up with The Fullman Firm because they were better in customer service and truly cared.",
    attorneyOrStaffMentioned: "Intake & Legal Defense Team",
    caseType: "Affordable Lawsuit Defense Summons",
    verified: true
  },
  {
    author: "Lisa S. (Waters)",
    source: "Yelp",
    rating: 5,
    date: "August 25, 2026",
    text: "Absolutely would recommend this service to anyone in this position of owing a debt collector. Sam was amazing and reassuring. Hope I never have to use them again, but if I do have to, I will definitely call them again!",
    attorneyOrStaffMentioned: "Sam Dehbozorgi",
    caseType: "Debt Collector Defense",
    verified: true
  }
];
