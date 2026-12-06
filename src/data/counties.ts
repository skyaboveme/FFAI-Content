// County court data for the seven highest-volume California consumer-debt venues.
// Addresses and URLs are public court information. Courts relocate and reassign
// calendars, so every page that renders this data carries a "verify with the clerk"
// notice and `lastVerified` below should be bumped whenever a human re-checks it.

export interface Courthouse {
  name: string;
  address: string; // street, city, ZIP
  role: string; // what this location typically handles (EN)
  roleEs: string;
}

export interface CountyCity {
  slug: string;
  name: string;
  /** Index into County.courthouses — the location closest to / typically serving this city. */
  courthouse: number;
  note: string;
  noteEs: string;
}

export interface County {
  slug: string; // URL slug, e.g. "orange-county"
  name: string; // "Orange County"
  /** Exact string used in CASE_RESULTS.countyCourt and CollectorProfile.californiaCourts. */
  dataName: string;
  formalCourtName: string;
  courtWebsite: string;
  /** Index of the courthouse where civil (collection) filings are generally made. */
  civilFilingCourthouse: number;
  courthouses: Courthouse[];
  cities: CountyCity[];
  /** County-specific procedural observations (EN). Kept hedged: always confirm with the clerk. */
  localProcess: string[];
  localProcessEs: string[];
  /** Firm office closest to this county, if any. */
  nearestOffice: string;
  nearestOfficeEs: string;
  lastVerified: string;
}

export const COUNTIES: County[] = [
  {
    slug: "los-angeles-county",
    name: "Los Angeles County",
    dataName: "Los Angeles County Superior Court",
    formalCourtName: "Superior Court of California, County of Los Angeles",
    courtWebsite: "https://www.lacourt.ca.gov",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Stanley Mosk Courthouse", address: "111 N. Hill Street, Los Angeles, CA 90012", role: "Central civil hub; limited and unlimited civil, civil clerk's office.", roleEs: "Centro civil principal; casos civiles limitados e ilimitados y oficina del secretario civil." },
      { name: "Long Beach Courthouse", address: "275 Magnolia Avenue, Long Beach, CA 90802", role: "South District courthouse serving Long Beach and surrounding communities.", roleEs: "Juzgado del Distrito Sur que atiende Long Beach y comunidades cercanas." },
      { name: "Pasadena Courthouse", address: "300 E. Walnut Street, Pasadena, CA 91101", role: "Northeast District courthouse serving Pasadena and the San Gabriel Valley.", roleEs: "Juzgado del Distrito Noreste que atiende Pasadena y el Valle de San Gabriel." },
      { name: "Torrance Courthouse", address: "825 Maple Avenue, Torrance, CA 90503", role: "Southwest District courthouse serving the South Bay.", roleEs: "Juzgado del Distrito Suroeste que atiende el South Bay." },
      { name: "Pomona Courthouse South", address: "400 Civic Center Plaza, Pomona, CA 91766", role: "East District courthouse serving Pomona and the Pomona Valley.", roleEs: "Juzgado del Distrito Este que atiende Pomona y su valle." },
    ],
    cities: [
      { slug: "los-angeles", name: "Los Angeles", courthouse: 0, note: "The City of Los Angeles spans several court districts; the courthouse printed on your summons controls where you file.", noteEs: "La ciudad de Los Ángeles abarca varios distritos judiciales; el juzgado indicado en su citatorio determina dónde presentar su respuesta." },
      { slug: "long-beach", name: "Long Beach", courthouse: 1, note: "Long Beach residents are generally served by the Long Beach Courthouse in the South District.", noteEs: "Los residentes de Long Beach generalmente son atendidos por el juzgado de Long Beach en el Distrito Sur." },
      { slug: "pasadena", name: "Pasadena", courthouse: 2, note: "Pasadena sits in the Northeast District, served by the Pasadena Courthouse.", noteEs: "Pasadena pertenece al Distrito Noreste, atendido por el juzgado de Pasadena." },
      { slug: "torrance", name: "Torrance", courthouse: 3, note: "Torrance and the South Bay are served by the Torrance Courthouse in the Southwest District.", noteEs: "Torrance y el South Bay son atendidos por el juzgado de Torrance en el Distrito Suroeste." },
      { slug: "pomona", name: "Pomona", courthouse: 4, note: "Pomona is served by the Pomona Courthouse South in the East District.", noteEs: "Pomona es atendida por el juzgado Pomona South en el Distrito Este." },
    ],
    localProcess: [
      "Los Angeles Superior Court assigns limited civil collection cases to a courthouse by district. The case number on your summons and complaint identifies the court that has your case — file your Answer there, not at the closest courthouse.",
      "The court operates an online case-lookup system. You can search by name or case number to confirm whether the plaintiff has already requested a default (Form CIV-100).",
      "Courts in Los Angeles County accept electronic filing through approved providers; a first-appearance fee applies unless a fee waiver is granted.",
    ],
    localProcessEs: [
      "El Tribunal Superior de Los Ángeles asigna los casos civiles limitados de cobranza a un juzgado según el distrito. El número de caso en su citatorio y demanda indica el tribunal que tiene su caso; presente su respuesta allí, no en el juzgado más cercano.",
      "El tribunal ofrece un sistema de consulta de casos en línea. Puede buscar por nombre o número de caso para confirmar si el demandante ya solicitó una rebeldía (Formulario CIV-100).",
      "Los tribunales del condado de Los Ángeles aceptan presentación electrónica mediante proveedores aprobados; se aplica una tarifa de primera comparecencia salvo que se otorgue una exención de cuotas.",
    ],
    nearestOffice: "Santa Ana (Orange County HQ), about 35 miles southeast of downtown Los Angeles",
    nearestOfficeEs: "Santa Ana (sede del condado de Orange), a unas 35 millas al sureste del centro de Los Ángeles",
    lastVerified: "October 2026",
  },
  {
    slug: "orange-county",
    name: "Orange County",
    dataName: "Orange County Superior Court",
    formalCourtName: "Superior Court of California, County of Orange",
    courtWebsite: "https://www.occourts.org",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Central Justice Center", address: "700 Civic Center Drive West, Santa Ana, CA 92701", role: "Civil filings (limited and unlimited) are generally centralized here.", roleEs: "Las presentaciones civiles (limitadas e ilimitadas) generalmente se centralizan aquí." },
      { name: "North Justice Center", address: "1275 N. Berkeley Avenue, Fullerton, CA 92832", role: "Regional courthouse for north county; small claims and other case types.", roleEs: "Juzgado regional del norte del condado; reclamos menores y otros tipos de casos." },
      { name: "Harbor Justice Center", address: "4601 Jamboree Road, Newport Beach, CA 92660", role: "Regional courthouse for coastal and central county communities.", roleEs: "Juzgado regional para comunidades costeras y del centro del condado." },
      { name: "West Justice Center", address: "8141 13th Street, Westminster, CA 92683", role: "Regional courthouse for west county communities.", roleEs: "Juzgado regional para comunidades del oeste del condado." },
    ],
    cities: [
      { slug: "santa-ana", name: "Santa Ana", courthouse: 0, note: "Santa Ana is home to the Central Justice Center, where civil collection lawsuits are generally filed.", noteEs: "Santa Ana alberga el Central Justice Center, donde generalmente se presentan las demandas civiles de cobranza." },
      { slug: "anaheim", name: "Anaheim", courthouse: 1, note: "Anaheim residents are nearest the North Justice Center, but civil collection cases are generally still filed at Central in Santa Ana.", noteEs: "Los residentes de Anaheim están más cerca del North Justice Center, pero los casos civiles de cobranza generalmente se presentan en el Central en Santa Ana." },
      { slug: "irvine", name: "Irvine", courthouse: 2, note: "Irvine residents are nearest the Harbor Justice Center; confirm the filing location printed on your summons.", noteEs: "Los residentes de Irvine están más cerca del Harbor Justice Center; confirme el lugar de presentación indicado en su citatorio." },
      { slug: "huntington-beach", name: "Huntington Beach", courthouse: 3, note: "Huntington Beach residents are nearest the West Justice Center; confirm the filing location printed on your summons.", noteEs: "Los residentes de Huntington Beach están más cerca del West Justice Center; confirme el lugar de presentación indicado en su citatorio." },
    ],
    localProcess: [
      "Orange County concentrates civil litigation at the Central Justice Center in Santa Ana. Regional justice centers handle other case types, so confirm on your summons where to file.",
      "Once the 30-day window closes, a plaintiff can ask the clerk to enter default, so confirm your deadline immediately rather than waiting for the first hearing date.",
      "The Fullman Firm's headquarters is in Santa Ana, a short drive from the Central Justice Center, allowing same-day filing when time is short.",
    ],
    localProcessEs: [
      "El condado de Orange concentra los litigios civiles en el Central Justice Center de Santa Ana. Los centros regionales atienden otros tipos de casos, así que confirme en su citatorio dónde presentar.",
      "Una vez vencido el plazo de 30 días, el demandante puede pedir al secretario que registre la rebeldía; confirme su plazo de inmediato en lugar de esperar la primera fecha de audiencia.",
      "La sede de The Fullman Firm está en Santa Ana, muy cerca del Central Justice Center, lo que permite presentar el mismo día cuando el tiempo es corto.",
    ],
    nearestOffice: "Santa Ana (Orange County HQ) — 1851 E. First Street, Suite 900",
    nearestOfficeEs: "Santa Ana (sede del condado de Orange) — 1851 E. First Street, Suite 900",
    lastVerified: "October 2026",
  },
  {
    slug: "san-diego-county",
    name: "San Diego County",
    dataName: "San Diego County Superior Court",
    formalCourtName: "Superior Court of California, County of San Diego",
    courtWebsite: "https://www.sdcourt.ca.gov",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Hall of Justice", address: "330 W. Broadway, San Diego, CA 92101", role: "Central civil courthouse; civil business office.", roleEs: "Juzgado civil central; oficina de asuntos civiles." },
      { name: "South County Regional Center", address: "500 Third Avenue, Chula Vista, CA 91910", role: "Regional courthouse for the South Bay and border communities.", roleEs: "Juzgado regional para el sur del condado y comunidades fronterizas." },
      { name: "North County Regional Center", address: "325 S. Melrose Drive, Vista, CA 92081", role: "Regional courthouse for North County communities including Oceanside and Vista.", roleEs: "Juzgado regional para el norte del condado, incluyendo Oceanside y Vista." },
      { name: "East County Regional Center", address: "250 E. Main Street, El Cajon, CA 92020", role: "Regional courthouse for East County communities.", roleEs: "Juzgado regional para comunidades del este del condado." },
    ],
    cities: [
      { slug: "san-diego", name: "San Diego", courthouse: 0, note: "City of San Diego civil filings are typically made at the downtown Hall of Justice.", noteEs: "Las presentaciones civiles de la ciudad de San Diego generalmente se hacen en el Hall of Justice del centro." },
      { slug: "chula-vista", name: "Chula Vista", courthouse: 1, note: "Chula Vista residents are served by the South County Regional Center.", noteEs: "Los residentes de Chula Vista son atendidos por el South County Regional Center." },
      { slug: "oceanside", name: "Oceanside", courthouse: 2, note: "Oceanside residents are served by the North County Regional Center in Vista.", noteEs: "Los residentes de Oceanside son atendidos por el North County Regional Center en Vista." },
      { slug: "el-cajon", name: "El Cajon", courthouse: 3, note: "El Cajon is the seat of the East County Regional Center.", noteEs: "El Cajon es sede del East County Regional Center." },
    ],
    localProcess: [
      "San Diego County is geographically large and hears limited civil cases at both the downtown courthouse and regional centers. Your summons states which location has your case.",
      "California law permits remote appearances at many civil hearings (Code Civ. Proc. § 367.75), which can matter if your assigned courthouse is far from home.",
      "Whatever the venue, read the complaint closely: California requires debt buyers to plead specific facts about the debt and chain of ownership (Civ. Code § 1788.58).",
    ],
    localProcessEs: [
      "El condado de San Diego es geográficamente grande y atiende casos civiles limitados tanto en el juzgado del centro como en centros regionales. Su citatorio indica qué ubicación tiene su caso.",
      "La ley de California permite comparecencias remotas en muchas audiencias civiles (Código de Proc. Civil § 367.75), lo cual puede importar si su juzgado asignado queda lejos de su hogar.",
      "Sea cual sea el foro, lea la demanda con cuidado: California exige que los compradores de deuda aleguen hechos específicos sobre la deuda y la cadena de titularidad (Código Civil § 1788.58).",
    ],
    nearestOffice: "Santa Ana (Orange County HQ), about 90 miles north of San Diego; remote consultations available",
    nearestOfficeEs: "Santa Ana (sede del condado de Orange), a unas 90 millas al norte de San Diego; consultas remotas disponibles",
    lastVerified: "October 2026",
  },
  {
    slug: "riverside-county",
    name: "Riverside County",
    dataName: "Riverside County Superior Court",
    formalCourtName: "Superior Court of California, County of Riverside",
    courtWebsite: "https://www.riverside.courts.ca.gov",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Riverside Historic Courthouse", address: "4050 Main Street, Riverside, CA 92501", role: "Central courthouse; civil business office.", roleEs: "Juzgado central; oficina de asuntos civiles." },
      { name: "Southwest Justice Center", address: "30755-D Auld Road, Murrieta, CA 92563", role: "Regional courthouse serving Temecula, Murrieta and southwest county.", roleEs: "Juzgado regional que atiende Temecula, Murrieta y el suroeste del condado." },
      { name: "Larson Justice Center", address: "46-200 Oasis Street, Indio, CA 92201", role: "Regional courthouse serving the Coachella Valley.", roleEs: "Juzgado regional que atiende el Valle de Coachella." },
    ],
    cities: [
      { slug: "riverside", name: "Riverside", courthouse: 0, note: "The City of Riverside is served by the Riverside Historic Courthouse.", noteEs: "La ciudad de Riverside es atendida por el Riverside Historic Courthouse." },
      { slug: "moreno-valley", name: "Moreno Valley", courthouse: 0, note: "Moreno Valley civil cases are typically handled out of Riverside; confirm on your summons.", noteEs: "Los casos civiles de Moreno Valley generalmente se manejan desde Riverside; confirme en su citatorio." },
      { slug: "temecula", name: "Temecula", courthouse: 1, note: "Temecula is served by the Southwest Justice Center in Murrieta.", noteEs: "Temecula es atendida por el Southwest Justice Center en Murrieta." },
      { slug: "indio", name: "Indio", courthouse: 2, note: "Indio hosts the Larson Justice Center, serving the Coachella Valley.", noteEs: "Indio alberga el Larson Justice Center, que atiende el Valle de Coachella." },
    ],
    localProcess: [
      "Riverside County stretches from the Inland Empire to the Coachella Valley. Distances to a courthouse can exceed 100 miles, so remote appearance options (Code Civ. Proc. § 367.75) and e-filing matter.",
      "Confirm the courthouse listed on your summons before filing; filing at the wrong location can cost time you do not have inside the 30-day window.",
      "Debt-buyer complaints are often mass-filed from templates. Compare the account number, balance and original creditor in your complaint against your own records.",
    ],
    localProcessEs: [
      "El condado de Riverside se extiende desde el Inland Empire hasta el Valle de Coachella. Las distancias hasta un juzgado pueden superar las 100 millas, por lo que las comparecencias remotas (Código de Proc. Civil § 367.75) y la presentación electrónica son importantes.",
      "Confirme el juzgado indicado en su citatorio antes de presentar; presentar en el lugar equivocado puede costar tiempo que no tiene dentro de los 30 días.",
      "Las demandas de compradores de deuda suelen presentarse en masa a partir de plantillas. Compare el número de cuenta, el saldo y el acreedor original de su demanda con sus propios registros.",
    ],
    nearestOffice: "Santa Ana (Orange County HQ), about 40 miles west of Riverside",
    nearestOfficeEs: "Santa Ana (sede del condado de Orange), a unas 40 millas al oeste de Riverside",
    lastVerified: "October 2026",
  },
  {
    slug: "san-bernardino-county",
    name: "San Bernardino County",
    dataName: "San Bernardino County Superior Court",
    formalCourtName: "Superior Court of California, County of San Bernardino",
    courtWebsite: "https://www.sb-court.org",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "San Bernardino Justice Center", address: "247 W. Third Street, San Bernardino, CA 92415", role: "Central courthouse; civil clerk's office.", roleEs: "Juzgado central; oficina del secretario civil." },
      { name: "Rancho Cucamonga Courthouse (West Valley)", address: "8303 Haven Avenue, Rancho Cucamonga, CA 91730", role: "West Valley courthouse serving Rancho Cucamonga, Ontario and Fontana area.", roleEs: "Juzgado del Valle Oeste que atiende Rancho Cucamonga, Ontario y el área de Fontana." },
      { name: "Victorville Courthouse", address: "14455 Civic Drive, Victorville, CA 92392", role: "High Desert courthouse serving Victorville and surrounding communities.", roleEs: "Juzgado del Alto Desierto que atiende Victorville y comunidades cercanas." },
    ],
    cities: [
      { slug: "san-bernardino", name: "San Bernardino", courthouse: 0, note: "San Bernardino is home to the central Justice Center.", noteEs: "San Bernardino alberga el Justice Center central." },
      { slug: "fontana", name: "Fontana", courthouse: 1, note: "Fontana residents are generally served by West Valley (Rancho Cucamonga); confirm your summons.", noteEs: "Los residentes de Fontana generalmente son atendidos por West Valley (Rancho Cucamonga); confirme su citatorio." },
      { slug: "victorville", name: "Victorville", courthouse: 2, note: "Victorville hosts the High Desert courthouse for the northern part of the county.", noteEs: "Victorville alberga el juzgado del Alto Desierto para la parte norte del condado." },
    ],
    localProcess: [
      "San Bernardino is the largest county in the contiguous United States by area. Courthouses are far apart, so confirming the correct filing location from your summons is critical.",
      "Remote appearances (Code Civ. Proc. § 367.75) and electronic filing can eliminate long drives inside a 30-day deadline.",
      "Do not assume a complaint is accurate just because it names your correct address; compare the account details to your own records.",
    ],
    localProcessEs: [
      "San Bernardino es el condado más grande de los Estados Unidos continentales por superficie. Los juzgados están muy separados, por lo que confirmar el lugar de presentación correcto en su citatorio es crítico.",
      "Las comparecencias remotas (Código de Proc. Civil § 367.75) y la presentación electrónica pueden evitar largos trayectos dentro de un plazo de 30 días.",
      "No suponga que una demanda es exacta solo porque menciona su dirección correcta; compare los datos de la cuenta con sus propios registros.",
    ],
    nearestOffice: "Santa Ana (Orange County HQ), about 50 miles southwest of San Bernardino",
    nearestOfficeEs: "Santa Ana (sede del condado de Orange), a unas 50 millas al suroeste de San Bernardino",
    lastVerified: "October 2026",
  },
  {
    slug: "sacramento-county",
    name: "Sacramento County",
    dataName: "Sacramento County Superior Court",
    formalCourtName: "Superior Court of California, County of Sacramento",
    courtWebsite: "https://www.saccourt.ca.gov",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Gordon D. Schaber Sacramento County Courthouse", address: "720 9th Street, Sacramento, CA 95814", role: "Central courthouse; civil filings and civil clerk.", roleEs: "Juzgado central; presentaciones civiles y secretaría civil." },
    ],
    cities: [
      { slug: "sacramento", name: "Sacramento", courthouse: 0, note: "Sacramento civil filings are made at the Gordon D. Schaber Courthouse downtown.", noteEs: "Las presentaciones civiles de Sacramento se hacen en el Gordon D. Schaber Courthouse del centro." },
      { slug: "elk-grove", name: "Elk Grove", courthouse: 0, note: "Elk Grove residents file civil responses at the downtown Sacramento courthouse. The Fullman Firm's Northern California office is in Elk Grove.", noteEs: "Los residentes de Elk Grove presentan sus respuestas civiles en el juzgado del centro de Sacramento. La oficina del norte de California de The Fullman Firm está en Elk Grove." },
      { slug: "citrus-heights", name: "Citrus Heights", courthouse: 0, note: "Citrus Heights residents file civil responses at the downtown Sacramento courthouse.", noteEs: "Los residentes de Citrus Heights presentan sus respuestas civiles en el juzgado del centro de Sacramento." },
      { slug: "rancho-cordova", name: "Rancho Cordova", courthouse: 0, note: "Rancho Cordova residents file civil responses at the downtown Sacramento courthouse.", noteEs: "Los residentes de Rancho Cordova presentan sus respuestas civiles en el juzgado del centro de Sacramento." },
    ],
    localProcess: [
      "Sacramento County civil filings are generally made at the downtown Gordon D. Schaber Courthouse.",
      "The Fullman Firm maintains a Northern California office in Elk Grove, 9245 Laguna Springs Dr, Suite 200, about 15 miles from the courthouse.",
      "Check the court's online portal for the status of your case and any entered default before assuming you still have time.",
    ],
    localProcessEs: [
      "Las presentaciones civiles del condado de Sacramento generalmente se hacen en el Gordon D. Schaber Courthouse del centro.",
      "The Fullman Firm mantiene una oficina en el norte de California, en Elk Grove (9245 Laguna Springs Dr, Suite 200), a unas 15 millas del juzgado.",
      "Consulte el portal en línea del tribunal para ver el estado de su caso y cualquier rebeldía registrada antes de suponer que aún tiene tiempo.",
    ],
    nearestOffice: "Elk Grove (Northern California) — 9245 Laguna Springs Dr, Suite 200",
    nearestOfficeEs: "Elk Grove (norte de California) — 9245 Laguna Springs Dr, Suite 200",
    lastVerified: "October 2026",
  },
  {
    slug: "santa-clara-county",
    name: "Santa Clara County",
    dataName: "Santa Clara County Superior Court",
    formalCourtName: "Superior Court of California, County of Santa Clara",
    courtWebsite: "https://www.scscourt.org",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Downtown Superior Court", address: "191 N. First Street, San Jose, CA 95113", role: "Civil division; civil filings are generally centralized here.", roleEs: "División civil; las presentaciones civiles generalmente se centralizan aquí." },
    ],
    cities: [
      { slug: "san-jose", name: "San Jose", courthouse: 0, note: "San Jose civil filings are made at the Downtown Superior Court.", noteEs: "Las presentaciones civiles de San José se hacen en el Downtown Superior Court." },
      { slug: "sunnyvale", name: "Sunnyvale", courthouse: 0, note: "Sunnyvale residents file civil responses at the Downtown Superior Court in San Jose.", noteEs: "Los residentes de Sunnyvale presentan sus respuestas civiles en el Downtown Superior Court de San José." },
      { slug: "santa-clara", name: "Santa Clara", courthouse: 0, note: "Santa Clara residents file civil responses at the Downtown Superior Court in San Jose.", noteEs: "Los residentes de Santa Clara presentan sus respuestas civiles en el Downtown Superior Court de San José." },
    ],
    localProcess: [
      "Santa Clara County generally centralizes civil litigation in San Jose, regardless of which city you live in.",
      "Read the amount in controversy on the complaint: limited civil cases (claims up to $35,000) follow different procedures from unlimited civil cases.",
      "Remote appearances (Code Civ. Proc. § 367.75) may reduce the need to travel for case management conferences.",
    ],
    localProcessEs: [
      "El condado de Santa Clara generalmente centraliza el litigio civil en San José, sin importar en qué ciudad viva.",
      "Lea el monto en controversia de la demanda: los casos civiles limitados (reclamos de hasta $35,000) siguen procedimientos distintos a los casos civiles ilimitados.",
      "Las comparecencias remotas (Código de Proc. Civil § 367.75) pueden reducir la necesidad de viajar a las conferencias de manejo del caso.",
    ],
    nearestOffice: "Elk Grove (Northern California), about 120 miles northeast; remote consultations available",
    nearestOfficeEs: "Elk Grove (norte de California), a unas 120 millas al noreste; consultas remotas disponibles",
    lastVerified: "October 2026",
  },
];

export function getCounty(slug: string): County | undefined {
  return COUNTIES.find((c) => c.slug === slug);
}

export function civilCourthouse(county: County): Courthouse {
  return county.courthouses[county.civilFilingCourthouse];
}
