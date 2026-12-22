export interface SpanishService {
  slug: string;
  enSlug: string;
  code: string;
  name: string;
  shortName: string;
  tagline: string;
  directAnswer: string;
  statute: string;
  whoItIsFor: string;
  whatWeDo: string[];
  feeSummary: string;
  importantNote: string;
  botAction: string;
  faqs: Array<{ question: string; answer: string }>;
}

export const SERVICES_ES: SpanishService[] = [
  {
    slug: 'defensa-demandas-deudas',
    enSlug: 'lawsuit-defense',
    code: 'AFS / CSD',
    name: 'Defensa Contra Demandas de Deudas en California',
    shortName: 'Demandas de Deudas',
    tagline: 'Responda a tiempo ante la corte de California y ayude a proteger su salario y cuenta bancaria.',
    directAnswer:
      'Si recibió papeles legales de una demanda de deudas en California, generalmente tiene 30 días calendario desde la entrega personal (o 40 días en entrega sustituta) para presentar su Respuesta formal (Formulario PLD-C-010) bajo el Código de Procedimiento Civil § 412.20. Responder a tiempo ayuda a bloquear una sentencia por rebeldía, embargos de salario y embargos bancarios.',
    statute: 'Cal. Civ. Proc. Code § 412.20',
    whoItIsFor:
      'Personas y pequeños negocios en California demandados por tarjetas de crédito, préstamos personales, bancos o compradores de deudas como Midland Credit Management, Portfolio Recovery Associates, LVNV Funding, Hunt & Henriques o Citibank.',
    whatWeDo: [
      'Presentamos su Respuesta formal ante la Corte Superior de California para ayudar a evitar una sentencia por rebeldía.',
      'Exigimos pruebas de propiedad de la deuda, cadena de cesión (Cal. Civ. Code § 1788.58) y estados de cuenta originales.',
      'Manejamos toda la comunicación con los abogados contrarios y comparecencias judiciales por usted.',
      'Negociamos el monto más bajo posible o buscamos la desestimación cuando los hechos y la ley lo respaldan.',
    ],
    feeSummary:
      'Deudas de $7,000 o más: tarifa fija transparente desde $1,295 hasta $3,495 según el saldo (sin bono de ahorro; opciones mensuales con LawPay Pay Later). Demandas personales menores a $7,000 entregadas hace menos de 30 días pueden calificar para Collection Self-Defense ($199 tarifa fija).',
    importantNote:
      'Cada caso es distinto y ningún resultado o desestimación está garantizado. Actuar dentro de la ventana de 30 días preserva sus mejores defensas.',
    botAction: 'Sent me a new lawsuit (Summons)',
    faqs: [
      {
        question: '¿Cuántos días tengo para responder a una demanda de deuda en California?',
        answer:
          'Bajo el Código de Procedimiento Civil de California § 412.20, generalmente dispone de 30 días calendario desde la entrega personal de los papeles legales (40 días en entrega sustituta).',
      },
      {
        question: '¿Qué pasa si la demanda es por menos de $7,000?',
        answer:
          'Si la demanda personal es menor a $7,000 y recibió los papeles hace menos de 30 días, puede calificar para nuestro programa interno Collection Self-Defense de $199 tarifa fija. Si pasaron más de 30 días, le guiamos a CollectionDefense.com.',
      },
    ],
  },
  {
    slug: 'embargo-de-salario',
    enSlug: 'wage-garnishment',
    code: 'ANJS / CSD_COE',
    name: 'Cómo Detener un Embargo de Salario en California',
    shortName: 'Embargo de Salario',
    tagline: 'Proteja su cheque de pago mediante Reclamo de Exención, revisión judicial o negociación de sentencia.',
    directAnswer:
      'En California, un acreedor con sentencia puede ordenar a su empleador retener parte de su cheque (Orden de Retención de Ingresos). Sin embargo, bajo el Código de Procedimiento Civil § 706.051 usted puede presentar un Reclamo de Exención si necesita ese dinero para los gastos básicos de su familia, o negociar una reducción y liberación del embargo.',
    statute: 'Cal. Civ. Proc. Code §§ 706.050–706.051',
    whoItIsFor:
      'Trabajadores en California a quienes ya les están descontando dinero de su cheque de pago o que recibieron aviso de embargo salarial por parte de su empleador o del Alguacil (Sheriff).',
    whatWeDo: [
      'Revisamos el expediente judicial para verificar si usted recibió notificación adecuada de la demanda original.',
      'Evaluamos si califica para una Moción para Anular Sentencia cuando nunca supo de la demanda.',
      'Preparamos su estrategia de protección de ingresos y negociamos directamente con el abogado del acreedor para reducir la deuda y liberar el embargo.',
      'En deudas menores a $7,000, ofrecemos preparación de formularios de Reclamo de Exención (Collection Self-Defense por $299 tarifa fija).',
    ],
    feeSummary:
      'Saldos de $7,000+: tarifa fija desde $1,295 (hasta $15,000) hasta $2,995 más Bono de Ahorro basado únicamente en lo que le ahorramos. Saldos menores a $7,000: $299 tarifa fija de preparación de Reclamo de Exención.',
    importantNote:
      'Contratar a un abogado no detiene automáticamente un embargo activo de la noche a la mañana; se requieren gestiones legales o un acuerdo formal con el acreedor.',
    botAction: 'Garnishing my paycheck (Wage Garnishment)',
    faqs: [
      {
        question: '¿Cuánto pueden quitarme de mi cheque en California?',
        answer:
          'Bajo la ley SB 1477 (CCP § 706.050), el embargo en California generalmente se limita al menor entre el 20% de sus ingresos disponibles semanales o el excedente de 48 veces el salario mínimo estatal, y puede reducirse o eliminarse si demuestra necesidad familiar (§ 706.051).',
      },
      {
        question: '¿Qué hago si nunca supe que me habían demandado antes del embargo?',
        answer:
          'Si nunca recibió los papeles de la demanda original, un abogado de The Fullman Firm revisará su expediente para evaluar si califica para presentar una Moción para Anular Sentencia por Rebeldía.',
      },
    ],
  },
  {
    slug: 'embargo-cuenta-bancaria',
    enSlug: 'bank-levy',
    code: 'ANJS / CSD_COE',
    name: 'Defensa Contra Embargo de Cuenta Bancaria en California',
    shortName: 'Embargo Bancario',
    tagline: 'Actúe dentro de la ventana de 15 días para proteger fondos exentos y resolver la sentencia.',
    directAnswer:
      'Cuando un acreedor congela su cuenta bancaria en California (Bank Levy), la ley otorga un plazo estricto de 15 días calendario desde el aviso del Alguacil (20 días si fue por correo) para presentar un Reclamo de Exención (Formulario EJ-160) bajo CCP § 703.520 y proteger fondos exentos como Seguro Social, SSDI, SSI o ingresos necesarios.',
    statute: 'Cal. Civ. Proc. Code § 703.520',
    whoItIsFor:
      'Residentes de California cuya cuenta bancaria acaba de ser congelada o embargada por un acreedor con sentencia o cobrador de deudas.',
    whatWeDo: [
      'Evaluamos con urgencia qué fondos de su cuenta están protegidos por la ley estatal y federal (Seguro Social, beneficios militares, pensión, sustento familiar).',
      'Auditamos la sentencia y la prueba de entrega para detectar defectos legales o falta de notificación previa.',
      'Negociamos con el acreedor para liberar retenciones y estructurar una liquidación reducida.',
      'Para saldos menores a $7,000, preparamos su paquete de Reclamo de Exención por $299 tarifa fija.',
    ],
    feeSummary:
      'Saldos de $7,000+: tarifa fija desde $1,295 + Bono de Ahorro sobre el descuento obtenido. Saldos menores a $7,000: $299 tarifa fija de preparación de Reclamo de Exención.',
    importantNote:
      'El plazo bancario en California es corto (15 días). Reúna de inmediato el aviso del Alguacil y los estados de cuenta que muestran el origen de sus depósitos.',
    botAction: 'Taking money from my bank account (Bank Levy)',
    faqs: [
      {
        question: '¿Cuántos días tengo para responder a un embargo bancario en California?',
        answer:
          'Tiene 15 días calendario desde la entrega personal del Aviso de Embargo del Alguacil (20 días si se envió por correo) para presentar el Formulario EJ-160.',
      },
      {
        question: '¿Pueden quitarme dinero del Seguro Social o SSDI de mi cuenta bancaria?',
        answer:
          'Los beneficios federales como Seguro Social, SSDI, SSI y beneficios de veteranos cuentan con fuertes protecciones legales contra embargos de acreedores privados, especialmente cuando se depositan directamente y se identifican claramente.',
      },
    ],
  },
  {
    slug: 'gravamen-propiedad',
    enSlug: 'property-lien',
    code: 'ANJS',
    name: 'Cómo Quitar un Gravamen de Propiedad (Lien) en California',
    shortName: 'Gravamen en Propiedad',
    tagline: 'Negocie y resuelva un Abstract of Judgment antes de vender o refinanciar su casa.',
    directAnswer:
      'Un acreedor con sentencia en California puede registrar un Resumen de Sentencia (Abstract of Judgment) en la oficina del Registrador del Condado, creando un gravamen sobre bienes raíces que acumula intereses estatutarios y puede bloquear una venta o refinanciamiento hasta negociarse y obtener una Liberación (Satisfaction of Judgment).',
    statute: 'Cal. Civ. Proc. Code § 697.310',
    whoItIsFor:
      'Propietarios en California que descubrieron un gravamen judicial (judgment lien) en el título de su casa al intentar vender, refinanciar o proteger su patrimonio familiar.',
    whatWeDo: [
      'Revisamos el título, la sentencia original y el cálculo de intereses acumulados.',
      'Verificamos si la sentencia se obtuvo sin notificación válida o si prescribió su renovación.',
      'Negociamos un descuento sustancial para obtener la carta formal de Satisfacción de Sentencia y limpiar el título.',
    ],
    feeSummary:
      'Tarifa fija desde $1,295 hasta $2,995 según el saldo, más Bono de Ahorro (15% en saldos menores a $25,000; 9% arriba de $25,000) basado solo en lo que logramos ahorrarle.',
    importantNote:
      'Si usted está en medio de un cierre inmobiliario (escrow), infórmenos de inmediato su fecha de cierre para priorizar la negociación.',
    botAction: 'Put a lien on my property (Abstract of Judgment)',
    faqs: [
      {
        question: '¿Un gravamen judicial en California impide vender o refinanciar mi casa?',
        answer:
          'Normalmente la compañía de título exige resolver o liquidar el gravamen antes de cerrar la venta o el refinanciamiento. Negociar con anticipación suele lograr mejores descuentos que esperar al último día del cierre.',
      },
    ],
  },
  {
    slug: 'anular-sentencia-rebeldia',
    enSlug: 'vacate-default-judgment',
    code: 'M2V_REVIEW',
    name: 'Anular una Sentencia por Rebeldía en California (Motion to Vacate)',
    shortName: 'Anular Sentencia',
    tagline: 'Si nunca supo de la demanda antes de la sentencia, nuestros abogados revisan su expediente.',
    directAnswer:
      'Si un cobrador obtuvo una sentencia en su contra en California sin que usted supiera de la demanda (por ejemplo, entrega en una dirección antigua o defectuosa), nuestros abogados pueden revisar su expediente judicial para determinar si califica para una Moción para Anular Sentencia bajo CCP § 473(b) o § 473.5.',
    statute: 'Cal. Civ. Proc. Code §§ 473(b), 473.5',
    whoItIsFor:
      'Personas que se enteraron de una demanda solo después de sufrir un embargo de salario, cuenta bancaria congelada o alerta de gravamen en su propiedad.',
    whatWeDo: [
      'Un abogado con licencia en California revisa el expediente de la corte y la Prueba de Entrega (Proof of Service) antes de cotizar cualquier tarifa de moción.',
      'Evaluamos los plazos legales (6 meses bajo § 473(b), hasta 2 años bajo § 473.5 o sentencias nulas por falta de notificación).',
      'Si el caso califica, presentamos la moción formal para anular la sentencia y defender el caso desde cero.',
    ],
    feeSummary:
      'Revisión previa de abogado obligatoria: nunca cotizamos una tarifa de Moción para Anular antes de que un abogado de The Fullman Firm revise su expediente.',
    importantNote:
      'El tiempo cuenta desde que usted descubrió la sentencia. Envíenos sus datos hoy mismo para programar la revisión de abogado.',
    botAction: 'Vacate a default judgment (Motion to Vacate)',
    faqs: [
      {
        question: '¿Cómo sé si califico para anular una sentencia en California?',
        answer:
          'Depende de cuándo se registró la sentencia, cómo afirmó el cobrador haber entregado los papeles y cuándo se enteró usted. Un abogado de The Fullman Firm revisa estos hechos directamente antes de recomendar una moción.',
      },
    ],
  },
  {
    slug: 'deuda-comercial',
    enSlug: 'business-debt-defense',
    code: 'BIZ_AFS / ANDS',
    name: 'Defensa y Negociación de Deudas Comerciales en California',
    shortName: 'Deuda Comercial',
    tagline: 'Proteja su LLC, corporación y patrimonio personal frente a bancos, MCA y demandas comerciales.',
    directAnswer:
      'The Fullman Firm defiende y negocia deudas comerciales en California — incluyendo tarjetas corporativas, líneas de crédito bancarias, préstamos SBA/comerciales y adelantos de efectivo (MCA) — tanto antes de demanda (negociación previa) como en litigio activo ante la Corte Superior.',
    statute: 'Cal. Civ. Proc. Code § 412.20',
    whoItIsFor:
      'Dueños de pequeños negocios, LLCs y corporaciones en California con deudas comerciales de $7,000 o más, con o sin garantía personal.',
    whatWeDo: [
      'En demandas comerciales activas (Business AFS), presentamos la respuesta judicial para proteger a la entidad y a los garantes personales.',
      'En deudas comerciales sin demanda todavía (ANDS), negociamos directamente con acreedores y prestamistas para reducir saldos y evitar litigios.',
      'Revisamos contratos, garantías personales y cláusulas de arbitraje o jurisdicción.',
    ],
    feeSummary:
      'Demanda comercial activa: tarifa fija estándar AFS + $500 (sin bono de ahorro). Negociación comercial previa a demanda (ANDS): tarifa fija desde $1,295 + Bono de Ahorro (15% <$25k, 9% >$25k) sobre lo que le ahorramos.',
    importantNote:
      'Ofrecemos negociación previa a demanda exclusivamente para deudas comerciales (no para deudas personales que todavía no tienen demanda judicial).',
    botAction: 'Business debt negotiation (Pre-Litigation)',
    faqs: [
      {
        question: '¿Pueden negociar una deuda de negocio antes de que me demanden?',
        answer:
          'Sí. Para deudas comerciales (LLC, corporación o negocio) ofrecemos negociación liderada por abogados antes de demanda, además de defensa judicial completa si ya existe una demanda.',
      },
    ],
  },
];
