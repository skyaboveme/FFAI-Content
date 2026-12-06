// "Sued while ..." income and circumstance pages. Each entry is rendered in English at
// /sued/situations/[slug] and in Spanish at /es/situaciones/[slug].
//
// LEGAL-REVIEW NOTE: every statutory citation below must be re-checked by a licensed
// attorney before publication and whenever the underlying law changes. Dollar thresholds
// are intentionally omitted where California indexes them.

export interface Bilingual {
  en: string;
  es: string;
}

export interface SituationFAQ {
  q: Bilingual;
  a: Bilingual;
}

export interface Situation {
  slug: string;
  /** Short label used in cards and breadcrumbs. */
  label: Bilingual;
  h1: Bilingual;
  metaDescription: Bilingual;
  directAnswer: Bilingual;
  citation: string;
  /** What the law protects, with authority. */
  protected: { heading: Bilingual; body: Bilingual[]; authority: string[] };
  /** What is NOT protected / the traps. */
  limits: { heading: Bilingual; items: Bilingual[] };
  /** Situation-specific practical section. */
  special: { heading: Bilingual; body: Bilingual[] };
  faqs: SituationFAQ[];
  facts: { label: Bilingual; value: Bilingual }[];
}

const B = (en: string, es: string): Bilingual => ({ en, es });

export const SITUATIONS: Situation[] = [
  {
    slug: "while-on-ssdi",
    label: B("Sued While on SSDI", "Demandado mientras recibe SSDI"),
    h1: B(
      "Sued by a Debt Collector While on SSDI in California: What Is Protected",
      "Demandado por un cobrador de deudas mientras recibe SSDI en California: qué está protegido"
    ),
    metaDescription: B(
      "Sued while receiving Social Security Disability (SSDI) in California? Federal law shields SSDI from garnishment and levy, but you must still answer the lawsuit within 30 days.",
      "¿Lo demandaron mientras recibe Seguro de Incapacidad del Seguro Social (SSDI) en California? La ley federal protege el SSDI del embargo, pero igual debe responder la demanda en 30 días."
    ),
    directAnswer: B(
      "A debt collector can sue you while you receive Social Security Disability Insurance (SSDI), but federal law bars creditors from garnishing, levying or attaching SSDI payments (42 U.S.C. § 407(a)). You must still file a response within 30 days. Ignoring the case can lead to a default judgment, a frozen bank account until you prove the money is exempt, and a lien on non-exempt assets.",
      "Un cobrador puede demandarlo mientras recibe Seguro de Incapacidad del Seguro Social (SSDI), pero la ley federal prohíbe a los acreedores embargar, retener o gravar los pagos del SSDI (42 U.S.C. § 407(a)). Aun así debe presentar una respuesta en 30 días. Ignorar el caso puede resultar en una sentencia en rebeldía, una cuenta bancaria congelada hasta que pruebe que el dinero está exento, y un gravamen sobre bienes no exentos."
    ),
    citation: "42 U.S.C. § 407(a); 31 C.F.R. Part 212",
    protected: {
      heading: B("What federal law protects", "Lo que protege la ley federal"),
      body: [
        B(
          "Section 407(a) of the Social Security Act provides that Social Security benefits, including SSDI, are not subject to execution, levy, attachment, garnishment or other legal process. A private debt collector or debt buyer cannot take SSDI to satisfy a consumer-debt judgment.",
          "La sección 407(a) de la Ley del Seguro Social establece que los beneficios del Seguro Social, incluido el SSDI, no están sujetos a ejecución, gravamen, embargo ni otro proceso legal. Un cobrador privado o comprador de deudas no puede tomar el SSDI para satisfacer una sentencia por deuda de consumo."
        ),
        B(
          "When SSDI is deposited directly into a bank account, federal regulations require the bank to review the account for federal benefit deposits and automatically protect an amount equal to the lesser of the account balance or the benefits deposited in the previous two months, before it freezes anything for a creditor.",
          "Cuando el SSDI se deposita directamente en una cuenta bancaria, los reglamentos federales exigen que el banco revise la cuenta en busca de depósitos de beneficios federales y proteja automáticamente una cantidad igual al menor entre el saldo de la cuenta o los beneficios depositados en los dos meses anteriores, antes de congelar algo para un acreedor."
        ),
      ],
      authority: [
        "42 U.S.C. § 407(a) (Social Security anti-attachment)",
        "31 C.F.R. Part 212 (Garnishment of accounts containing federal benefit payments)",
        "Cal. Code Civ. Proc. § 704.080 (deposit account exemption for directly deposited benefits)",
      ],
    },
    limits: {
      heading: B("What SSDI protection does not do", "Lo que la protección del SSDI no hace"),
      items: [
        B("It does not stop the lawsuit. The collector can still win a judgment if you do not respond.", "No detiene la demanda. El cobrador aún puede ganar una sentencia si usted no responde."),
        B("It does not protect other income or assets, such as wages, savings that did not come from benefits, or non-exempt property.", "No protege otros ingresos ni bienes, como salarios, ahorros que no provienen de beneficios, o propiedad no exenta."),
        B("A judgment can be recorded as a lien against real estate and stays enforceable for 10 years (renewable).", "Una sentencia puede registrarse como gravamen sobre bienes raíces y sigue siendo ejecutable por 10 años (renovable)."),
        B("Federal exceptions exist for certain government debts and for child or spousal support.", "Existen excepciones federales para ciertas deudas con el gobierno y para manutención de hijos o cónyuge."),
      ],
    },
    special: {
      heading: B("Keep your benefits separate", "Mantenga sus beneficios separados"),
      body: [
        B(
          "If you can, keep SSDI in an account that holds only benefits. Mixing wages, transfers or other deposits into the same account makes it harder to prove which money is exempt if the account is frozen. If a levy happens anyway, you generally have 15 days from the notice to file a Claim of Exemption (Form EJ-160) with the levying officer.",
          "Si puede, mantenga el SSDI en una cuenta que solo contenga beneficios. Mezclar salarios, transferencias u otros depósitos en la misma cuenta dificulta probar qué dinero está exento si la cuenta se congela. Si ocurre un gravamen de todos modos, generalmente tiene 15 días desde el aviso para presentar un Reclamo de Exención (Formulario EJ-160) ante el oficial que ejecuta."
        ),
      ],
    },
    faqs: [
      {
        q: B("Can a debt collector garnish my SSDI in California?", "¿Puede un cobrador embargar mi SSDI en California?"),
        a: B("No. Federal law protects SSDI from garnishment, levy and attachment by private creditors (42 U.S.C. § 407(a)), with narrow exceptions for certain government debts and support obligations.", "No. La ley federal protege el SSDI contra embargo, gravamen y retención por acreedores privados (42 U.S.C. § 407(a)), con excepciones limitadas para ciertas deudas con el gobierno y obligaciones de manutención."),
      },
      {
        q: B("If my only income is SSDI, do I still have to respond to the lawsuit?", "Si mi único ingreso es el SSDI, ¿aún debo responder la demanda?"),
        a: B("Yes. Being judgment-proof does not prevent a default judgment from being entered. A judgment can still create a lien on non-exempt property, trigger an account freeze that you must then fight, and remain enforceable for 10 years.", "Sí. Estar protegido contra embargos no impide que se dicte una sentencia en rebeldía. Una sentencia aún puede crear un gravamen sobre propiedad no exenta, provocar un congelamiento de cuenta que usted debe combatir, y seguir siendo ejecutable por 10 años."),
      },
      {
        q: B("Can I get the court filing fee waived on SSDI?", "¿Puedo obtener una exención de la cuota del tribunal con SSDI?"),
        a: B("Likely yes. Receiving certain public benefits or having income below the statutory threshold qualifies you for a fee waiver (Gov. Code § 68632). File Form FW-001 with your response.", "Probablemente sí. Recibir ciertos beneficios públicos o tener ingresos por debajo del umbral legal lo califica para una exención de cuotas (Código de Gobierno § 68632). Presente el Formulario FW-001 con su respuesta."),
      },
    ],
    facts: [
      { label: B("Federal Shield", "Protección federal"), value: B("42 U.S.C. § 407(a)", "42 U.S.C. § 407(a)") },
      { label: B("Response Deadline", "Plazo para responder"), value: B("30 calendar days", "30 días calendario") },
      { label: B("Bank Levy Claim Window", "Plazo del reclamo de exención"), value: B("15 days (Form EJ-160)", "15 días (Formulario EJ-160)") },
      { label: B("Fee Waiver", "Exención de cuotas"), value: B("Form FW-001", "Formulario FW-001") },
    ],
  },
  {
    slug: "while-on-ssi",
    label: B("Sued While on SSI", "Demandado mientras recibe SSI"),
    h1: B("Sued by a Debt Collector While on SSI in California", "Demandado por un cobrador mientras recibe SSI en California"),
    metaDescription: B(
      "Supplemental Security Income (SSI) is protected from creditors. Learn what a California debt lawsuit can and cannot reach if you receive SSI, and why you must still respond.",
      "El Seguro de Ingreso Suplementario (SSI) está protegido contra acreedores. Conozca lo que una demanda por deudas en California puede y no puede alcanzar si recibe SSI."
    ),
    directAnswer: B(
      "Supplemental Security Income (SSI) is protected from creditors under federal law: the SSI statute incorporates the Social Security anti-attachment rule (42 U.S.C. § 1383(d)(1) and § 407). A collector can sue you but cannot garnish or levy SSI benefits. You must still respond within 30 days, and a frozen account or lump-sum settlement can affect your SSI eligibility, so get legal advice first.",
      "El Seguro de Ingreso Suplementario (SSI) está protegido contra acreedores bajo la ley federal: la ley del SSI incorpora la regla de no embargo del Seguro Social (42 U.S.C. § 1383(d)(1) y § 407). Un cobrador puede demandarlo pero no puede embargar ni retener beneficios del SSI. Aun así debe responder en 30 días, y una cuenta congelada o un acuerdo de pago único puede afectar su elegibilidad para el SSI, así que consulte a un abogado primero."
    ),
    citation: "42 U.S.C. § 1383(d)(1); 42 U.S.C. § 407(a)",
    protected: {
      heading: B("What the SSI statute protects", "Lo que protege la ley del SSI"),
      body: [
        B(
          "The Social Security Act makes the anti-attachment rule of § 407 applicable to SSI. Private creditors, including debt buyers and collection law firms, cannot garnish, levy or attach SSI payments to collect a consumer debt.",
          "La Ley del Seguro Social hace aplicable a SSI la regla de no embargo del § 407. Los acreedores privados, incluidos compradores de deudas y bufetes de cobranza, no pueden embargar ni retener pagos del SSI para cobrar una deuda de consumo."
        ),
        B(
          "SSI paid by direct deposit is also covered by the federal bank-account protection rules, which require banks to protect recent federal benefit deposits from a creditor's levy.",
          "El SSI pagado por depósito directo también está cubierto por las reglas federales de protección de cuentas bancarias, que exigen a los bancos proteger los depósitos recientes de beneficios federales ante un gravamen de un acreedor."
        ),
      ],
      authority: [
        "42 U.S.C. § 1383(d)(1) (SSI incorporation of § 407)",
        "42 U.S.C. § 407(a)",
        "31 C.F.R. Part 212",
      ],
    },
    limits: {
      heading: B("Traps to avoid on SSI", "Trampas que debe evitar con SSI"),
      items: [
        B("SSI has strict resource limits. Letting benefits accumulate in an account or receiving a lump sum can affect eligibility, so talk to counsel before paying a settlement.", "El SSI tiene límites estrictos de recursos. Dejar que los beneficios se acumulen en una cuenta o recibir una suma única puede afectar la elegibilidad, así que hable con un abogado antes de pagar un acuerdo."),
        B("Ignoring the lawsuit still allows a default judgment, a lien on non-exempt property, and an account freeze you must litigate.", "Ignorar la demanda aún permite una sentencia en rebeldía, un gravamen sobre propiedad no exenta y un congelamiento de cuenta que usted debe litigar."),
        B("Never agree to pay a collector from SSI funds on the phone; verbal commitments can create new obligations.", "Nunca acepte pagar a un cobrador con fondos del SSI por teléfono; los compromisos verbales pueden crear nuevas obligaciones."),
      ],
    },
    special: {
      heading: B("Using your SSI protection correctly", "Cómo usar correctamente su protección del SSI"),
      body: [
        B(
          "File a timely Answer so the case does not end in default. If the plaintiff cannot prove the debt, the case may be dismissed. If a settlement makes sense, our attorneys structure it so that payments come from non-benefit sources whenever possible.",
          "Presente una Respuesta a tiempo para que el caso no termine en rebeldía. Si el demandante no puede probar la deuda, el caso puede desestimarse. Si conviene un acuerdo, nuestros abogados lo estructuran para que los pagos provengan de fuentes distintas a beneficios siempre que sea posible."
        ),
      ],
    },
    faqs: [
      {
        q: B("Can my SSI be taken to pay a credit card debt in California?", "¿Pueden quitarme el SSI para pagar una tarjeta de crédito en California?"),
        a: B("No. Federal law protects SSI from garnishment and levy by private creditors, though you must still respond to the lawsuit.", "No. La ley federal protege el SSI contra embargo y gravamen por acreedores privados, aunque igual debe responder la demanda."),
      },
      {
        q: B("Can a settlement hurt my SSI eligibility?", "¿Puede un acuerdo perjudicar mi elegibilidad para el SSI?"),
        a: B("It can if the payment or lump sum affects countable resources. Talk to an attorney before paying anything from benefits or savings.", "Puede hacerlo si el pago o la suma única afecta los recursos contables. Hable con un abogado antes de pagar algo con beneficios o ahorros."),
      },
    ],
    facts: [
      { label: B("Federal Shield", "Protección federal"), value: B("42 U.S.C. § 1383(d)(1)", "42 U.S.C. § 1383(d)(1)") },
      { label: B("Response Deadline", "Plazo para responder"), value: B("30 calendar days", "30 días calendario") },
      { label: B("Fee Waiver", "Exención de cuotas"), value: B("Form FW-001 (SSI qualifies)", "Formulario FW-001 (el SSI califica)") },
    ],
  },
  {
    slug: "as-a-veteran",
    label: B("Sued as a Veteran", "Demandado como veterano"),
    h1: B("Sued by a Debt Collector as a Veteran in California", "Demandado por un cobrador como veterano en California"),
    metaDescription: B(
      "VA disability and pension benefits are shielded from creditors. See what a California debt lawsuit can reach if you are a veteran, and the steps to protect your benefits.",
      "Los beneficios de discapacidad y pensión del VA están protegidos contra acreedores. Vea qué puede alcanzar una demanda por deudas en California si usted es veterano."
    ),
    directAnswer: B(
      "Federal law exempts Department of Veterans Affairs benefits, including disability compensation and pension, from the claims of creditors, attachment, levy and seizure (38 U.S.C. § 5301(a)). A debt collector can still sue you, and you must respond within 30 days. Military retired pay and wages are treated differently from VA benefits, so know which income you have before relying on the exemption.",
      "La ley federal exime los beneficios del Departamento de Asuntos de Veteranos (VA), incluyendo compensación por discapacidad y pensión, de los reclamos de acreedores, embargo, gravamen y confiscación (38 U.S.C. § 5301(a)). Un cobrador aún puede demandarlo y usted debe responder en 30 días. La pensión de retiro militar y los salarios se tratan distinto que los beneficios del VA, así que conozca qué ingreso tiene antes de depender de la exención."
    ),
    citation: "38 U.S.C. § 5301(a)",
    protected: {
      heading: B("What veterans' law protects", "Lo que protege la ley de veteranos"),
      body: [
        B(
          "Under 38 U.S.C. § 5301(a), payments of VA benefits due or to become due are not assignable and are exempt from taxation and from the claims of creditors, and are not subject to attachment, levy or seizure by any legal process, either before or after receipt by the beneficiary.",
          "Bajo 38 U.S.C. § 5301(a), los pagos de beneficios del VA pendientes o futuros no son cedibles, están exentos de impuestos y de los reclamos de acreedores, y no están sujetos a embargo, gravamen ni confiscación por proceso legal alguno, ya sea antes o después de ser recibidos por el beneficiario."
        ),
        B(
          "VA benefits paid by direct deposit are also federal benefit payments covered by the bank-account protection rules at 31 C.F.R. Part 212.",
          "Los beneficios del VA pagados por depósito directo también son pagos de beneficios federales cubiertos por las reglas de protección de cuentas bancarias del 31 C.F.R. Parte 212."
        ),
      ],
      authority: [
        "38 U.S.C. § 5301(a)(1) (VA benefits exempt from creditors)",
        "31 C.F.R. Part 212",
        "Cal. Code Civ. Proc. § 704.080",
      ],
    },
    limits: {
      heading: B("Where veterans get caught", "Dónde se equivocan los veteranos"),
      items: [
        B("VA disability compensation is protected; wages from a civilian job are not. Keep the two in separate accounts.", "La compensación por discapacidad del VA está protegida; los salarios de un trabajo civil no. Mantenga ambos en cuentas separadas."),
        B("Military retired pay is not the same as VA disability compensation and is analyzed under different rules; have counsel review it.", "La pensión de retiro militar no es lo mismo que la compensación por discapacidad del VA y se analiza bajo reglas distintas; pida a un abogado que la revise."),
        B("You still must answer the lawsuit. A default judgment can attach to non-exempt assets and liens.", "Aun así debe responder la demanda. Una sentencia en rebeldía puede recaer sobre bienes no exentos y gravámenes."),
        B("Debts owed to the federal government, including some VA debts, follow different collection rules.", "Las deudas con el gobierno federal, incluidas algunas deudas con el VA, siguen reglas de cobro distintas."),
      ],
    },
    special: {
      heading: B("Also check for the Servicemembers Civil Relief Act", "Revise también la Ley de Alivio Civil para Miembros del Servicio"),
      body: [
        B(
          "If you are a veteran who is no longer on active duty, the SCRA's default-judgment protections generally do not apply to you. If you are in the Reserve or Guard and have been called to active service, read our active-duty page.",
          "Si es un veterano que ya no está en servicio activo, las protecciones de la SCRA contra sentencias en rebeldía generalmente no se aplican a usted. Si está en la Reserva o la Guardia y fue llamado a servicio activo, lea nuestra página de servicio activo."
        ),
      ],
    },
    faqs: [
      {
        q: B("Can creditors take my VA disability benefits in California?", "¿Pueden los acreedores quitarme mis beneficios por discapacidad del VA en California?"),
        a: B("Generally no. 38 U.S.C. § 5301(a) exempts VA benefits from creditors' claims, attachment and levy. You still must respond to a lawsuit to avoid a default judgment against non-exempt assets.", "Generalmente no. 38 U.S.C. § 5301(a) exime los beneficios del VA de los reclamos, embargos y gravámenes de acreedores. Aun así debe responder la demanda para evitar una sentencia en rebeldía contra bienes no exentos."),
      },
      {
        q: B("Does the VA protection apply to my military retirement pay?", "¿La protección del VA aplica a mi pensión de retiro militar?"),
        a: B("Not automatically. Retired pay is governed by different rules than VA disability compensation. An attorney should review your income sources.", "No automáticamente. La pensión de retiro se rige por reglas distintas que la compensación por discapacidad del VA. Un abogado debe revisar sus fuentes de ingreso."),
      },
    ],
    facts: [
      { label: B("Federal Shield", "Protección federal"), value: B("38 U.S.C. § 5301(a)", "38 U.S.C. § 5301(a)") },
      { label: B("Response Deadline", "Plazo para responder"), value: B("30 calendar days", "30 días calendario") },
      { label: B("Bank Rule", "Regla bancaria"), value: B("31 C.F.R. Part 212", "31 C.F.R. Parte 212") },
    ],
  },
  {
    slug: "while-on-active-military-duty",
    label: B("Sued While on Active Military Duty", "Demandado en servicio militar activo"),
    h1: B(
      "Sued by a Debt Collector While on Active Military Duty in California",
      "Demandado por un cobrador mientras presta servicio militar activo en California"
    ),
    metaDescription: B(
      "Servicemembers have special protections against default judgments and rate caps under the SCRA. Learn how to invoke them if a debt collector sues you in California.",
      "Los miembros del servicio tienen protecciones especiales contra sentencias en rebeldía y límites de intereses bajo la SCRA. Aprenda a invocarlas si un cobrador lo demanda en California."
    ),
    directAnswer: B(
      "The Servicemembers Civil Relief Act (SCRA) restricts default judgments against servicemembers on active duty: the plaintiff must file an affidavit about your military status (50 U.S.C. § 3931), and you may request a stay of at least 90 days if military duty materially affects your ability to appear (50 U.S.C. § 3932). Pre-service debts can also qualify for a 6% interest-rate cap on request (50 U.S.C. § 3937). The SCRA delays and limits the case; it does not erase the debt.",
      "La Ley de Alivio Civil para Miembros del Servicio (SCRA) restringe las sentencias en rebeldía contra miembros en servicio activo: el demandante debe presentar una declaración sobre su estatus militar (50 U.S.C. § 3931), y usted puede solicitar una suspensión de al menos 90 días si el servicio militar afecta materialmente su capacidad de comparecer (50 U.S.C. § 3932). Las deudas anteriores al servicio también pueden calificar para un límite de interés del 6% a solicitud (50 U.S.C. § 3937). La SCRA retrasa y limita el caso; no borra la deuda."
    ),
    citation: "50 U.S.C. §§ 3931, 3932, 3937",
    protected: {
      heading: B("What the SCRA gives you", "Lo que le da la SCRA"),
      body: [
        B(
          "Before a court enters a default judgment, the plaintiff must file an affidavit stating whether the defendant is in military service. If you are, the court may appoint counsel to represent you and can require additional protection before judgment (50 U.S.C. § 3931).",
          "Antes de que un tribunal dicte una sentencia en rebeldía, el demandante debe presentar una declaración que indique si el demandado está en servicio militar. Si lo está, el tribunal puede nombrar un abogado para representarlo y puede exigir protección adicional antes de dictar sentencia (50 U.S.C. § 3931)."
        ),
        B(
          "At any stage of a civil case, you may apply for a stay of proceedings of at least 90 days by submitting a letter explaining how military duty affects your ability to appear and a letter from your commanding officer confirming that leave is not authorized (50 U.S.C. § 3932).",
          "En cualquier etapa de un caso civil, puede solicitar la suspensión del procedimiento por al menos 90 días presentando una carta que explique cómo el servicio militar afecta su capacidad de comparecer y una carta de su comandante que confirme que no se autoriza permiso (50 U.S.C. § 3932)."
        ),
        B(
          "For obligations you incurred before entering active duty, you may ask the creditor to cap interest at 6% per year for the period of service (50 U.S.C. § 3937).",
          "Para obligaciones contraídas antes de entrar al servicio activo, puede pedir al acreedor que limite los intereses al 6% anual durante el período de servicio (50 U.S.C. § 3937)."
        ),
      ],
      authority: ["50 U.S.C. § 3931", "50 U.S.C. § 3932", "50 U.S.C. § 3937"],
    },
    limits: {
      heading: B("What the SCRA does not do", "Lo que la SCRA no hace"),
      items: [
        B("It does not cancel the debt or permanently stop the lawsuit.", "No cancela la deuda ni detiene permanentemente la demanda."),
        B("Protections must generally be invoked; do not assume the court or plaintiff will do it for you.", "Las protecciones generalmente deben invocarse; no suponga que el tribunal o el demandante lo harán por usted."),
        B("Debts incurred after you entered active duty are not eligible for the 6% rate cap.", "Las deudas contraídas después de entrar al servicio activo no son elegibles para el límite del 6%."),
        B("Missing the 30-day response deadline without invoking the SCRA risks a judgment you will later have to undo.", "No cumplir el plazo de 30 días sin invocar la SCRA arriesga una sentencia que luego tendrá que deshacer."),
      ],
    },
    special: {
      heading: B("A practical note on military pay", "Una nota práctica sobre el pago militar"),
      body: [
        B(
          "Federal law generally restricts private creditors from garnishing active-duty military pay to collect ordinary consumer debts, but this is a nuanced area that depends on the type of debt and the type of pay. Have an attorney review your specific situation before relying on it.",
          "La ley federal generalmente restringe a los acreedores privados de embargar el pago militar de servicio activo para cobrar deudas de consumo ordinarias, pero es un área compleja que depende del tipo de deuda y de pago. Pida a un abogado que revise su situación específica antes de depender de ello."
        ),
      ],
    },
    faqs: [
      {
        q: B("Can a debt collector get a default judgment against me while I am on active duty?", "¿Puede un cobrador obtener una sentencia en rebeldía contra mí mientras estoy en servicio activo?"),
        a: B("Not without first filing an affidavit about your military status, and the court can impose protections including appointing counsel or staying the case (50 U.S.C. § 3931–3932).", "No sin antes presentar una declaración sobre su estatus militar, y el tribunal puede imponer protecciones como nombrar un abogado o suspender el caso (50 U.S.C. § 3931–3932)."),
      },
      {
        q: B("Does the SCRA lower my interest rate?", "¿La SCRA reduce mi tasa de interés?"),
        a: B("For debts incurred before active duty, you can request a 6% interest cap for the period of service (50 U.S.C. § 3937).", "Para deudas contraídas antes del servicio activo, puede solicitar un límite de interés del 6% durante el período de servicio (50 U.S.C. § 3937)."),
      },
    ],
    facts: [
      { label: B("Default Protection", "Protección contra rebeldía"), value: B("50 U.S.C. § 3931", "50 U.S.C. § 3931") },
      { label: B("Stay of Case", "Suspensión del caso"), value: B("At least 90 days (§ 3932)", "Al menos 90 días (§ 3932)") },
      { label: B("Interest Cap", "Límite de interés"), value: B("6% on pre-service debt (§ 3937)", "6% en deudas previas al servicio (§ 3937)") },
    ],
  },
  {
    slug: "as-a-senior-on-social-security",
    label: B("Sued as a Senior on Social Security", "Demandado siendo adulto mayor con Seguro Social"),
    h1: B(
      "Sued by a Debt Collector as a Senior on Social Security in California",
      "Demandado por un cobrador siendo adulto mayor con Seguro Social en California"
    ),
    metaDescription: B(
      "Retired and on Social Security? Learn which income and assets a California debt lawsuit can and cannot reach, from Social Security to retirement accounts and your home.",
      "¿Jubilado y con Seguro Social? Conozca qué ingresos y bienes puede y no puede alcanzar una demanda por deudas en California, desde el Seguro Social hasta cuentas de jubilación y su vivienda."
    ),
    directAnswer: B(
      "If you are retired and sued by a debt collector in California, your Social Security retirement benefits are protected from garnishment and levy (42 U.S.C. § 407(a)). California also exempts qualifying retirement plans (Code Civ. Proc. §§ 704.110, 704.115) and protects home equity up to a statutory limit (§ 704.730). You must still respond within 30 days to avoid a default judgment and recorded lien.",
      "Si está jubilado y un cobrador lo demanda en California, sus beneficios de jubilación del Seguro Social están protegidos contra embargo y gravamen (42 U.S.C. § 407(a)). California también exime ciertos planes de jubilación (Código de Proc. Civil §§ 704.110, 704.115) y protege el valor de su vivienda hasta un límite legal (§ 704.730). Aun así debe responder en 30 días para evitar una sentencia en rebeldía y un gravamen registrado."
    ),
    citation: "42 U.S.C. § 407(a); Cal. Code Civ. Proc. §§ 704.110, 704.115, 704.730",
    protected: {
      heading: B("What is protected for retirees", "Qué está protegido para jubilados"),
      body: [
        B(
          "Social Security retirement benefits cannot be garnished or levied by private creditors under 42 U.S.C. § 407(a), and direct-deposited benefits receive automatic bank-account protection under 31 C.F.R. Part 212.",
          "Los beneficios de jubilación del Seguro Social no pueden ser embargados ni gravados por acreedores privados bajo 42 U.S.C. § 407(a), y los beneficios depositados directamente reciben protección bancaria automática bajo el 31 C.F.R. Parte 212."
        ),
        B(
          "California law exempts amounts held in public retirement systems and, to the extent reasonably necessary for support, private retirement plans and IRAs. The homestead exemption protects equity in your primary residence up to a statutory amount that is higher for qualifying owners who are 65 or older.",
          "La ley de California exime las cantidades en sistemas públicos de jubilación y, en la medida razonablemente necesaria para el sustento, planes privados de jubilación e IRAs. La exención de vivienda protege el valor neto de su residencia principal hasta un monto legal que es mayor para propietarios que califican y tienen 65 años o más."
        ),
      ],
      authority: [
        "42 U.S.C. § 407(a)",
        "Cal. Code Civ. Proc. § 704.110 (public retirement)",
        "Cal. Code Civ. Proc. § 704.115 (private retirement plans)",
        "Cal. Code Civ. Proc. § 704.730 (homestead)",
      ],
    },
    limits: {
      heading: B("Where retirees get caught", "Dónde se equivocan los jubilados"),
      items: [
        B("Investment or savings accounts built from non-exempt money can be levied.", "Las cuentas de inversión o ahorro formadas con dinero no exento pueden ser gravadas."),
        B("Recording a judgment lien can complicate refinancing or selling a home.", "Registrar un gravamen por sentencia puede complicar refinanciar o vender una vivienda."),
        B("Scams target seniors: a real summons has a court case number and must be served in a legally valid way.", "Las estafas apuntan a adultos mayores: un citatorio real tiene número de caso del tribunal y debe ser entregado de forma legalmente válida."),
        B("Do not ignore a lawsuit because your income is exempt; the exemption must be claimed and proven.", "No ignore una demanda porque su ingreso esté exento; la exención debe reclamarse y probarse."),
      ],
    },
    special: {
      heading: B("Verify the summons first", "Verifique primero el citatorio"),
      body: [
        B(
          "Confirm that the case exists by searching the court's online docket using the case number printed on the summons. If the debt looks old, check the date of your last payment: written-contract claims in California generally have a four-year limitations period (Code Civ. Proc. § 337), and an expired period is a complete defense if you raise it.",
          "Confirme que el caso existe buscando en el registro en línea del tribunal con el número de caso impreso en el citatorio. Si la deuda parece antigua, revise la fecha de su último pago: los reclamos por contrato escrito en California generalmente tienen un plazo de prescripción de cuatro años (Código de Proc. Civil § 337), y un plazo vencido es una defensa completa si usted la invoca."
        ),
      ],
    },
    faqs: [
      {
        q: B("Can a collector take my Social Security retirement check in California?", "¿Puede un cobrador quitarme mi cheque de jubilación del Seguro Social en California?"),
        a: B("No. Social Security retirement benefits are protected from private creditors by 42 U.S.C. § 407(a). You must still respond to the lawsuit.", "No. Los beneficios de jubilación del Seguro Social están protegidos contra acreedores privados por 42 U.S.C. § 407(a). Aun así debe responder la demanda."),
      },
      {
        q: B("Can a debt collector force the sale of my home?", "¿Puede un cobrador forzar la venta de mi vivienda?"),
        a: B("A judgment can be recorded as a lien, and in limited situations a forced sale is possible, but California's homestead exemption protects equity up to a statutory amount.", "Una sentencia puede registrarse como gravamen, y en situaciones limitadas es posible una venta forzosa, pero la exención de vivienda de California protege el valor neto hasta un monto legal."),
      },
    ],
    facts: [
      { label: B("Federal Shield", "Protección federal"), value: B("42 U.S.C. § 407(a)", "42 U.S.C. § 407(a)") },
      { label: B("Homestead", "Vivienda"), value: B("Code Civ. Proc. § 704.730", "Código de Proc. Civil § 704.730") },
      { label: B("Limitations Period (written contract)", "Prescripción (contrato escrito)"), value: B("4 years (§ 337)", "4 años (§ 337)") },
    ],
  },
  {
    slug: "while-on-unemployment",
    label: B("Sued While on Unemployment", "Demandado mientras recibe desempleo"),
    h1: B(
      "Sued by a Debt Collector While Collecting Unemployment in California",
      "Demandado por un cobrador mientras recibe desempleo en California"
    ),
    metaDescription: B(
      "California unemployment insurance benefits are protected from most creditors. Learn what a debt lawsuit can reach if you are unemployed and how to respond in time.",
      "Los beneficios del seguro de desempleo de California están protegidos de la mayoría de los acreedores. Conozca qué puede alcanzar una demanda por deudas si está desempleado."
    ),
    directAnswer: B(
      "California unemployment insurance benefits are generally exempt from attachment, garnishment and levy by private creditors (Cal. Unemp. Ins. Code § 1342). A debt collector can still sue you and you must respond within 30 days. Once benefits are deposited and mixed with other money, an account freeze can still happen and you must file a Claim of Exemption to release it.",
      "Los beneficios del seguro de desempleo de California generalmente están exentos de embargo, retención y gravamen por acreedores privados (Código de Seguro de Desempleo de California § 1342). Un cobrador aún puede demandarlo y usted debe responder en 30 días. Una vez depositados y mezclados con otro dinero, aún puede ocurrir un congelamiento de cuenta y debe presentar un Reclamo de Exención para liberarla."
    ),
    citation: "Cal. Unemp. Ins. Code § 1342",
    protected: {
      heading: B("What California protects", "Lo que protege California"),
      body: [
        B(
          "California's Unemployment Insurance Code provides that benefits are not assignable and are exempt from levy, execution and attachment, and that any waiver of that protection is void. Unemployment benefits are often paid onto an EDD debit card or deposited into a bank account.",
          "El Código de Seguro de Desempleo de California establece que los beneficios no son cedibles y están exentos de gravamen, ejecución y embargo, y que cualquier renuncia a esa protección es nula. Los beneficios de desempleo suelen pagarse en una tarjeta de débito del EDD o depositarse en una cuenta bancaria."
        ),
      ],
      authority: ["Cal. Unemp. Ins. Code § 1342", "Cal. Code Civ. Proc. § 703.520 (Claim of Exemption procedure)"],
    },
    limits: {
      heading: B("Limits and traps", "Límites y trampas"),
      items: [
        B("Benefits are temporary; once you return to work, wages are garnishable up to the statutory limit.", "Los beneficios son temporales; cuando vuelva a trabajar, los salarios pueden ser embargados hasta el límite legal."),
        B("Commingled money in a bank account can be frozen; you must trace the exempt funds and file an exemption claim.", "El dinero mezclado en una cuenta bancaria puede ser congelado; debe rastrear los fondos exentos y presentar un reclamo de exención."),
        B("Certain debts, such as child support, may be collected from unemployment benefits.", "Ciertas deudas, como la manutención de hijos, pueden cobrarse de los beneficios de desempleo."),
        B("Ignoring the lawsuit still risks a default judgment that follows you back into the workforce.", "Ignorar la demanda aún arriesga una sentencia en rebeldía que lo seguirá cuando regrese a trabajar."),
      ],
    },
    special: {
      heading: B("Plan for the day you go back to work", "Planifique para el día en que regrese a trabajar"),
      body: [
        B(
          "A default judgment entered while you are unemployed remains enforceable for 10 years and can be used against future wages. Responding now, and seeking a dismissal or settlement, is far cheaper than fighting a garnishment later.",
          "Una sentencia en rebeldía dictada mientras está desempleado sigue siendo ejecutable por 10 años y puede usarse contra salarios futuros. Responder ahora, y buscar una desestimación o acuerdo, es mucho más barato que combatir un embargo después."
        ),
      ],
    },
    faqs: [
      {
        q: B("Can a debt collector take my unemployment benefits in California?", "¿Puede un cobrador quitarme mis beneficios de desempleo en California?"),
        a: B("Generally no. Unemployment insurance benefits are exempt from levy and attachment under Cal. Unemp. Ins. Code § 1342, though you must still answer the lawsuit.", "Generalmente no. Los beneficios del seguro de desempleo están exentos de gravamen y embargo bajo el Código de Seguro de Desempleo § 1342, aunque igual debe responder la demanda."),
      },
      {
        q: B("What if my bank account was frozen and it contains unemployment money?", "¿Qué pasa si congelaron mi cuenta y contiene dinero de desempleo?"),
        a: B("File a Claim of Exemption (Form EJ-160) with the levying officer within 15 days of the notice and document that the funds came from exempt benefits.", "Presente un Reclamo de Exención (Formulario EJ-160) ante el oficial que ejecuta dentro de los 15 días del aviso y documente que los fondos provienen de beneficios exentos."),
      },
    ],
    facts: [
      { label: B("State Shield", "Protección estatal"), value: B("Unemp. Ins. Code § 1342", "Código de Seguro de Desempleo § 1342") },
      { label: B("Response Deadline", "Plazo para responder"), value: B("30 calendar days", "30 días calendario") },
      { label: B("Exemption Claim", "Reclamo de exención"), value: B("15 days (Form EJ-160)", "15 días (Formulario EJ-160)") },
    ],
  },
  {
    slug: "on-a-low-income-or-minimum-wage",
    label: B("Sued on a Low Income or Minimum Wage", "Demandado con bajos ingresos o salario mínimo"),
    h1: B(
      "Sued by a Debt Collector on a Low Income or Minimum Wage in California",
      "Demandado por un cobrador con bajos ingresos o salario mínimo en California"
    ),
    metaDescription: B(
      "California limits wage garnishment to 20% of disposable earnings or the amount over 48 times minimum wage. See how low-income workers are protected and how to waive court fees.",
      "California limita el embargo de salario al 20% de los ingresos disponibles o al monto que exceda 48 veces el salario mínimo. Vea cómo se protege a trabajadores de bajos ingresos y cómo exentar cuotas del tribunal."
    ),
    directAnswer: B(
      "In California, a wage garnishment cannot take more than the lesser of 20% of your weekly disposable earnings or the amount by which those earnings exceed 48 times the state minimum hourly wage (Code Civ. Proc. § 706.050), so low earners often lose little or nothing. You may also claim a hardship exemption (§ 706.051) and request a court-fee waiver (Gov. Code § 68632). You must still respond within 30 days.",
      "En California, un embargo de salario no puede tomar más que el menor entre el 20% de sus ingresos semanales disponibles o el monto por el cual esos ingresos exceden 48 veces el salario mínimo estatal por hora (Código de Proc. Civil § 706.050), por lo que quienes ganan poco a menudo pierden poco o nada. También puede reclamar una exención por dificultad (§ 706.051) y solicitar una exención de cuotas del tribunal (Código de Gobierno § 68632). Aun así debe responder en 30 días."
    ),
    citation: "Cal. Code Civ. Proc. §§ 706.050, 706.051; Gov. Code § 68632",
    protected: {
      heading: B("How the California garnishment limit works", "Cómo funciona el límite de embargo de California"),
      body: [
        B(
          "For each weekly pay period, the maximum garnishment is the lesser of (1) 20% of your disposable earnings or (2) the amount by which your disposable earnings exceed 48 times the state minimum hourly wage. At the 2026 state minimum wage of $16.90, 48 times the minimum wage is $811.20 per week.",
          "Para cada período de pago semanal, el embargo máximo es el menor entre (1) el 20% de sus ingresos disponibles o (2) el monto por el cual sus ingresos disponibles exceden 48 veces el salario mínimo estatal por hora. Con el salario mínimo estatal de 2026 de $16.90, 48 veces el salario mínimo equivale a $811.20 por semana."
        ),
        B(
          "Illustration only: if your disposable earnings are $800 a week, nothing exceeds $811.20, so nothing can be garnished. If they are $1,000 a week, 20% is $200 but only $188.80 exceeds the threshold, so the lesser figure, $188.80, is the cap. A local minimum wage that is higher than the state rate does not change this state-law formula.",
          "Solo como ilustración: si sus ingresos disponibles son $800 por semana, nada excede $811.20, así que nada puede embargarse. Si son $1,000 por semana, el 20% es $200 pero solo $188.80 excede el umbral, por lo que la cifra menor, $188.80, es el tope. Un salario mínimo local más alto que el estatal no cambia esta fórmula de la ley estatal."
        ),
        B(
          "On top of the formula, you may file a Claim of Exemption showing that the earnings are necessary for the support of you or your family. This hardship exemption does not apply to debts incurred for the common necessaries of life.",
          "Además de la fórmula, puede presentar un Reclamo de Exención demostrando que los ingresos son necesarios para el sustento de usted o su familia. Esta exención por dificultad no aplica a deudas contraídas para las necesidades comunes de la vida."
        ),
      ],
      authority: [
        "Cal. Code Civ. Proc. § 706.050 (earnings withholding limits)",
        "Cal. Code Civ. Proc. § 706.051 (hardship exemption)",
        "Cal. Gov. Code § 68632 (fee waiver eligibility)",
      ],
    },
    limits: {
      heading: B("What this does not protect", "Lo que esto no protege"),
      items: [
        B("Garnishment limits apply to wages, not to bank accounts. A bank levy can reach funds in your account, subject to exemptions.", "Los límites de embargo aplican a salarios, no a cuentas bancarias. Un gravamen bancario puede alcanzar fondos en su cuenta, sujeto a exenciones."),
        B("The cap is a ceiling on what the employer withholds. A judgment still accrues 10% annual interest and lasts 10 years.", "El tope es un límite de lo que retiene el empleador. Una sentencia aún acumula 10% de interés anual y dura 10 años."),
        B("Specific debts, such as child support, taxes and student loans, follow different, often higher, withholding limits.", "Deudas específicas, como manutención, impuestos y préstamos estudiantiles, siguen límites de retención distintos y a menudo más altos."),
      ],
    },
    special: {
      heading: B("Waiving the court fee", "Cómo exentar la cuota del tribunal"),
      body: [
        B(
          "You qualify for a fee waiver if you receive certain public benefits, if your gross monthly income is below 200% of the federal poverty guidelines, or if paying the fee would prevent you from affording basic household necessities. File Form FW-001 (Request to Waive Court Fees) with your Answer; the court notifies you of its decision on Form FW-003.",
          "Califica para una exención de cuotas si recibe ciertos beneficios públicos, si su ingreso mensual bruto es inferior al 200% de las pautas federales de pobreza, o si pagar la cuota le impediría cubrir necesidades básicas del hogar. Presente el Formulario FW-001 (Solicitud de Exención de Cuotas) con su Respuesta; el tribunal le notifica su decisión en el Formulario FW-003."
        ),
      ],
    },
    faqs: [
      {
        q: B("How much can be garnished from my paycheck in California?", "¿Cuánto pueden embargar de mi cheque en California?"),
        a: B("No more than the lesser of 20% of disposable earnings or the amount over 48 times the state minimum hourly wage per week (Code Civ. Proc. § 706.050).", "No más que el menor entre el 20% de los ingresos disponibles o el monto sobre 48 veces el salario mínimo estatal por hora por semana (Código de Proc. Civil § 706.050)."),
      },
      {
        q: B("I cannot afford the court filing fee. What can I do?", "No puedo pagar la cuota del tribunal. ¿Qué puedo hacer?"),
        a: B("Request a fee waiver on Form FW-001 filed together with your response (Gov. Code § 68632).", "Solicite una exención de cuotas en el Formulario FW-001 presentado junto con su respuesta (Código de Gobierno § 68632)."),
      },
    ],
    facts: [
      { label: B("Garnishment Cap", "Tope de embargo"), value: B("Lesser of 20% or amount over 48× min. wage", "El menor entre 20% o el exceso sobre 48× salario mínimo") },
      { label: B("2026 State Minimum Wage", "Salario mínimo estatal 2026"), value: B("$16.90/hr ($811.20/wk at 48×)", "$16.90/hora ($811.20/semana a 48×)") },
      { label: B("Fee Waiver", "Exención de cuotas"), value: B("Form FW-001", "Formulario FW-001") },
    ],
  },
];

export function getSituation(slug: string): Situation | undefined {
  return SITUATIONS.find((s) => s.slug === slug);
}
