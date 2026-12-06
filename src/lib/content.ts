// Bilingual copy blocks and FAQ generators shared by county, city and city x collector pages.
import type { CollectorProfile } from '../data/collectors';
import type { County, CountyCity } from '../data/counties';
import { civilCourthouse } from '../data/counties';
import { SITE } from '../data/site';
import { collectorsForCounty, shortName, type Lang } from './local';

export interface Step {
  title: string;
  body: string;
}

export const FILING_STEPS: Record<Lang, Step[]> = {
  en: [
    { title: 'Read the summons', body: 'Find the court name, the case number and the date and method you were served. The case number tells you which courthouse has your case.' },
    { title: 'Calculate your deadline', body: 'You have 30 calendar days after personal service (Code Civ. Proc. § 412.20), or 40 days after substituted service (§ 415.20). If the last day is a weekend or court holiday, it moves to the next court day (§ 12a).' },
    { title: 'Prepare your Answer', body: 'Complete Judicial Council Form PLD-C-010. If the complaint is not verified you can deny it in general terms and state your affirmative defenses, such as the statute of limitations and lack of standing (Code Civ. Proc. § 431.30).' },
    { title: 'Request a fee waiver if you qualify', body: 'File Form FW-001 together with your Answer. The court issues its decision on Form FW-003.' },
    { title: 'File with the civil clerk', body: 'File the original Answer with the clerk at the courthouse that has your case, either at the clerk window or through an approved e-filing provider.' },
    { title: 'Serve the plaintiff', body: 'Have an adult who is not a party mail a copy to the plaintiff\u2019s attorney and complete a Proof of Service (Form POS-030). You cannot mail it yourself.' },
    { title: 'Watch the docket', body: 'Check the court\u2019s online case search for hearing dates, a case management conference, or any request for default (Form CIV-100).' },
  ],
  es: [
    { title: 'Lea el citatorio', body: 'Busque el nombre del tribunal, el n\u00famero de caso y la fecha y m\u00e9todo en que fue notificado. El n\u00famero de caso indica qu\u00e9 juzgado tiene su caso.' },
    { title: 'Calcule su plazo', body: 'Tiene 30 d\u00edas calendario despu\u00e9s de la notificaci\u00f3n personal (C\u00f3digo de Proc. Civil \u00a7 412.20), o 40 d\u00edas despu\u00e9s de la notificaci\u00f3n sustituta (\u00a7 415.20). Si el \u00faltimo d\u00eda es fin de semana o d\u00eda feriado judicial, pasa al siguiente d\u00eda h\u00e1bil del tribunal (\u00a7 12a).' },
    { title: 'Prepare su Respuesta', body: 'Complete el Formulario del Consejo Judicial PLD-C-010. Si la demanda no est\u00e1 verificada puede negarla en t\u00e9rminos generales e indicar sus defensas afirmativas, como la prescripci\u00f3n y la falta de legitimaci\u00f3n (C\u00f3digo de Proc. Civil \u00a7 431.30).' },
    { title: 'Solicite una exenci\u00f3n de cuotas si califica', body: 'Presente el Formulario FW-001 junto con su Respuesta. El tribunal emite su decisi\u00f3n en el Formulario FW-003.' },
    { title: 'Presente ante la secretar\u00eda civil', body: 'Presente la Respuesta original ante el secretario del juzgado que tiene su caso, en la ventanilla o mediante un proveedor aprobado de presentaci\u00f3n electr\u00f3nica.' },
    { title: 'Notifique al demandante', body: 'Pida a un adulto que no sea parte del caso que env\u00ede por correo una copia al abogado del demandante y complete una Prueba de Notificaci\u00f3n (Formulario POS-030). Usted no puede enviarla por correo.' },
    { title: 'Revise el expediente', body: 'Consulte la b\u00fasqueda de casos en l\u00ednea del tribunal para ver fechas de audiencia, una conferencia de manejo del caso o cualquier solicitud de rebeld\u00eda (Formulario CIV-100).' },
  ],
};

export const FEE_WAIVER: Record<Lang, { heading: string; intro: string; tests: string[]; closing: string }> = {
  en: {
    heading: 'Court fee waivers',
    intro: 'California courts must waive filing fees if you meet any one of these tests (Gov. Code § 68632):',
    tests: [
      'You receive means-tested public benefits such as SSI/SSP, CalWORKs, CalFresh (food stamps), county relief or general assistance, IHSS, CAPI or Medi-Cal.',
      'Your gross monthly household income is below 200% of the federal poverty guidelines for your household size.',
      'You cannot pay the fees without giving up money you need for basic necessities for yourself and your family.',
    ],
    closing: 'File Form FW-001 (Request to Waive Court Fees) with your Answer. The court notifies you of its decision on Form FW-003.',
  },
  es: {
    heading: 'Exenci\u00f3n de cuotas del tribunal',
    intro: 'Los tribunales de California deben exentar las cuotas de presentaci\u00f3n si usted cumple cualquiera de estas pruebas (C\u00f3digo de Gobierno \u00a7 68632):',
    tests: [
      'Recibe beneficios p\u00fablicos basados en necesidad econ\u00f3mica, como SSI/SSP, CalWORKs, CalFresh (cupones de alimentos), asistencia del condado, IHSS, CAPI o Medi-Cal.',
      'Su ingreso mensual bruto del hogar es inferior al 200% de las pautas federales de pobreza para el tama\u00f1o de su hogar.',
      'No puede pagar las cuotas sin renunciar a dinero que necesita para las necesidades b\u00e1sicas suyas y de su familia.',
    ],
    closing: 'Presente el Formulario FW-001 (Solicitud de Exenci\u00f3n de Cuotas) con su Respuesta. El tribunal le notifica su decisi\u00f3n en el Formulario FW-003.',
  },
};

export const VERIFY_NOTE: Record<Lang, (updated: string, site: string) => string> = {
  en: (updated, site) => `Court addresses, calendars and local procedures change. Last reviewed ${updated}. Always confirm the filing location printed on your summons and check ${site} before you file. This page is general information, not legal advice.`,
  es: (updated, site) => `Las direcciones, calendarios y procedimientos locales de los tribunales cambian. \u00daltima revisi\u00f3n: ${updated}. Confirme siempre el lugar de presentaci\u00f3n impreso en su citatorio y consulte ${site} antes de presentar. Esta p\u00e1gina es informaci\u00f3n general, no asesor\u00eda legal.`,
};

export interface QA {
  question: string;
  answer: string;
}

export function countyFaqs(county: County, lang: Lang): QA[] {
  const ch = civilCourthouse(county);
  const names = collectorsForCounty(county, 4).map((r) => shortName(r.collector)).join(', ');
  if (lang === 'es') {
    return [
      { question: `\u00bfCu\u00e1nto tiempo tengo para responder una demanda de deudas en el Tribunal Superior del condado de ${county.name.replace(' County', '')}?`, answer: 'Tiene 30 d\u00edas calendario desde la notificaci\u00f3n personal (C\u00f3digo de Proc. Civil \u00a7 412.20) o 40 d\u00edas desde la notificaci\u00f3n sustituta (\u00a7 415.20). Despu\u00e9s de ese plazo, el demandante puede pedir la rebeld\u00eda.' },
      { question: `\u00bfD\u00f3nde presento mi Respuesta en el condado de ${county.name.replace(' County', '')}?`, answer: `Los casos civiles de cobranza generalmente se presentan en ${ch.name}, ${ch.address}. Confirme siempre el juzgado indicado en su citatorio.` },
      { question: `\u00bfPuedo obtener una exenci\u00f3n de la cuota de presentaci\u00f3n en el condado de ${county.name.replace(' County', '')}?`, answer: 'S\u00ed, si cumple las pruebas de elegibilidad (C\u00f3digo de Gobierno \u00a7 68632). Presente el Formulario FW-001 junto con su Respuesta.' },
      { question: `\u00bfQu\u00e9 cobradores aparecen con frecuencia en los casos de The Fullman Firm en ${county.name.replace(' County', '')}?`, answer: names ? `Nuestros registros muestran actividad de ${names}. Verifique siempre qui\u00e9n figura como demandante en su citatorio.` : 'Verifique siempre qui\u00e9n figura como demandante en su citatorio.' },
    ];
  }
  return [
    { question: `How long do I have to respond to a debt lawsuit in ${county.name} Superior Court?`, answer: 'You have 30 calendar days after personal service (Code Civ. Proc. § 412.20) or 40 days after substituted service (§ 415.20). After that, the plaintiff can request a default.' },
    { question: `Where do I file my Answer in ${county.name}?`, answer: `Civil collection cases are generally filed at ${ch.name}, ${ch.address}. Always confirm the courthouse printed on your summons.` },
    { question: `Can I get the filing fee waived in ${county.name}?`, answer: 'Yes, if you meet one of the eligibility tests (Gov. Code § 68632). File Form FW-001 with your Answer.' },
    { question: `Which collectors appear most often in The Fullman Firm's ${county.name} matters?`, answer: names ? `Our records show activity from ${names}. Always check who is named as plaintiff on your summons.` : 'Always check who is named as plaintiff on your summons.' },
  ];
}

export function cityFaqs(county: County, city: CountyCity, lang: Lang): QA[] {
  const ch = county.courthouses[city.courthouse];
  const filing = civilCourthouse(county);
  if (lang === 'es') {
    return [
      { question: `Vivo en ${city.name}. \u00bfD\u00f3nde presento mi Respuesta?`, answer: `${city.noteEs} El juzgado m\u00e1s cercano es ${ch.name}, ${ch.address}. Los casos civiles generalmente se presentan en ${filing.name}, ${filing.address}; confirme su citatorio.` },
      { question: `\u00bfCu\u00e1nto tiempo tengo para responder si me demandaron en ${city.name}?`, answer: '30 d\u00edas calendario desde la notificaci\u00f3n personal o 40 d\u00edas desde la notificaci\u00f3n sustituta (C\u00f3digo de Proc. Civil \u00a7\u00a7 412.20, 415.20).' },
      { question: `\u00bfPuedo exentar la cuota del tribunal si vivo en ${city.name}?`, answer: 'S\u00ed, si califica bajo el C\u00f3digo de Gobierno \u00a7 68632. Presente el Formulario FW-001 con su Respuesta.' },
    ];
  }
  return [
    { question: `I live in ${city.name}. Where do I file my Answer?`, answer: `${city.note} The nearest courthouse is ${ch.name}, ${ch.address}. Civil cases are generally filed at ${filing.name}, ${filing.address}; confirm with your summons.` },
    { question: `How long do I have to respond if I was sued in ${city.name}?`, answer: '30 calendar days after personal service or 40 days after substituted service (Code Civ. Proc. §§ 412.20, 415.20).' },
    { question: `Can I waive the court fee if I live in ${city.name}?`, answer: 'Yes, if you qualify under Gov. Code § 68632. File Form FW-001 with your Answer.' },
  ];
}

export function cityCollectorFaqs(county: County, city: CountyCity, collector: CollectorProfile): QA[] {
  const name = shortName(collector);
  const filing = civilCourthouse(county);
  return [
    { question: `I was sued by ${name} in ${city.name}. What is my deadline?`, answer: `30 calendar days after personal service or 40 days after substituted service (Code Civ. Proc. §§ 412.20, 415.20). File at ${filing.name}, ${filing.address}, unless your summons says otherwise.` },
    { question: `What defenses are commonly raised against ${name}?`, answer: collector.defenses.slice(0, 2).join(' ') },
    { question: `Does ${name} have to prove it owns my account?`, answer: collector.type === 'Debt Buyer' ? 'A debt buyer suing in California must plead specific facts about the debt and its chain of ownership (Civ. Code § 1788.58) and be able to prove them.' : 'An original creditor suing on its own account must still prove the balance, the agreement and the amounts charged.' },
  ];
}

export const FIRM_CONTACT = { phone: SITE.phoneDisplay, tel: SITE.phoneTel, url: SITE.retainerUrl };
