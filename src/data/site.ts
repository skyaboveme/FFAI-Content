// Central site configuration shared by pages, layouts and schema generators.
export const SITE = {
  url: "https://fullmanfirm.ai",
  firmName: "The Fullman Firm",
  phoneDisplay: "877.227.2872",
  phoneTel: "tel:877.227.2872",
  smsDisplay: "1-805-360-3431",
  retainerUrl: "/signup",
  retainerUrlEs: "/es/registro",

  /**
   * COMPLIANCE FLAG — set to `true` ONLY after the firm confirms it can actually
   * intake and communicate with clients in Spanish (staff, phone line, retainer
   * agreement). While `false`, Spanish pages never claim "se habla español" or
   * "atención en español"; they simply offer the same contact channels.
   */
  spanishIntakeAvailable: false,

  /**
   * Programmatic city x collector pages are only indexable when the page carries
   * at least this many firm-verified local data points (case results in the same
   * county). Pages below the threshold render for users but emit noindex,follow
   * so thin pages never dilute the site. Lower to 0 to index everything.
   */
  programmaticIndexThreshold: 1,

  /** Shown on every county / city / situation page. */
  lastReviewed: "October 2026",
} as const;
