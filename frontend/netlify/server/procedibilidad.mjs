import { businessDeadline, validDate } from './calendar.mjs';

function addCalendarMonths(isoDate, months) {
  if (!validDate(isoDate) || !Number.isInteger(months) || months < 1) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, d + 1));
  const targetMonth = start.getUTCMonth() + months;
  const targetYear = start.getUTCFullYear() + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const lastDayOfTarget = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const finalDay = Math.min(start.getUTCDate(), lastDayOfTarget);
  return new Date(Date.UTC(targetYear, normalizedMonth, finalDay)).toISOString().slice(0, 10);
}

const SECCIONAL_POR_VERIFICAR = {
  id: 'por_verificar',
  nombre: 'Seccional DIAN pendiente de verificación territorial',
  ciudad: 'Verificar ciudad de expedición del acto (Art. 156 CPACA)',
  sedeDian: 'Verificar en el encabezado del acto la Dirección Seccional y División emisora exacta.',
  procuraduria: 'Procuradurías Judiciales Administrativas del departamento donde se expidió el acto (Sede Electrónica PGN: procuraduria.gov.co)',
  buzonJudicialDian: 'notificacionesjudicialesdian@dian.gov.co',
  contenciosoMenorCuantia: 'Juzgados Administrativos del Circuito Judicial del lugar de expedición del acto (hasta 500 SMLMV en decomiso/sanciones; hasta 100 SMLMV en tributos)',
  contenciosoMayorCuantia: 'Tribunal Administrativo del departamento donde se expidió el acto',
  canalJudicial: 'Ventanilla Virtual / Demanda en Línea SAMAI — Rama Judicial',
};

export const SECCIONALES_DIAN = [
  {
    id: 'bogota',
    nombre: 'Dirección Seccional de Aduanas de Bogotá / Aeropuerto El Dorado',
    ciudad: 'Bogotá D.C. (Cundinamarca)',
    sedeDian: 'División de Fiscalización y Liquidación / División de Gestión Jurídica — Aduanas Bogotá',
    procuraduria: 'Procuradurías Judiciales Administrativas de Bogotá D.C. (Sede Electrónica PGN: procuraduria.gov.co)',
    buzonJudicialDian: 'notificacionesjudicialesdian@dian.gov.co',
    contenciosoMenorCuantia: 'Juzgados Administrativos del Circuito Judicial de Bogotá D.C. (hasta 500 SMLMV en decomiso/sanciones; hasta 100 SMLMV en tributos)',
    contenciosoMayorCuantia: 'Tribunal Administrativo de Cundinamarca',
    canalJudicial: 'Ventanilla Virtual / Demanda en Línea SAMAI — Rama Judicial (Bogotá D.C.)',
  },
  {
    id: 'cartagena',
    nombre: 'Dirección Seccional de Aduanas de Cartagena',
    ciudad: 'Cartagena de Indias (Bolívar)',
    sedeDian: 'División de Fiscalización y Liquidación / División de Gestión Jurídica — Aduanas Cartagena (Manga / Mamonal)',
    procuraduria: 'Procuradurías Judiciales Administrativas de Cartagena (Reparto por Sede Electrónica PGN: procuraduria.gov.co)',
    buzonJudicialDian: 'notificacionesjudicialesdian@dian.gov.co',
    contenciosoMenorCuantia: 'Juzgados Administrativos del Circuito Judicial de Cartagena (hasta 500 SMLMV en decomiso/sanciones; hasta 100 SMLMV en tributos)',
    contenciosoMayorCuantia: 'Tribunal Administrativo de Bolívar (mayor a 500 SMLMV en decomiso/sanciones; mayor a 100 SMLMV en tributos)',
    canalJudicial: 'Ventanilla Virtual / Demanda en Línea SAMAI — Rama Judicial (Bolívar / Cartagena)',
  },
  {
    id: 'buenaventura',
    nombre: 'Dirección Seccional de Impuestos y Aduanas de Buenaventura',
    ciudad: 'Buenaventura (Valle del Cauca)',
    sedeDian: 'División de Fiscalización y Liquidación / División de Gestión Jurídica — Buenaventura',
    procuraduria: 'Procuradurías Judiciales Administrativas del Valle del Cauca / Buenaventura (Sede Electrónica PGN)',
    buzonJudicialDian: 'notificacionesjudicialesdian@dian.gov.co',
    contenciosoMenorCuantia: 'Juzgados Administrativos del Circuito Judicial de Buenaventura',
    contenciosoMayorCuantia: 'Tribunal Administrativo del Valle del Cauca (Cali)',
    canalJudicial: 'Ventanilla Virtual / Demanda en Línea SAMAI — Rama Judicial (Valle del Cauca)',
  },
  {
    id: 'barranquilla',
    nombre: 'Dirección Seccional de Aduanas de Barranquilla',
    ciudad: 'Barranquilla (Atlántico)',
    sedeDian: 'División de Fiscalización y Liquidación / División de Gestión Jurídica — Aduanas Barranquilla',
    procuraduria: 'Procuradurías Judiciales Administrativas de Barranquilla (Sede Electrónica PGN)',
    buzonJudicialDian: 'notificacionesjudicialesdian@dian.gov.co',
    contenciosoMenorCuantia: 'Juzgados Administrativos del Circuito Judicial de Barranquilla',
    contenciosoMayorCuantia: 'Tribunal Administrativo del Atlántico',
    canalJudicial: 'Ventanilla Virtual / Demanda en Línea SAMAI — Rama Judicial (Atlántico)',
  },
  {
    id: 'medellin',
    nombre: 'Dirección Seccional de Aduanas de Medellín',
    ciudad: 'Medellín (Antioquia)',
    sedeDian: 'División de Fiscalización y Liquidación / División de Gestión Jurídica — Aduanas Medellín',
    procuraduria: 'Procuradurías Judiciales Administrativas de Medellín (Sede Electrónica PGN)',
    buzonJudicialDian: 'notificacionesjudicialesdian@dian.gov.co',
    contenciosoMenorCuantia: 'Juzgados Administrativos del Circuito Judicial de Medellín',
    contenciosoMayorCuantia: 'Tribunal Administrativo de Antioquia',
    canalJudicial: 'Ventanilla Virtual / Demanda en Línea SAMAI — Rama Judicial (Antioquia)',
  },
  {
    id: 'cali',
    nombre: 'Dirección Seccional de Aduanas de Cali',
    ciudad: 'Cali (Valle del Cauca)',
    sedeDian: 'División de Fiscalización y Liquidación / División de Gestión Jurídica — Aduanas Cali',
    procuraduria: 'Procuradurías Judiciales Administrativas de Cali (Sede Electrónica PGN)',
    buzonJudicialDian: 'notificacionesjudicialesdian@dian.gov.co',
    contenciosoMenorCuantia: 'Juzgados Administrativos del Circuito Judicial de Cali',
    contenciosoMayorCuantia: 'Tribunal Administrativo del Valle del Cauca',
    canalJudicial: 'Ventanilla Virtual / Demanda en Línea SAMAI — Rama Judicial (Valle del Cauca)',
  },
  {
    id: 'cucuta',
    nombre: 'Dirección Seccional de Aduanas de Cúcuta',
    ciudad: 'San José de Cúcuta (Norte de Santander)',
    sedeDian: 'División de Fiscalización y Liquidación / División de Gestión Jurídica — Aduanas Cúcuta',
    procuraduria: 'Procuradurías Judiciales Administrativas de Cúcuta (Sede Electrónica PGN)',
    buzonJudicialDian: 'notificacionesjudicialesdian@dian.gov.co',
    contenciosoMenorCuantia: 'Juzgados Administrativos del Circuito Judicial de Cúcuta',
    contenciosoMayorCuantia: 'Tribunal Administrativo de Norte de Santander',
    canalJudicial: 'Ventanilla Virtual / Demanda en Línea SAMAI — Rama Judicial (Norte de Santander)',
  },
  {
    id: 'santamarta',
    nombre: 'Dirección Seccional de Impuestos y Aduanas de Santa Marta',
    ciudad: 'Santa Marta (Magdalena)',
    sedeDian: 'División de Fiscalización y Liquidación / División de Gestión Jurídica — Santa Marta',
    procuraduria: 'Procuradurías Judiciales Administrativas de Santa Marta (Sede Electrónica PGN)',
    buzonJudicialDian: 'notificacionesjudicialesdian@dian.gov.co',
    contenciosoMenorCuantia: 'Juzgados Administrativos del Circuito Judicial de Santa Marta',
    contenciosoMayorCuantia: 'Tribunal Administrativo del Magdalena',
    canalJudicial: 'Ventanilla Virtual / Demanda en Línea SAMAI — Rama Judicial (Magdalena)',
  },
  {
    id: 'ipiales',
    nombre: 'Dirección Seccional de Impuestos y Aduanas de Ipiales',
    ciudad: 'Ipiales (Nariño)',
    sedeDian: 'División de Fiscalización y Liquidación / División de Gestión Jurídica — Ipiales',
    procuraduria: 'Procuradurías Judiciales Administrativas de Pasto / Nariño (Sede Electrónica PGN)',
    buzonJudicialDian: 'notificacionesjudicialesdian@dian.gov.co',
    contenciosoMenorCuantia: 'Juzgados Administrativos del Circuito Judicial de Pasto / Mocoa según reparto territorial',
    contenciosoMayorCuantia: 'Tribunal Administrativo de Nariño',
    canalJudicial: 'Ventanilla Virtual / Demanda en Línea SAMAI — Rama Judicial (Nariño)',
  },
];

const PROCESO_PENDIENTE_CONFIRMACION = {
  id: 'pendiente_confirmacion_manual',
  requiresManualConfirmation: true,
  nombre: 'Acto administrativo pendiente de clasificación específica (Confirmar manualmente)',
  keywords: [],
  etapaActual: 'El título extraído es genérico o corresponde a un acto especial no asignado automáticamente. Selecciona el tipo exacto en el menú desplegable para evitar errores.',
  actuacionSiguiente: 'VERIFICAR PARTE RESOLUTIVA DEL ACTO: Comprobar si indica recurso procedente (Reposición / Reconsideración), plazo para presentar descargos/información, o si advierte que es un acto de trámite/ejecución sin recursos.',
  requisitoProcedibilidad: 'No asumir ningún término por defecto sin revisar el último artículo de la parte resolutiva del PDF y seleccionar arriba la categoría exacta del acto.',
  normaBase: 'Ley 2586 de 2026 y CPACA (Ley 1437 de 2011, arts. 67, 74, 75 y 161)',
  usuarioPlazoTipo: 'ninguno',
  usuarioPlazoValor: null,
  usuarioPlazoTexto: 'Selecciona el tipo específico de acto para calcular el plazo normativo aplicable.',
  dianPlazoTipo: 'ninguno',
  dianPlazoValor: null,
  dianPlazoTexto: 'Depende de la naturaleza específica de la actuación administrativa.',
  silencioPositivo: 'El silencio administrativo positivo en materia aduanera solo opera frente a plazos perentorios expresamente previstos en la Ley 2586 de 2026 para decidir de fondo procesos de decomiso, sancionatorios o recursos.',
  entidadDestino: 'Dependencia indicada expresamente en la parte resolutiva del acto administrativo.',
  checklistEtapa: [
    'Revisar el artículo final del acto administrativo ("Contra el presente acto procede / no procede...").',
    'Seleccionar manualmente en el selector de esta tarjeta el tipo exacto de acto y pulsar «Guardar cambios».',
    'Cotejar la constancia y modalidad exacta de notificación antes de contar cualquier término.',
  ],
};

export const CATALOGO_PROCESOS = [
  {
    id: 'resolucion_orden_registro',
    nombre: 'Resolución por la cual se ordena un Registro y Aseguramiento de Pruebas (Cód. 677)',
    keywords: ['ordena un registro', 'diligencia de registro', 'codigo 677', 'extraccion de las imagenes', '779-1'],
    etapaActual: 'Acto administrativo preparatorio / de ejecución probatoria y control fiscalizador (Registro de oficinas, bodegas, locales, parqueaderos y extracción forense digital)',
    actuacionSiguiente: 'NO PROCEDE RECURSO ALGUNO. Actuación procedente: Control de legalidad en sitio durante la diligencia, Memorial de Constancias Procesales / Cadena de Custodia Forense / Reserva Legal, y defensa frente a las actas derivadas (Acta de Hechos, Inmovilización o Acta de Aprehensión si llegaren a levantarse).',
    requisitoProcedibilidad: 'Acto de trámite/ejecución inimpugnable autónomamente en vía gubernativa ni en Nulidad y Restablecimiento (Art. 3 num. 4 inc. 5 Ley 2586 de 2026 y Art. 75 CPACA). Los vicios de ilegalidad del registro o ruptura de cadena de custodia se atacan al controvertir el acto sustancial posterior (Objeción a Aprehensión o Respuesta a REA), salvo vulneración flagrante de derechos fundamentales atacable vía Acción de Tutela.',
    normaBase: 'Ley 2586 de 2026, art. 3 numeral 4 (incisos 4 y 5) y art. 103; Estatuto Tributario, art. 779-1; CPACA, art. 75',
    usuarioPlazoTipo: 'ninguno',
    usuarioPlazoValor: null,
    usuarioPlazoTexto: 'Sin término de recurso (no procede recurso). Ejecución inmediata en la fecha ordenada: dejar constancias en el Acta de Diligencia antes de firmarla y radicar memorial de reparos/custodia inmediatamente después. Si en el registro se levanta Acta de Aprehensión, correrán 15 días hábiles desde la notificación de esa Acta.',
    dianPlazoTipo: 'ninguno',
    dianPlazoValor: null,
    dianPlazoTexto: 'La diligencia se ejecuta en jornada continua hasta su terminación (según habilitación horaria de la resolución). Si retiran equipos de cómputo o aprehenden mercancía, deben entregar acta detallada e inventario.',
    silencioPositivo: 'NO APLICA silencio administrativo positivo frente a la orden de registro por ser una medida preparatoria de aseguramiento probatorio, no una petición ni un proceso sancionatorio/decomiso con traslado vencido.',
    entidadDestino: 'Dirección Seccional de Aduanas emisora — División de Fiscalización y Liquidación Aduanera / GIT de Acciones de Control Aduanero.',
    checklistEtapa: [
      'Verificar cédula y cargo de cada asistente frente al artículo de comisión: los funcionarios con cargo "Facilitador" SOLO pueden ejercer labores de apoyo, no practicar pruebas ni adoptar decisiones.',
      'Comprobar que la diligencia se limite estrictamente a las direcciones exactas autorizadas en el Artículo 1.º de la Resolución.',
      'En extracción forense de computadores: exigir registro en el acta de seriales, marca/modelo y código HASH criptográfico (MD5 / SHA-256) generado en sitio para garantizar inalterabilidad de la prueba.',
      'Proteger y dejar constancia expresa en el acta sobre documentos amparados por reserva legal, secreto profesional abogado-cliente, historias laborales o datos sensibles ajenos al objeto aduanero.',
      'Exigir copia íntegra del Acta de Diligencia de Registro, inventario de documentos/mercancías y preparar de inmediato las declaraciones de importación y soportes (art. 177 D. 1165/2019) de toda mercancía en bodega.',
    ],
  },
  {
    id: 'acta_inspeccion_control_hechos',
    nombre: 'Acta de Inspección / Acta de Hechos / Auto Comisorio de Control',
    keywords: ['acta de inspeccion', 'acta de hechos', 'auto comisorio', 'control simultaneo', 'suspension de levante'],
    etapaActual: 'Actuación de trámite e inspección física o documental (en control simultáneo antes del levante o control posterior en depósito/establecimiento)',
    actuacionSiguiente: 'Pronunciamiento Técnico-Jurídico y Acreditación de Documentos Soporte / Subsanación en Inspección (para obtener levante o evitar aprehensión)',
    requisitoProcedibilidad: 'Acto de trámite sin recursos ordinarios autónomos (Art. 75 CPACA). En control simultáneo, el declarante debe subsanar o acreditar restricciones/valor/origen dentro de los términos perentorios del art. 185 del Decreto 1165 de 2019 (usualmente 5 días hábiles o antes de vencer abandono/rescate) para evitar que la mercancía pase a causal de aprehensión.',
    normaBase: 'Decreto 1165 de 2019, arts. 177, 184, 185 y 293; Resolución DIAN 46 de 2019; Ley 2586 de 2026, arts. 3 y 26',
    usuarioPlazoTipo: 'habiles',
    usuarioPlazoValor: 5,
    usuarioPlazoTexto: 'En suspensión de levante (art. 185 D. 1165/2019): generalmente 5 días hábiles para aportar soportes/garantía o controvertir controversia de valor/origen (verificar numeral específico invocado en el Acta y vencimiento del término de almacenamiento/abandono legal).',
    dianPlazoTipo: 'ninguno',
    dianPlazoValor: null,
    dianPlazoTexto: 'Si se acreditan los requisitos dentro del término legal, procede autorización de levante; si vence sin subsanación, la DIAN traslada a medida cautelar de aprehensión.',
    silencioPositivo: 'No opera silencio positivo en el trámite de inspección simultánea; vigilar que no venza el término de almacenamiento o el mes de rescate por abandono legal (arts. 171 y 293 D. 1165/2019).',
    entidadDestino: 'División de Operación Aduanera / GIT de Importaciones o División de Fiscalización y Liquidación según etapa.',
    checklistEtapa: [
      'Identificar el numeral exacto del art. 185 del Decreto 1165 de 2019 invocado por el inspector.',
      'Verificar fecha límite de almacenamiento / abandono legal para que no precluya la opción de legalización o rescate.',
      'Radicar pronunciamiento técnico con pruebas documentales trazables antes de que el inspector remita a aprehensión.',
    ],
  },
  {
    id: 'acta_aprehension_ordinaria',
    nombre: 'Acta de Aprehensión Ordinaria',
    keywords: ['acta de aprehension', 'aprehension e ingreso', 'recinto de almacenamiento'],
    etapaActual: 'Inicio del proceso de decomiso ordinario (Medida cautelar sobre la mercancía)',
    actuacionSiguiente: 'Documento de Objeción a la Aprehensión (o Declaración de Legalización con rescate si la causal lo permite)',
    requisitoProcedibilidad: 'Presentar Documento de Objeción dentro del término perentorio para controvertir y solicitar pruebas; si no se objeta ni se rescata, pasa a Resolución de Decomiso.',
    normaBase: 'Ley 2586 de 2026, arts. 44, 45, 46 y 47 (y Decreto 1165 de 2019, art. 293 para rescate)',
    usuarioPlazoTipo: 'habiles',
    usuarioPlazoValor: 15,
    usuarioPlazoTexto: '15 días hábiles contados desde el día hábil siguiente a la notificación del Acta de Aprehensión',
    dianPlazoTipo: 'habiles',
    dianPlazoValor: 70,
    dianPlazoTexto: 'Hasta 70 días hábiles para expedir y notificar Resolución de Decomiso o Entrega (sin contar eventual periodo probatorio del art. 46, hasta 2 meses)',
    silencioPositivo: 'SÍ APLICA SILENCIO ADMINISTRATIVO POSITIVO: Si la DIAN excede el término legal perentorio para expedir y notificar la decisión de fondo (descontando suspensión probatoria válida), se configura silencio positivo a favor del interesado (orden de entrega de la mercancía).',
    entidadDestino: 'División de Fiscalización y Liquidación Aduanera de la Dirección Seccional que practicó la aprehensión.',
    checklistEtapa: [
      'Verificar modalidad exacta de notificación del Acta (en diligencia física vs. electrónica con diferimiento del art. 104 Ley 2586/2026).',
      'Evaluar costo-beneficio inmediato: ¿procede Declaración de Legalización con rescate antes de que quede en firme el decomiso?',
      'Aportar todos los documentos soporte del art. 177 del Decreto 1165 de 2019 y solicitar expresamente pruebas técnicas o periciales.',
      'Acreditar personería jurídica (Certificado de Existencia y Representación + Poder Especial si actúa abogado).',
    ],
  },
  {
    id: 'acta_decomiso_directo',
    nombre: 'Acta de Aprehensión y Decomiso Directo',
    keywords: ['decomiso directo'],
    etapaActual: 'Acto mixto que aprehende y decide el decomiso directo sin etapa previa de objeción',
    actuacionSiguiente: 'Recurso de Reconsideración obligatorio para agotar vía administrativa',
    requisitoProcedibilidad: 'OBLIGATORIO interponer Recurso de Reconsideración para poder acudir luego a Conciliación y Jurisdicción Contenciosa.',
    normaBase: 'Ley 2586 de 2026, arts. 49, 88 a 94',
    usuarioPlazoTipo: 'habiles',
    usuarioPlazoValor: 15,
    usuarioPlazoTexto: '15 días hábiles siguientes a la notificación del Acta de Decomiso Directo',
    dianPlazoTipo: 'habiles',
    dianPlazoValor: 110,
    dianPlazoTexto: 'Término legal de la División de Gestión Jurídica para resolver y notificar el Recurso de Reconsideración conforme a la Ley 2586 de 2026',
    silencioPositivo: 'SÍ APLICA SILENCIO ADMINISTRATIVO POSITIVO: Si la DIAN no expide y notifica la resolución que decide el Recurso de Reconsideración dentro del plazo perentorio legal, se entiende fallado a favor del recurrente.',
    entidadDestino: 'División de Gestión Jurídica de la Dirección Seccional respectiva.',
    checklistEtapa: [
      'Presentar con poder especial otorgado a abogado (cuando se actúe por apoderado) y certificado de cámara vigente.',
      'Atacar tanto la improcedencia de la vía excepcional de decomiso directo como la atipicidad sustancial de la causal.',
    ],
  },
  {
    id: 'requerimiento_especial_aduanero',
    nombre: 'Requerimiento Especial Aduanero (REA)',
    keywords: ['requerimiento especial aduanero'],
    etapaActual: 'Acto de formulación de cargos sancionatorios o propuesta de Liquidación Oficial Aduanera',
    actuacionSiguiente: 'Respuesta / Objeción al Requerimiento Especial Aduanero (o Allanamiento con sanción reducida)',
    requisitoProcedibilidad: 'Acto preparatorio indispensable de imputación; es la oportunidad procesal clave para pedir pruebas o acogerse a reducción por allanamiento.',
    normaBase: 'Ley 2586 de 2026, arts. 67 a 73 (y régimen de gradualidad/allanamiento)',
    usuarioPlazoTipo: 'habiles',
    usuarioPlazoValor: 15,
    usuarioPlazoTexto: '15 días hábiles siguientes a la notificación del Requerimiento Especial Aduanero',
    dianPlazoTipo: 'habiles',
    dianPlazoValor: 75,
    dianPlazoTexto: 'Plazo legal de Fiscalización y Liquidación para decidir de fondo tras vencer término de respuesta o cerrarse periodo probatorio (Ley 2586 de 2026)',
    silencioPositivo: 'SÍ APLICA SILENCIO ADMINISTRATIVO POSITIVO si vence el plazo perentorio para expedir y notificar el acto de fondo sin haberse surtido en debida forma.',
    entidadDestino: 'División de Fiscalización y Liquidación Aduanera de la Seccional emisora.',
    checklistEtapa: [
      'Revisar caducidad de la facultad sancionatoria aduanera (3 años) y firmeza de las declaraciones antes de contestar el fondo.',
      'Comparar por escrito el ahorro de allanarse en esta etapa frente a la probabilidad probatoria de archivo.',
      'Verificar principio de favorabilidad bajo la Ley 2586 de 2026.',
    ],
  },
  {
    id: 'requerimiento_ordinario_informacion',
    nombre: 'Requerimiento Ordinario de Información / Emplazamiento Previo',
    keywords: ['requerimiento ordinario', 'solicitud de informacion', 'emplazamiento'],
    etapaActual: 'Investigación previa de fiscalización aduanera o cambiaria (recaudo documental)',
    actuacionSiguiente: 'Respuesta formal con entrega completa y trazable de la información requerida (o solicitud motivada de prórroga antes del vencimiento si procede)',
    requisitoProcedibilidad: 'No procede recurso por ser acto de trámite investigativo, pero su incumplimiento, entrega parcial o extemporánea configura infracción sancionable autónoma por no enviar información.',
    normaBase: 'Ley 2586 de 2026, art. 3; Decreto 1165 de 2019, art. 592 y concordantes',
    usuarioPlazoTipo: 'habiles',
    usuarioPlazoValor: 15,
    usuarioPlazoTexto: 'Verificar el plazo específico fijado en el oficio/requerimiento (generalmente 15 días hábiles desde su notificación; confirmar texto literal del acto).',
    dianPlazoTipo: 'ninguno',
    dianPlazoValor: null,
    dianPlazoTexto: 'Sujeto al término general de firmeza de la declaración (3 años) o caducidad sancionatoria para decidir si archiva o formula REA.',
    silencioPositivo: 'No aplica silencio administrativo positivo en requerimientos ordinarios de información.',
    entidadDestino: 'División de Fiscalización y Liquidación Aduanera — Grupo Interno de Trabajo requirente.',
    checklistEtapa: [
      'Verificar punto por punto cada numeral solicitado para evitar sanción por entrega incompleta o inexacta.',
      'Foliar, indexar y dejar acuse electrónico o físico de cada archivo entregado.',
    ],
  },
  {
    id: 'auto_inadmisorio_recurso',
    nombre: 'Auto Inadmisorio del Recurso de Reconsideración',
    keywords: ['auto inadmisorio', 'inadmite recurso', 'inadmitir el recurso'],
    etapaActual: 'Control formal de admisibilidad del Recurso de Reconsideración ante Gestión Jurídica',
    actuacionSiguiente: 'Recurso de Reposición contra el Auto Inadmisorio (subsanando el requisito formal extrañado si la ley lo habilita o demostrando su cumplimiento oportuno)',
    requisitoProcedibilidad: 'CRÍTICO: Si el Auto Inadmisorio queda en firme sin interponer Reposición o se confirma la inadmisión, se tiene por NO agotada la vía administrativa, cerrando el acceso al Juez Contencioso.',
    normaBase: 'Ley 2586 de 2026, arts. 89, 90 y 91',
    usuarioPlazoTipo: 'habiles',
    usuarioPlazoValor: 5,
    usuarioPlazoTexto: '5 días hábiles siguientes a la notificación del Auto Inadmisorio (confirmar siempre el término indicado en la parte resolutiva del auto)',
    dianPlazoTipo: 'habiles',
    dianPlazoValor: 15,
    dianPlazoTexto: 'Término perentorio de la División Jurídica para resolver el Recurso de Reposición contra la inadmisión conforme a la Ley 2586 de 2026',
    silencioPositivo: 'SÍ APLICA SILENCIO POSITIVO ESPECIAL DE ADMISIÓN: Si la DIAN no resuelve el recurso de reposición contra el auto inadmisorio en el plazo legal, el recurso de reconsideración se entiende admitido.',
    entidadDestino: 'División de Gestión Jurídica de la Dirección Seccional emisora.',
    checklistEtapa: [
      'Acreditar personería, poder especial, presentación oportuna o pago/garantía según la causal exacta de inadmisión.',
    ],
  },
  {
    id: 'auto_pruebas_actuacion',
    nombre: 'Auto que decreta o niega la práctica de pruebas',
    keywords: ['niega la practica de pruebas', 'decreta la practica de pruebas', 'periodo probatorio', 'denego la practica de pruebas'],
    etapaActual: 'Etapa probatoria dentro del proceso de decomiso, sancionatorio o recurso de reconsideración',
    actuacionSiguiente: 'Si niega pruebas: interponer Recurso de Reposición cuando el auto lo habilite (usualmente 5 días hábiles). Si abre pruebas: participar activamente en su práctica y traslado.',
    requisitoProcedibilidad: 'Impugnar oportunamente la negativa injustificada de pruebas deja constituido el cargo de violación al debido proceso y derecho de defensa para eventual demanda de nulidad.',
    normaBase: 'Ley 2586 de 2026, arts. 46, 70 y 92; CPACA, art. 40',
    usuarioPlazoTipo: 'habiles',
    usuarioPlazoValor: 5,
    usuarioPlazoTexto: 'Verificar parte resolutiva: si niega pruebas y concede Reposición, usualmente 5 días hábiles siguientes a la notificación; si solo abre pruebas, acto de trámite sujeto al término probatorio decretado (máx. 2 meses).',
    dianPlazoTipo: 'ninguno',
    dianPlazoValor: null,
    dianPlazoTexto: 'El periodo probatorio suspende el reloj de decisión de fondo hasta por el término legal decretado (máximo 2 meses en trámite administrativo ordinario).',
    silencioPositivo: 'Auditar con exactitud cuántos días hábiles estuvo suspendido válidamente el proceso para recalcular la fecha exacta de configuración del silencio positivo de fondo.',
    entidadDestino: 'División de Fiscalización y Liquidación o División de Gestión Jurídica según la instancia.',
    checklistEtapa: [
      'Sustentar conducencia, pertinencia y utilidad concreta de cada prueba denegada.',
      'Controlar la fecha exacta de cierre del periodo probatorio, pues al día hábil siguiente se reactiva el término perentorio de la DIAN para fallar.',
    ],
  },
  {
    id: 'resolucion_decomiso_sancion_liquidacion',
    nombre: 'Resolución de Decomiso / Sanción / Liquidación Oficial / Efectividad de Garantía (1.ª Instancia)',
    keywords: ['resolucion de decomiso', 'liquidacion oficial', 'resolucion sancion', 'efectividad de garantia', 'impone sancion'],
    etapaActual: 'Decisión administrativa de fondo de primera instancia',
    actuacionSiguiente: 'Recurso de Reconsideración (Agotamiento obligatorio de vía administrativa)',
    requisitoProcedibilidad: 'INDISPENSABLE: Sin interponer oportunamente el Recurso de Reconsideración NO puedes demandar ante el Juez Contencioso Administrativo (Art. 161 num. 2 CPACA).',
    normaBase: 'Ley 2586 de 2026, arts. 88, 89, 90, 91, 92, 93 y 94',
    usuarioPlazoTipo: 'habiles',
    usuarioPlazoValor: 15,
    usuarioPlazoTexto: '15 días hábiles siguientes a la fecha en que se entienda surtida la notificación de la Resolución',
    dianPlazoTipo: 'habiles',
    dianPlazoValor: 110,
    dianPlazoTexto: 'Plazo perentorio de la División Jurídica para resolver de fondo y notificar el Recurso de Reconsideración (más eventual suspensión por pruebas conforme a Ley 2586 de 2026)',
    silencioPositivo: 'SÍ APLICA SILENCIO ADMINISTRATIVO POSITIVO: Revisa además si esta resolución de 1.ª instancia fue notificada fuera del plazo legal posterior a la objeción/respuesta al REA, para pedir en el mismo Recurso la declaratoria de Silencio Positivo previo.',
    entidadDestino: 'División de Gestión Jurídica de la Dirección Seccional correspondiente.',
    checklistEtapa: [
      'Cotejar constancia de notificación electrónica (fecha de entrega + 5 días del art. 104 Ley 2586 de 2026) a TODOS los vinculados y al apoderado.',
      'Auditar si en primera instancia ya había operado Silencio Administrativo Positivo e incluir la petición expresa.',
      'Incluir todos los cargos y pruebas oportunas dentro de los 15 días hábiles (parágrafo 1 art. 88 Ley 2586/2026).',
    ],
  },
  {
    id: 'resolucion_recurso_reconsideracion',
    nombre: 'Resolución que resuelve Recurso de Reconsideración (Agota vía DIAN)',
    keywords: ['resuelve recurso de reconsideracion', 'resuelve el recurso de reconsideracion', 'confirma resolucion de decomiso'],
    etapaActual: 'Vía administrativa agotada ante la DIAN (Acto ejecutoriado en sede administrativa)',
    actuacionSiguiente: '1.º Solicitud de Conciliación Extrajudicial ante Procuraduría Judicial Administrativa (en decomiso/sanciones no tributarias) y 2.º Medio de Control de Nulidad y Restablecimiento del Derecho ante Juez/Tribunal Contencioso Administrativo',
    requisitoProcedibilidad: 'En decomiso y sanciones aduaneras no tributarias: Conciliación Extrajudicial obligatoria ante Procuraduría antes de radicar demanda (Art. 161 num. 1 CPACA y Ley 2220 de 2022). En discusión exclusiva de tributos/liquidación oficial tributaria-aduanera: demanda directa sin conciliación (Art. 90 Ley 2220 de 2022).',
    normaBase: 'CPACA (Ley 1437 de 2011), arts. 138, 152, 155, 156, 161, 164 num. 2 lit. d), 229-234; Ley 2220 de 2022, arts. 90, 92, 96 y 101',
    usuarioPlazoTipo: 'meses_calendario',
    usuarioPlazoValor: 4,
    usuarioPlazoTexto: '4 meses calendario de CADUCIDAD contados desde el día siguiente a la notificación surtida. El reloj se congela el día que radicas la Conciliación en Procuraduría (máx. 3 meses) y el saldo restante se reanuda al día siguiente de expedida la constancia de no acuerdo.',
    dianPlazoTipo: 'ninguno',
    dianPlazoValor: null,
    dianPlazoTexto: 'En Procuraduría el trámite dura máximo 3 meses calendario (el Comité de Conciliación de la DIAN emite ficha técnica antes de la audiencia).',
    silencioPositivo: 'La vía DIAN ya cerró; audita hacia atrás si entre el recurso (o entre la objeción y la 1.ª resolución) la DIAN violó el plazo perentorio de expedición + notificación surtida para demandar la nulidad por Silencio Administrativo Positivo desconocido.',
    entidadDestino: '1.º Procuraduría Judicial Administrativa de la ciudad de la Seccional DIAN (con traslado previo simultáneo a notificacionesjudicialesdian@dian.gov.co y ANDJE). 2.º Juzgados Administrativos del Circuito (hasta 500 SMLMV en decomiso / 100 SMLMV en tributos) o Tribunal Administrativo por SAMAI.',
    checklistEtapa: [
      'Demandar conjuntamente el acto inicial (Resolución de Decomiso/Sanción) Y la Resolución que resolvió el Recurso de Reconsideración (proposición jurídica completa).',
      'Verificar certificado de notificación electrónica (entrega + 5 días del art. 104 Ley 2586/2026), usando la fecha del acto como piso conservador de seguridad para evitar caducidad.',
      'Otorgar Poder Especial a abogado titulado con facultad expresa para conciliar extrajudicialmente y demandar.',
      'Radicar memorial preventivo ante Operación Logística de la Seccional DIAN y solicitar en la demanda Medida Cautelar de Urgencia de Suspensión Provisional (Arts. 229-234 CPACA) para frenar disposición física de la mercancía y registro en INFAD.',
    ],
  },
  PROCESO_PENDIENTE_CONFIRMACION,
];

const norm = (v) => String(v ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function matchProcessByType(actType = '', extraContext = null) {
  const typeClean = norm(actType);
  const actClean = norm(extraContext?.act);
  const factsClean = norm(extraContext?.facts);
  const issuesClean = norm(extraContext?.issues);
  const keywordsClean = norm((extraContext?.keywords || []).join(' '));
  const articlesSet = new Set((extraContext?.mentionedArticles || []).map((a) => String(a).toUpperCase().trim()));

  const primary = `${typeClean} ${actClean} ${keywordsClean}`.trim();
  const full = `${primary} ${factsClean} ${issuesClean}`.trim();

  if (!full) return PROCESO_PENDIENTE_CONFIRMACION;

  // 1. Orden de Registro y Aseguramiento (Código 677 / Art. 3 num. 4 Ley 2586 de 2026 / Art. 779-1 ET)
  const isRegistro =
    /ordena\s+(?:un\s+|el\s+|la\s+practica\s+de\s+diligencia\s+de\s+)?registro/.test(full) ||
    /diligencia\s+de\s+registro/.test(primary) ||
    (/779-1/.test(full) && /registro/.test(full)) ||
    (articlesSet.has('L2586:3') && /\bregistro\b/.test(full) && !/registro\s+de\s+importacion/.test(primary) && !/infad/.test(primary));
  if (isRegistro) {
    return CATALOGO_PROCESOS.find((p) => p.id === 'resolucion_orden_registro');
  }

  // 2. Resolución que resuelve Recurso de Reconsideración (Agota vía administrativa)
  if (
    /resuelve\s+(?:el\s+)?recurso\s+de\s+reconsideracion/.test(full) ||
    /por\s+la\s+cual\s+se\s+decide\s+un\s+recurso\s+de\s+reconsideracion/.test(full) ||
    typeClean.includes('reconsideracion')
  ) {
    return CATALOGO_PROCESOS.find((p) => p.id === 'resolucion_recurso_reconsideracion');
  }

  // 3. Auto Inadmisorio de Recurso
  if (/inadmisorio|inadmite\s+(?:el\s+)?recurso|inadmitir\s+(?:el\s+)?recurso/.test(primary)) {
    return CATALOGO_PROCESOS.find((p) => p.id === 'auto_inadmisorio_recurso');
  }

  // 4. Auto de Pruebas (decreta o niega práctica de pruebas)
  if (/\bauto\b/.test(typeClean) && /prueba|probatori/.test(primary)) {
    return CATALOGO_PROCESOS.find((p) => p.id === 'auto_pruebas_actuacion');
  }

  // 5. Acta de Aprehensión y Decomiso Directo
  if (/decomiso\s+directo/.test(primary)) {
    return CATALOGO_PROCESOS.find((p) => p.id === 'acta_decomiso_directo');
  }

  // 6. Acta de Aprehensión Ordinaria (solo cuando el acto principal es realmente un Acta de Aprehensión)
  if (/acta\s+de\s+aprehension/.test(typeClean) || (/aprehension/.test(typeClean) && !/resolucion/.test(typeClean))) {
    return CATALOGO_PROCESOS.find((p) => p.id === 'acta_aprehension_ordinaria');
  }

  // 7. Acta de Inspección / Acta de Hechos / Auto Comisorio
  if (/acta\s+de\s+inspeccion|acta\s+de\s+hechos|auto\s+comisorio|diligencia\s+de\s+inspeccion/.test(primary)) {
    return CATALOGO_PROCESOS.find((p) => p.id === 'acta_inspeccion_control_hechos');
  }

  // 8. Requerimiento Especial Aduanero (REA)
  if (/requerimiento\s+especial\s+aduanero|\brea\b/.test(primary)) {
    return CATALOGO_PROCESOS.find((p) => p.id === 'requerimiento_especial_aduanero');
  }

  // 9. Requerimiento Ordinario de Información / Emplazamiento
  if (/requerimiento\s+ordinario|solicitud\s+de\s+informacion|emplazamiento/.test(primary)) {
    return CATALOGO_PROCESOS.find((p) => p.id === 'requerimiento_ordinario_informacion');
  }

  // 10. Resolución de 1.ª Instancia (Decomiso, Sanción, Liquidación Oficial, Efectividad de Garantía)
  if (
    /resolucion/.test(typeClean) &&
    (
      /decomis|sancion|liquidacion\s+oficial|incumplimiento|efectividad\s+de\s+garantia/.test(primary) ||
      (/decomisar\s+a\s+favor\s+de\s+la\s+nacion|imponer\s+sancion|formular\s+liquidacion\s+oficial/.test(factsClean) &&
        !/resuelve\s+recurso/.test(factsClean) &&
        !/ordena\s+un\s+registro/.test(factsClean))
    )
  ) {
    return CATALOGO_PROCESOS.find((p) => p.id === 'resolucion_decomiso_sancion_liquidacion');
  }

  // JAMÁS inventar Acta de Aprehensión por descarte: exige confirmación manual del abogado
  return PROCESO_PENDIENTE_CONFIRMACION;
}

export function matchSeccionalByOffice(office = '') {
  const clean = norm(office);
  if (!clean) return SECCIONAL_POR_VERIFICAR;
  if (clean.includes('bogota') || clean.includes('eldorado') || clean.includes('el dorado')) return SECCIONALES_DIAN.find((s) => s.id === 'bogota');
  if (clean.includes('cartagena')) return SECCIONALES_DIAN.find((s) => s.id === 'cartagena');
  if (clean.includes('buenaventura')) return SECCIONALES_DIAN.find((s) => s.id === 'buenaventura');
  if (clean.includes('barranquilla')) return SECCIONALES_DIAN.find((s) => s.id === 'barranquilla');
  if (clean.includes('medellin')) return SECCIONALES_DIAN.find((s) => s.id === 'medellin');
  if (clean.includes('cali')) return SECCIONALES_DIAN.find((s) => s.id === 'cali');
  if (clean.includes('cucuta')) return SECCIONALES_DIAN.find((s) => s.id === 'cucuta');
  if (clean.includes('santa marta') || clean.includes('santamarta')) return SECCIONALES_DIAN.find((s) => s.id === 'santamarta');
  if (clean.includes('ipiales')) return SECCIONALES_DIAN.find((s) => s.id === 'ipiales');
  return SECCIONAL_POR_VERIFICAR;
}

export function computeProcedibilidad({
  processId,
  actType,
  act,
  analysisFacts,
  notificationDate,
  responseFiledDate,
  seccionalId,
  office,
  exclusions = [],
}) {
  const manualProc = processId ? CATALOGO_PROCESOS.find((p) => p.id === processId) : null;
  const autoProc = matchProcessByType(actType, {
    act,
    facts: analysisFacts?.facts,
    issues: analysisFacts?.issues,
    keywords: analysisFacts?.keywords,
    mentionedArticles: analysisFacts?.mentionedArticles,
  });
  const proc = manualProc || autoProc || PROCESO_PENDIENTE_CONFIRMACION;

  const seccional = (seccionalId && SECCIONALES_DIAN.find((s) => s.id === seccionalId)) || matchSeccionalByOffice(office);

  let vencimientoUsuario = null;
  if (notificationDate && validDate(notificationDate)) {
    if (proc.usuarioPlazoTipo === 'habiles' && proc.usuarioPlazoValor) {
      vencimientoUsuario = businessDeadline(notificationDate, proc.usuarioPlazoValor, exclusions);
    } else if (proc.usuarioPlazoTipo === 'meses_calendario' && proc.usuarioPlazoValor) {
      vencimientoUsuario = addCalendarMonths(notificationDate, proc.usuarioPlazoValor);
    }
  }

  const baseDian = (responseFiledDate && validDate(responseFiledDate)) ? responseFiledDate : vencimientoUsuario;
  let vencimientoDian = null;
  if (baseDian && proc.dianPlazoTipo === 'habiles' && proc.dianPlazoValor) {
    vencimientoDian = businessDeadline(baseDian, proc.dianPlazoValor, exclusions);
  }

  return {
    proceso: proc,
    clasificacionModo: manualProc ? 'manual' : (proc.requiresManualConfirmation ? 'pendiente' : 'automatica'),
    autoDetectedId: autoProc?.id || 'pendiente_confirmacion_manual',
    opcionesCatalogo: CATALOGO_PROCESOS.map(({ id, nombre }) => ({ id, nombre })),
    seccional,
    fechasCalculadas: {
      fechaBaseNotificacion: validDate(notificationDate || '') ? notificationDate : null,
      vencimientoActuacionUsuario: vencimientoUsuario,
      fechaBaseRelojDian: baseDian || null,
      vencimientoMaximoDianSilencioPositivo: vencimientoDian,
    },
  };
}
