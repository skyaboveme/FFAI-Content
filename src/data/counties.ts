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
  {
    slug: "alameda-county",
    name: "Alameda County",
    dataName: "Alameda County Superior Court",
    formalCourtName: "Superior Court of California, County of Alameda",
    courtWebsite: "https://www.alameda.courts.ca.gov",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "René C. Davidson Courthouse", address: "1225 Fallon Street, Oakland, CA 94612", role: "Primary civil courthouse for Alameda County civil filings.", roleEs: "Juzgado civil principal para presentaciones civiles del condado de Alameda." },
      { name: "Hayward Hall of Justice", address: "24405 Amador Street, Hayward, CA 94544", role: "Regional courthouse serving Hayward, Fremont, and southern Alameda County.", roleEs: "Juzgado regional que atiende Hayward, Fremont y el sur del condado de Alameda." },
    ],
    cities: [
      { slug: "oakland", name: "Oakland", courthouse: 0, note: "Oakland civil collection cases are generally filed at René C. Davidson Courthouse or Hayward Hall of Justice — verify the venue printed on your Summons.", noteEs: "Los casos civiles de Oakland generalmente se presentan en René C. Davidson Courthouse o Hayward Hall of Justice; confirme la sede en su citatorio." },
      { slug: "fremont", name: "Fremont", courthouse: 1, note: "Fremont residents are nearest the Hayward Hall of Justice; check your Summons for the assigned civil courthouse.", noteEs: "Los residentes de Fremont están más cerca del Hayward Hall of Justice; confirme en su citatorio el juzgado civil asignado." },
      { slug: "hayward", name: "Hayward", courthouse: 1, note: "Hayward Hall of Justice serves southern Alameda County civil dockets.", noteEs: "Hayward Hall of Justice atiende casos civiles del sur del condado de Alameda." },
    ],
    localProcess: [
      "Alameda County Superior Court supports electronic filing (eFiling) and maintains the eCourt Public Portal for checking case dockets and default status.",
      "Limited civil debt lawsuits (up to $35,000) and unlimited civil cases may be assigned to either Oakland or Hayward — confirm the exact court branch listed on Form SUM-100.",
      "The Fullman Firm defends Alameda County consumers and small businesses statewide with remote court appearances where permitted.",
    ],
    localProcessEs: [
      "El Tribunal Superior del Condado de Alameda acepta presentación electrónica (eFiling) y ofrece el portal público eCourt para verificar expedientes y rebeldías.",
      "Las demandas civiles limitadas (hasta $35,000) e ilimitadas pueden asignarse a Oakland o Hayward; confirme la sede exacta en el Formulario SUM-100.",
      "The Fullman Firm defiende a consumidores y negocios del condado de Alameda en todo California con comparecencias remotas cuando la corte lo permite.",
    ],
    nearestOffice: "Elk Grove (Northern California office); statewide remote representation across Alameda County",
    nearestOfficeEs: "Oficina en Elk Grove (norte de California); representación remota en todo el condado de Alameda",
    lastVerified: "October 2026",
  },
  {
    slug: "contra-costa-county",
    name: "Contra Costa County",
    dataName: "Contra Costa County Superior Court",
    formalCourtName: "Superior Court of California, County of Contra Costa",
    courtWebsite: "https://www.cc-courts.org",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Wakefield Taylor Courthouse", address: "725 Court Street, Martinez, CA 94553", role: "Central civil hub for Contra Costa County civil filings.", roleEs: "Sede civil central para presentaciones civiles del condado de Contra Costa." },
      { name: "George D. Carroll Courthouse", address: "100 37th Street, Richmond, CA 94805", role: "West county regional courthouse.", roleEs: "Juzgado regional del oeste del condado." },
    ],
    cities: [
      { slug: "concord", name: "Concord", courthouse: 0, note: "Concord civil collection lawsuits are generally centralized at the Wakefield Taylor Courthouse in Martinez.", noteEs: "Las demandas civiles de cobranza en Concord generalmente se centralizan en el Wakefield Taylor Courthouse en Martinez." },
      { slug: "walnut-creek", name: "Walnut Creek", courthouse: 0, note: "Walnut Creek civil filings are generally handled in Martinez; confirm the address printed on your Summons.", noteEs: "Las presentaciones civiles de Walnut Creek generalmente se tramitan en Martinez; confirme la dirección en su citatorio." },
      { slug: "richmond", name: "Richmond", courthouse: 1, note: "Richmond residents are nearest the George D. Carroll Courthouse, while civil filings often route through Martinez.", noteEs: "Los residentes de Richmond están más cerca del George D. Carroll Courthouse, aunque los casos civiles suelen tramitarse en Martinez." },
    ],
    localProcess: [
      "Contra Costa County centralizes most civil collection dockets in Martinez (Wakefield Taylor Courthouse).",
      "Always check the court's online Open Access portal by case number to verify whether Form CIV-100 (default) has been filed.",
      "Remote appearances under CCP § 367.75 are frequently available for civil case management conferences.",
    ],
    localProcessEs: [
      "El condado de Contra Costa centraliza la mayoría de las demandas civiles de cobro en Martinez (Wakefield Taylor Courthouse).",
      "Consulte siempre el portal en línea del tribunal por número de caso para verificar si ya se solicitó rebeldía (CIV-100).",
      "Las comparecencias remotas bajo CCP § 367.75 suelen estar disponibles para conferencias de manejo de caso.",
    ],
    nearestOffice: "Elk Grove (Northern California office); statewide remote defense across Contra Costa County",
    nearestOfficeEs: "Oficina en Elk Grove (norte de California); defensa remota en todo el condado de Contra Costa",
    lastVerified: "October 2026",
  },
  {
    slug: "fresno-county",
    name: "Fresno County",
    dataName: "Fresno County Superior Court",
    formalCourtName: "Superior Court of California, County of Fresno",
    courtWebsite: "https://www.fresno.courts.ca.gov",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "B.F. Sisk Courthouse", address: "1130 O Street, Fresno, CA 93721", role: "Central civil courthouse handling limited and unlimited civil collection lawsuits.", roleEs: "Juzgado civil central que atiende demandas civiles limitadas e ilimitadas de cobro." },
    ],
    cities: [
      { slug: "fresno", name: "Fresno", courthouse: 0, note: "Fresno civil debt lawsuits are handled at the B.F. Sisk Courthouse in downtown Fresno.", noteEs: "Las demandas civiles de deudas en Fresno se tramitan en el B.F. Sisk Courthouse en el centro de Fresno." },
      { slug: "clovis", name: "Clovis", courthouse: 0, note: "Clovis residents file civil answers at the B.F. Sisk Courthouse in Fresno.", noteEs: "Los residentes de Clovis presentan sus respuestas civiles en el B.F. Sisk Courthouse en Fresno." },
    ],
    localProcess: [
      "Fresno County Superior Court handles civil collection filings at the B.F. Sisk Courthouse and supports mandatory eFiling for represented parties.",
      "High-volume debt buyers such as Midland Credit Management and Portfolio Recovery Associates file regularly in Fresno — filing Form PLD-C-010 within 30 days prevents automatic default.",
      "Our California attorneys handle Fresno County filings and hearings statewide without requiring you to miss work.",
    ],
    localProcessEs: [
      "El Tribunal Superior de Fresno atiende las presentaciones civiles en el B.F. Sisk Courthouse y utiliza presentación electrónica (eFiling).",
      "Compradores de deudas como Midland Credit Management y Portfolio Recovery Associates demandan con frecuencia en Fresno; presentar el Formulario PLD-C-010 en 30 días bloquea la rebeldía.",
      "Nuestros abogados en California manejan presentaciones y audiencias en el condado de Fresno sin que tenga que faltar al trabajo.",
    ],
    nearestOffice: "Statewide California representation from our Santa Ana HQ & Elk Grove offices",
    nearestOfficeEs: "Representación estatal en California desde nuestras oficinas de Santa Ana y Elk Grove",
    lastVerified: "October 2026",
  },
  {
    slug: "san-francisco-county",
    name: "San Francisco County",
    dataName: "San Francisco County Superior Court",
    formalCourtName: "Superior Court of California, County of San Francisco",
    courtWebsite: "https://www.sf.courts.ca.gov",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Civic Center Courthouse", address: "400 McAllister Street, San Francisco, CA 94102", role: "All San Francisco limited and unlimited civil collection filings.", roleEs: "Todas las presentaciones civiles limitadas e ilimitadas de San Francisco." },
    ],
    cities: [
      { slug: "san-francisco", name: "San Francisco", courthouse: 0, note: "All San Francisco Superior Court civil collection cases are filed at the Civic Center Courthouse on McAllister Street.", noteEs: "Todos los casos civiles de cobro en San Francisco se presentan en el Civic Center Courthouse en McAllister Street." },
    ],
    localProcess: [
      "San Francisco Superior Court centralizes all civil litigation at 400 McAllister Street and requires electronic filing for most represented civil cases.",
      "Note for wage garnishments: San Francisco's higher local minimum wage raises the SB 1477 protected earnings floor under CCP § 706.050.",
      "Our attorneys handle San Francisco consumer and small-business debt lawsuits statewide.",
    ],
    localProcessEs: [
      "El Tribunal Superior de San Francisco centraliza todos los litigios civiles en 400 McAllister Street con presentación electrónica.",
      "Nota sobre embargos de salario: el salario mínimo local más alto de San Francisco eleva el piso de ingresos protegidos bajo SB 1477 (CCP § 706.050).",
      "Nuestros abogados defienden demandas personales y comerciales en San Francisco.",
    ],
    nearestOffice: "Elk Grove (Northern California office); full remote representation in San Francisco",
    nearestOfficeEs: "Oficina en Elk Grove (norte de California); representación completa en San Francisco",
    lastVerified: "October 2026",
  },
  {
    slug: "ventura-county",
    name: "Ventura County",
    dataName: "Ventura County Superior Court",
    formalCourtName: "Superior Court of California, County of Ventura",
    courtWebsite: "https://www.ventura.courts.ca.gov",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Hall of Justice (Ventura)", address: "800 S. Victoria Avenue, Ventura, CA 93009", role: "Central civil courthouse for Ventura County collection lawsuits.", roleEs: "Juzgado civil central para demandas de cobro del condado de Ventura." },
      { name: "East County Courthouse", address: "3855-F Alamo Street, Simi Valley, CA 93063", role: "Regional courthouse for Simi Valley and Thousand Oaks.", roleEs: "Juzgado regional para Simi Valley y Thousand Oaks." },
    ],
    cities: [
      { slug: "oxnard", name: "Oxnard", courthouse: 0, note: "Oxnard civil collection filings are handled at the Ventura Hall of Justice on Victoria Avenue.", noteEs: "Las demandas civiles de Oxnard se tramitan en el Hall of Justice de Ventura en Victoria Avenue." },
      { slug: "thousand-oaks", name: "Thousand Oaks", courthouse: 1, note: "Thousand Oaks residents are nearest East County Courthouse; confirm on your Summons whether civil filing is centralized in Ventura.", noteEs: "Los residentes de Thousand Oaks están cerca del East County Courthouse; confirme en su citatorio si el archivo civil está en Ventura." },
      { slug: "ventura", name: "Ventura", courthouse: 0, note: "Ventura civil lawsuits are filed at the Hall of Justice.", noteEs: "Las demandas civiles de Ventura se presentan en el Hall of Justice." },
    ],
    localProcess: [
      "Ventura County Superior Court centralizes civil collection filings at the Hall of Justice on Victoria Avenue.",
      "Check your case number on Ventura's online case portal right away to confirm filing deadlines and whether default has been requested.",
      "Our Santa Ana headquarters serves Ventura County residents directly across all civil debt and judgment defense matters.",
    ],
    localProcessEs: [
      "El Tribunal Superior de Ventura centraliza las presentaciones civiles en el Hall of Justice en Victoria Avenue.",
      "Consulte su número de caso en el portal en línea de Ventura para confirmar plazos y verificar si se solicitó rebeldía.",
      "Nuestra sede de Santa Ana atiende directamente a residentes del condado de Ventura.",
    ],
    nearestOffice: "Santa Ana (Orange County HQ); full representation throughout Ventura County",
    nearestOfficeEs: "Santa Ana (sede del condado de Orange); representación completa en el condado de Ventura",
    lastVerified: "October 2026",
  },
  {
    slug: "san-mateo-county",
    name: "San Mateo County",
    dataName: "San Mateo County Superior Court",
    formalCourtName: "Superior Court of California, County of San Mateo",
    courtWebsite: "https://www.sanmateo.courts.ca.gov",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Hall of Justice (Redwood City)", address: "400 County Center, Redwood City, CA 94063", role: "Central civil courthouse for San Mateo County.", roleEs: "Juzgado civil central para el condado de San Mateo." },
    ],
    cities: [
      { slug: "daly-city", name: "Daly City", courthouse: 0, note: "Daly City civil debt lawsuits are generally filed at the Hall of Justice in Redwood City.", noteEs: "Las demandas civiles de Daly City generalmente se presentan en el Hall of Justice en Redwood City." },
      { slug: "san-mateo", name: "San Mateo", courthouse: 0, note: "San Mateo civil filings are handled at the Hall of Justice in Redwood City.", noteEs: "Las presentaciones civiles de San Mateo se tramitan en el Hall of Justice en Redwood City." },
      { slug: "redwood-city", name: "Redwood City", courthouse: 0, note: "Redwood City hosts the San Mateo County civil division at 400 County Center.", noteEs: "Redwood City alberga la división civil del condado de San Mateo en 400 County Center." },
    ],
    localProcess: [
      "San Mateo County Superior Court handles civil collection cases at 400 County Center in Redwood City with electronic filing.",
      "San Mateo County sits at the top tier of California's county-indexed homestead exemption under CCP § 704.730.",
      "The Fullman Firm represents San Mateo County residents and business owners statewide.",
    ],
    localProcessEs: [
      "El Tribunal Superior de San Mateo tramita casos civiles de cobro en 400 County Center, Redwood City, con presentación electrónica.",
      "El condado de San Mateo cuenta con el nivel máximo de exención de vivienda familiar (homestead) de California bajo CCP § 704.730.",
      "The Fullman Firm representa a residentes y empresarios del condado de San Mateo.",
    ],
    nearestOffice: "Elk Grove (Northern California office); statewide remote defense",
    nearestOfficeEs: "Oficina en Elk Grove (norte de California); defensa remota estatal",
    lastVerified: "October 2026",
  },
  {
    slug: "kern-county",
    name: "Kern County",
    dataName: "Kern County Superior Court",
    formalCourtName: "Superior Court of California, County of Kern",
    courtWebsite: "https://www.kern.courts.ca.gov",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Metropolitan Division — Civil Courthouse", address: "1415 Truxtun Avenue, Bakersfield, CA 93301", role: "Primary civil courthouse for Bakersfield and Kern County.", roleEs: "Juzgado civil principal para Bakersfield y el condado de Kern." },
    ],
    cities: [
      { slug: "bakersfield", name: "Bakersfield", courthouse: 0, note: "Bakersfield civil collection cases are filed at the Metropolitan Division courthouse on Truxtun Avenue.", noteEs: "Los casos civiles de cobro de Bakersfield se presentan en el juzgado de Truxtun Avenue." },
    ],
    localProcess: [
      "Kern County Superior Court centralizes metropolitan civil filings at 1415 Truxtun Avenue in Bakersfield.",
      "File Form PLD-C-010 within 30 calendar days of personal delivery to protect against default judgment and wage garnishment.",
      "The Fullman Firm handles Kern County civil filings electronically and represents clients remotely statewide.",
    ],
    localProcessEs: [
      "El Tribunal Superior del Condado de Kern centraliza las presentaciones civiles en 1415 Truxtun Avenue, Bakersfield.",
      "Presente el Formulario PLD-C-010 dentro de los 30 días calendario desde la entrega personal para bloquear rebeldía y embargos.",
      "The Fullman Firm gestiona presentaciones electrónicas y defensa legal en el condado de Kern.",
    ],
    nearestOffice: "Statewide California representation from our Santa Ana HQ & Elk Grove offices",
    nearestOfficeEs: "Representación estatal en California desde nuestras oficinas de Santa Ana y Elk Grove",
    lastVerified: "October 2026",
  },
  {
    slug: "san-joaquin-county",
    name: "San Joaquin County",
    dataName: "San Joaquin County Superior Court",
    formalCourtName: "Superior Court of California, County of San Joaquin",
    courtWebsite: "https://www.sjcourts.org",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Stockton Courthouse", address: "180 E. Weber Avenue, Stockton, CA 95202", role: "Central civil courthouse for Stockton, Tracy, and Lodi.", roleEs: "Juzgado civil central para Stockton, Tracy y Lodi." },
    ],
    cities: [
      { slug: "stockton", name: "Stockton", courthouse: 0, note: "Stockton civil collection lawsuits are filed at the Stockton Courthouse on E. Weber Avenue.", noteEs: "Las demandas civiles de Stockton se presentan en el Stockton Courthouse en E. Weber Avenue." },
      { slug: "tracy", name: "Tracy", courthouse: 0, note: "Tracy civil collection filings are generally centralized at the Stockton Courthouse.", noteEs: "Las presentaciones civiles de Tracy generalmente se centralizan en el Stockton Courthouse." },
    ],
    localProcess: [
      "San Joaquin County civil collection cases are handled at the Stockton Courthouse (180 E. Weber Avenue).",
      "Our Northern California office in Elk Grove is less than 40 miles north of the Stockton Courthouse.",
      "Check your case online or contact our team immediately if you received a Summons or wage garnishment order.",
    ],
    localProcessEs: [
      "Los casos civiles de cobro del condado de San Joaquín se tramitan en el Stockton Courthouse (180 E. Weber Avenue).",
      "Nuestra oficina del norte de California en Elk Grove está a menos de 40 millas al norte del tribunal de Stockton.",
      "Revise su expediente en línea o contáctenos de inmediato si recibió un citatorio o una orden de embargo de salario.",
    ],
    nearestOffice: "Elk Grove (Northern California office) — ~35 miles north of Stockton",
    nearestOfficeEs: "Oficina en Elk Grove (norte de California) — a ~35 millas al norte de Stockton",
    lastVerified: "October 2026",
  },
  {
    slug: "sonoma-county",
    name: "Sonoma County",
    dataName: "Sonoma County Superior Court",
    formalCourtName: "Superior Court of California, County of Sonoma",
    courtWebsite: "https://sonoma.courts.ca.gov",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Civil and Family Law Courthouse", address: "3055 Cleveland Avenue, Santa Rosa, CA 95403", role: "Civil division courthouse serving Santa Rosa, Petaluma, and Sonoma County.", roleEs: "Juzgado civil que atiende Santa Rosa, Petaluma y el condado de Sonoma." },
    ],
    cities: [
      { slug: "santa-rosa", name: "Santa Rosa", courthouse: 0, note: "Santa Rosa civil collection cases are filed at the Civil and Family Law Courthouse on Cleveland Avenue.", noteEs: "Los casos civiles de cobro de Santa Rosa se presentan en el juzgado de Cleveland Avenue." },
      { slug: "petaluma", name: "Petaluma", courthouse: 0, note: "Petaluma civil filings are handled at the Civil and Family Law Courthouse in Santa Rosa.", noteEs: "Las presentaciones civiles de Petaluma se tramitan en el juzgado civil de Santa Rosa." },
    ],
    localProcess: [
      "Sonoma County civil debt filings are processed at the Civil and Family Law Courthouse in Santa Rosa.",
      "Filing Form PLD-C-010 before Day 30 blocks automatic default judgment and gives attorneys room to demand chain-of-title proof.",
      "The Fullman Firm defends Sonoma County residents statewide with eFiling and remote appearances.",
    ],
    localProcessEs: [
      "Las presentaciones civiles de deudas en Sonoma se tramitan en el Civil and Family Law Courthouse de Santa Rosa.",
      "Presentar el Formulario PLD-C-010 antes del día 30 bloquea la sentencia por rebeldía y permite exigir prueba de titularidad.",
      "The Fullman Firm defiende a residentes del condado de Sonoma mediante eFiling y comparecencias remotas.",
    ],
    nearestOffice: "Elk Grove (Northern California office); statewide remote defense",
    nearestOfficeEs: "Oficina en Elk Grove (norte de California); defensa remota estatal",
    lastVerified: "October 2026",
  },
  {
    slug: "monterey-county",
    name: "Monterey County",
    dataName: "Monterey County Superior Court",
    formalCourtName: "Superior Court of California, County of Monterey",
    courtWebsite: "https://www.monterey.courts.ca.gov",
    civilFilingCourthouse: 0,
    courthouses: [
      { name: "Monterey Courthouse (Civil Division)", address: "1200 Aguajito Road, Monterey, CA 93940", role: "Civil division handling limited and unlimited civil lawsuits across Monterey County.", roleEs: "División civil que atiende demandas civiles limitadas e ilimitadas en todo el condado de Monterey." },
      { name: "Salinas Courthouse", address: "240 Church Street, Salinas, CA 93901", role: "County seat courthouse serving Salinas and surrounding communities.", roleEs: "Juzgado principal de Salinas y comunidades vecinas." },
    ],
    cities: [
      { slug: "salinas", name: "Salinas", courthouse: 0, note: "Salinas residents should verify on their Summons whether civil filings are routed to the Monterey Courthouse on Aguajito Road.", noteEs: "Los residentes de Salinas deben confirmar en su citatorio si la presentación civil corresponde al Monterey Courthouse en Aguajito Road." },
      { slug: "monterey", name: "Monterey", courthouse: 0, note: "Monterey civil collection lawsuits are handled at 1200 Aguajito Road.", noteEs: "Las demandas civiles de cobro en Monterey se tramitan en 1200 Aguajito Road." },
    ],
    localProcess: [
      "Monterey County Superior Court routes civil division filings to 1200 Aguajito Road in Monterey and supports electronic filing.",
      "Confirm your 30-day (personal) or 40-day (substituted) response deadline right away to prevent default.",
      "The Fullman Firm represents Monterey County consumers and small business owners across all debt lawsuit and judgment matters.",
    ],
    localProcessEs: [
      "El Tribunal Superior de Monterey tramita la división civil en 1200 Aguajito Road, Monterey, con presentación electrónica.",
      "Confirme su plazo de 30 días (entrega personal) o 40 días (entrega sustituta) de inmediato para evitar rebeldía.",
      "The Fullman Firm representa a consumidores y negocios del condado de Monterey.",
    ],
    nearestOffice: "Statewide California representation from our Santa Ana HQ & Elk Grove offices",
    nearestOfficeEs: "Representación estatal en California desde nuestras oficinas de Santa Ana y Elk Grove",
    lastVerified: "October 2026",
  },
];

export function getCounty(slug: string): County | undefined {
  return COUNTIES.find((c) => c.slug === slug);
}

export function civilCourthouse(county: County): Courthouse {
  return county.courthouses[county.civilFilingCourthouse];
}
