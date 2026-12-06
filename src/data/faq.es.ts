// Spanish translations of src/data/faq.ts, keyed by FAQItem.id.
// TRANSLATION NOTE: have a bilingual California-licensed attorney review before publishing.

export interface FAQItemEs {
  slug: string;
  question: string;
  shortAnswer: string;
  detailedAnswer: string;
  judicialCouncilForm?: string;
  actionRecommendation: string;
}

export const FAQS_ES: Record<string, FAQItemEs> = {
  "summons-deadline": {
    slug: "plazo-demanda-cobro-de-deudas-california",
    question: "¿Cuánto tiempo tengo para responder una demanda de cobro de deudas en California?",
    shortAnswer: "En California tiene exactamente 30 días calendario para presentar una respuesta escrita ante el Tribunal Superior después de ser notificado personalmente del Citatorio y la Demanda (Código de Proc. Civil § 412.20). Si fue notificado por notificación sustituta, el plazo se extiende a 40 días calendario desde la fecha del envío por correo.",
    detailedAnswer: "Bajo la sección 412.20 del Código de Procedimiento Civil de California, el plazo de 30 días comienza el día siguiente a la notificación personal. Si el día 30 cae en fin de semana o día feriado judicial, tiene hasta el cierre de actividades del siguiente día hábil del tribunal. No presentar una respuesta legal formal (como una Respuesta o una Excepción) permite al abogado del acreedor solicitar de inmediato el Registro de Rebeldía, quitándole su derecho a defenderse y permitiendo embargos de salario y gravámenes bancarios.",
    judicialCouncilForm: "Formulario del Consejo Judicial PLD-C-010 (Respuesta - Contrato)",
    actionRecommendation: "Use nuestra herramienta interactiva de plazos o llame al 877.227.2872 para calcular su plazo exacto y presentar una Respuesta a tiempo.",
  },
  "ignore-lawsuit-consequences": {
    slug: "que-pasa-si-ignora-demanda-de-deudas-california",
    question: "¿Qué pasa si ignoro una demanda de cobro de deudas en California?",
    shortAnswer: "Si ignora una demanda de cobro de deudas en California, el tribunal dictará una Sentencia en Rebeldía en su contra. Esa sentencia permite al acreedor embargar parte de sus ingresos disponibles (hasta el límite legal del 20%), congelar y gravar sus cuentas bancarias, y registrar gravámenes sobre su propiedad, con 10% de interés anual.",
    detailedAnswer: "Los compradores de deudas y bufetes de cobranza dependen en gran medida de la inacción del consumidor; aproximadamente el 90% de las demandas de deudas en California terminan en rebeldía. Una vez dictada, una sentencia civil de California es ejecutable por 10 años y puede renovarse indefinidamente (Código de Proc. Civil § 683.020). El acreedor obtiene herramientas de ejecución poderosas, incluyendo Órdenes de Ejecución (Formulario EJ-130) y Órdenes de Examen del Deudor Judgado (EJ-125).",
    judicialCouncilForm: "Formulario del Consejo Judicial CIV-100 (Solicitud de Registro de Rebeldía)",
    actionRecommendation: "Nunca ignore documentos judiciales. The Fullman Firm puede presentar una Respuesta de emergencia o negociar un acuerdo confidencial inmediato.",
  },
  "stop-wage-garnishment": {
    slug: "como-detener-embargo-de-salario-california",
    question: "¿Cómo puedo detener un embargo de salario en California?",
    shortAnswer: "Para detener o reducir un embargo de salario activo en California, debe presentar un Reclamo de Exención (Formulario WG-006) y una Declaración Financiera (WG-007) ante el oficial de ejecución (Sheriff del Condado). También puede detener el embargo de inmediato anulando la sentencia en rebeldía subyacente o negociando un acuerdo de pago único.",
    detailedAnswer: "La ley de California limita el embargo de salario al menor entre un porcentaje de sus ingresos semanales disponibles y el monto por el cual sus ingresos exceden un múltiplo del salario mínimo estatal (Código de Proc. Civil § 706.050). Bajo la sección 706.051, los ingresos necesarios para el sustento del deudor o de su familia están totalmente exentos, salvo que la deuda se haya contraído para las necesidades comunes de la vida. The Fullman Firm con frecuencia detiene embargos en pocos días demostrando dificultad económica o que la sentencia en rebeldía original era legalmente nula.",
    judicialCouncilForm: "Formulario del Consejo Judicial WG-006 (Reclamo de Exención) y Formulario WG-007 (Declaración Financiera)",
    actionRecommendation: "Comuníquese de inmediato con nuestro equipo de embargos de salario. Una vez presentado ante el Sheriff, las retenciones pueden suspenderse mientras el tribunal decide.",
  },
  "bank-levy-timeline": {
    slug: "como-pelear-gravamen-cuenta-bancaria-california",
    question: "¿Puede un cobrador gravar mi cuenta bancaria sin previo aviso en California?",
    shortAnswer: "Sí. En California, un acreedor con sentencia válida grava su cuenta bancaria a través del Sheriff del Condado sin previo aviso para evitar que se retiren los fondos. Una vez congelada, usted tiene exactamente 15 días calendario desde la fecha del aviso del Sheriff para presentar un Reclamo de Exención (Formulario EJ-160).",
    detailedAnswer: "Cuando el Sheriff entrega un Aviso de Gravamen (Formulario EJ-150) a su institución financiera, el banco congela de inmediato todos los fondos hasta el saldo total de la sentencia más los costos de ejecución. La ley de California protege automáticamente ciertos fondos (como el Seguro Social y los pagos por incapacidad depositados directamente y las asignaciones básicas de subsistencia bajo el Código de Proc. Civil § 704.070). Para recuperar el dinero congelado, debe entregar un Reclamo de Exención (EJ-160) y una Declaración Financiera (EJ-165) al oficial de ejecución dentro de 15 días.",
    judicialCouncilForm: "Formulario del Consejo Judicial EJ-160 (Reclamo de Exención - Ejecución de Sentencia)",
    actionRecommendation: "Actúe dentro de la ventana de 15 días del Sheriff. The Fullman Firm presenta reclamos de exención de emergencia y negocia liberaciones bancarias inmediatas.",
  },
  "vacate-default-judgment": {
    slug: "como-anular-sentencia-en-rebeldia-california",
    question: "¿Se puede revocar o anular una sentencia en rebeldía en California?",
    shortAnswer: "Sí. Puede anular una sentencia en rebeldía en California presentando una Moción para Anular bajo la sección 473(b) del Código de Procedimiento Civil dentro de 6 meses por error o negligencia excusable, o bajo la sección 473.5 dentro de hasta 2 años si nunca fue notificado personalmente.",
    detailedAnswer: "Las sentencias obtenidas mediante 'sewer service' (cuando el diligenciero miente sobre haberlo notificado o deja los papeles en una dirección desactualizada) son anulables. Bajo la sección 473.5 puede pedir al tribunal que deje sin efecto la rebeldía si la falta de notificación real le impidió defenderse a tiempo. Una vez que el juez concede la moción, la sentencia, los embargos y los congelamientos bancarios se disuelven de inmediato, restaurando su derecho legal a disputar o negociar la deuda.",
    judicialCouncilForm: "Aviso de Moción y Moción para Anular la Rebeldía y Dejar sin Efecto la Sentencia",
    actionRecommendation: "Si descubrió una sentencia sorpresa en su crédito o cuenta bancaria, nuestros abogados pueden obtener el expediente del tribunal y redactar su Moción para Anular.",
  },
  "attorney-vs-debt-settlement": {
    slug: "abogado-vs-empresa-de-liquidacion-de-deudas-california",
    question: "¿Por qué contratar a un abogado de defensa de deudas en lugar de una empresa de liquidación de deudas?",
    shortAnswer: "Un abogado de defensa de deudas con licencia en California puede representarlo en el Tribunal Superior, presentar escritos legales formales, detener demandas activas e invocar deberes éticos del Colegio de Abogados. Las empresas de liquidación de deudas no pueden ejercer la abogacía, presentar respuestas judiciales ni evitar sentencias en rebeldía, y con frecuencia cobran tarifas anticipadas ilegales.",
    detailedAnswer: "Bajo la ley de California, solo los abogados con licencia admitidos al Colegio de Abogados de California pueden dar asesoría legal y representar a clientes ante un tribunal. Las empresas de liquidación que no son abogados a menudo aconsejan a los consumidores dejar de comunicarse con los acreedores e ignorar los documentos judiciales, lo que conduce directamente a sentencias en rebeldía, embargos de salario y gravámenes catastróficos. The Fullman Firm ofrece privilegio abogado-cliente, tarifas fijas transparentes y verdadera defensa en litigio.",
    actionRecommendation: "Contrate a un abogado con licencia de California que pueda presentar documentos ante el tribunal y proteger sus derechos ante el juez.",
  },
};
