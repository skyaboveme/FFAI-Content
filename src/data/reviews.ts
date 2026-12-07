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

export const REVIEW_SUMMARY = {
  totalCount: 558,
  rating: "4.9",
  writeReviewUrl:
    "https://www.google.com/maps/place/The+Fullman+Firm/@33.7468224,-117.8385609,15z/data=!4m2!3m1!1s0x0:0x14bf7f2738c31741",
  reviewsPageUrl: "https://www.fullmanfirm.com/reviews/",
};

export const REVIEWS: Review[] = [
  {
    author: "Aaron Johnson",
    source: "Google",
    rating: 5,
    date: "18 November 2026",
    text: "I am extremely happy with the Fullman Firm and my attorney Chris and case manager Byron. They are top notch at what they do and were able to have my case dismissed. I highly recommend them both!!",
    attorneyOrStaffMentioned: "Christopher Peters & Byron Roca",
    caseType: "Case Dismissed",
    verified: true,
  },
  {
    author: "Blanca Garcia",
    source: "Trustindex",
    rating: 5,
    date: "16 November 2026",
    text: "Grateful for Everything. Sam Dehbozorgi helped me tremendously. He brought me peace of mind with outcome he achieved with my case. He was also clear in his explanation of the entire process and outcome. I highly recommend him and his law firm.",
    attorneyOrStaffMentioned: "Sam Dehbozorgi",
    caseType: "Debt Defense",
    verified: true,
  },
  {
    author: "deacondaniell",
    source: "Google",
    rating: 5,
    date: "5 November 2026",
    text: "They settled my case saving me a bundle. They took care of everything. Very easy process! Sophia and Chris did an awesome job.",
    attorneyOrStaffMentioned: "Christopher Peters & Sofia Wallach",
    caseType: "Debt Settlement",
    verified: true,
  },
  {
    author: "Cassie Y.",
    source: "Yelp",
    rating: 5,
    date: "2 November 2026",
    text: "Sam did an excellent job on my case. He was quick to respond, got me a favorable outcome in a short time, and his pricing was fair.",
    attorneyOrStaffMentioned: "Sam Dehbozorgi",
    caseType: "Debt Defense",
    verified: true,
  },
  {
    author: "Maia M.",
    source: "Yelp",
    rating: 5,
    date: "25 November 2026",
    text: "Excellent excellent, Sam stopped my garnishment in one day and dropped my settlement to where I can still LIVE and get this all over with. If you do not go with them you are not making a good decision. They are extremely fast and they will tell you the truth. Well done Fullman Firm.",
    attorneyOrStaffMentioned: "Sam Dehbozorgi",
    caseType: "Stopped Wage Garnishment",
    verified: true,
  },
  {
    author: "ashley martinez",
    source: "Google",
    rating: 5,
    date: "5 December 2026",
    text: "Fast and reliable thank you to Danny Rodriguez will recommend (:",
    attorneyOrStaffMentioned: "Danny Rodriguez",
    caseType: "Client Intake & Defense",
    verified: true,
  },
  {
    author: "Z S.",
    source: "Yelp",
    rating: 5,
    date: "30 October 2026",
    text: "Great outcome for my settlement, and in reasonable time. Sam Dehbozorgi delivered what he promised, and I was able to contact him about my case when needed. His expertise was quite helpful in determining my choices. He also reached out when we had some communication delays, and was able to calm my fears about using the firm in the first place.",
    attorneyOrStaffMentioned: "Sam Dehbozorgi",
    caseType: "Debt Settlement",
    verified: true,
  },
  {
    author: "C S.",
    source: "Yelp",
    rating: 5,
    date: "30 October 2026",
    text: "I cannot thank Attorney Adam Fullman and his incredible team enough for their hard work, dedication, and support throughout my case. My Attorney, along with Gabriel, Casey, and everyone else who contributed went above and beyond to help achieve a successful outcome. What stood out just as much as their professionalism was how kind, compassionate, and responsive everyone was throughout the process. Winning my case means so much to me and my family.",
    attorneyOrStaffMentioned: "Adam Fullman, Gabriel & Casey",
    caseType: "Case Won",
    verified: true,
  },
  {
    author: "Gerald R.",
    source: "Yelp",
    rating: 5,
    date: "29 October 2026",
    text: "5 Stars - Highly Recommend The Fullman Firm! I want to express my sincere appreciation to The Fullman Firm, Chris's team, and especially Gabriel for their outstanding assistance and support throughout my case. I am extremely grateful that my case was ultimately dismissed without having to pay anything! This was an incredible relief, and I couldn't be happier with the outcome.",
    attorneyOrStaffMentioned: "Christopher Peters & Gabriel",
    caseType: "Lawsuit Dismissed ($0 Paid)",
    verified: true,
  },
  {
    author: "Charles S.",
    source: "Yelp",
    rating: 5,
    date: "28 October 2026",
    text: "We had an exceptional experience with The Fullman Firm, and the outcome they achieved for us was truly outstanding. From beginning to end, the entire team was professional, knowledgeable, responsive, and genuinely committed to helping us achieve the best possible outcome. A special thank you to our attorney, Sam, as well as Joseph and Byron, our case manager.",
    attorneyOrStaffMentioned: "Sam Dehbozorgi, Joseph & Byron Roca",
    caseType: "Debt Defense",
    verified: true,
  },
  {
    author: "melnhay",
    source: "Google",
    rating: 5,
    date: "August 10, 2026",
    text: "If you are being sued or dealing with a debt settlement case, I highly recommend contacting The Fullman Firm right away. I was being sued for over $12,000 by one of the largest auto companies. Within just a matter of days, The Fullman Firm literally got my case dismissed! I ended up paying $0 to the plaintiff.",
    attorneyOrStaffMentioned: "Sam Dehbozorgi & Byron Roca",
    caseType: "Lawsuit Dismissal ($12,000 Auto Debt)",
    verified: true,
  },
  {
    author: "Heather Whiteley",
    source: "Google",
    rating: 5,
    date: "July 30, 2026",
    text: "When I got served for collections, I was scared. I reached out to The Fullman Firm because I had no idea what to do. My attorneys Chris and Sam and case manager Byron took on my case and in a few short months, had this dismissed. If you get served for collections, please don't wait.",
    attorneyOrStaffMentioned: "Christopher Peters, Sam Dehbozorgi & Byron Roca",
    caseType: "Lawsuit Dismissed",
    verified: true,
  },
];
