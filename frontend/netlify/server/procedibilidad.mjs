import { businessDeadline, validDate } from './calendar.mjs';

function addCalendarMonths(isoDate, months) {
  if (!validDate(isoDate) || !Number.isInteger(months) || months < 1) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  // En CPACA (Art. 164), los meses calendario corren desde el día siguiente a la notificación
  const start = new Date(Date.UTC(y, m - 1, d + 1));
  const targetMonth = start.getUTCMonth() + months;
  const targetYear = start.getUTCFullYear() + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const lastDayOfTarget = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const finalDay = Math.min(start.getUTCDate(), lastDayOfTarget);
  return new Date(Date.UTC(targetYear, normalizedMonth, finalDay)).toISOString().slice(0, 10);
}

export const SECCIONALES_DIAN = [
  {
    id: 'cartagena',
    nombre: 'Dirección Seccional de Aduanas de Cartagena',
    ciudad: 'Cartagena de Indias (Bolívar)',
    sedeDian: 'División de Fiscalización y Liquidación / División de Gestión Jurídica — Aduanas Cartagena (Manga / Mamonal)',
    procuraduria: 'Procuradurías Judiciales Administrativas de Cartagena (Reparto por Sede Electrónica PGN: procuraduria.gov.co)',
    buzonJudicialDian: 'notificacionesjudicialesdian@dian.gov.co',
    contenciosoMenorCuantia: 'Juzgados Administrativos del Circuito Judicial de Cartagena (hasta 500 SMLMV en decomiso/sanciones; hasta 100 SMLMV en impuestos)',
    contenciosoMayorCuantia: 'Tribunal Administrativo de Bolívar (mayor a 500 SMLMV en decomiso/sanciones; mayor a 100 SMLMV en tributos)',
    canalJudicial: 'Ventanilla Virtual / Demanda en Línea SAMAI — Rama Judicial (Bolívar / Cartagena)',
  },
  {
    id: 'bogota',
    nombre: 'Dirección Seccional de Aduanas de Bogotá / Aeropuerto El Dorado',
    ciudad: 'Bogotá D.C. (Cundinamarca)',
    sedeDian: 'División de Fiscalización y Liquidación / División de Gestión Jurídica — Aduanas Bogotá',
    procuraduria: 'Procuradurías Judiciales Administrativas de Bogotá D.C. (Sede Electrónica PGN: procuraduria.gov.co)',
    buzonJudicialDian: 'notificacionesjudicialesdian@dian.gov.co',
    contenciosoMenorCuantia: 'Juzgados Administrativos del Circuito Judicial de Bogotá D.C. (Sección Primera / Cuarta según materia y cuantía)',
    contenciosoMayorCuantia: 'Tribunal Administrativo de Cundinamarca',
    canalJudicial: 'Ventanilla Virtual / Demanda en Línea SAMAI — Rama Judicial (Bogotá D.C.)',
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
];

export const CATALOGO_PROCESOS = [
  {
    id: 'acta_aprehension_ordinaria',
    nombre: 'Acta de Aprehensión Ordinaria',
    keywords: ['acta de aprehension', 'aprehension e ingreso', 'medida cautelar'],
    etapaActual: 'Inicio del proceso de decomiso ordinario (Medida cautelar sobre la mercancía)',
    actuacionSiguiente: 'Documento de Objeción a la Aprehensión (o Legalización con rescate si la causal lo permite)',
    requisitoProcedibilidad: 'Presentar Documento de Objeción para controvertir y pedir pruebas; si no se objeta o vence el rescate procedente, pasa a decisión de decomiso.',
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
    dianPlazoTexto: 'Término legal de la División de Gestión Jurídica para resolver y notificar el Recurso de Reconsideración conforme a la Ley 2586 de 2026 (verificar si hay auto inadmisorio o periodo probatorio)',
    silencioPositivo: 'SÍ APLICA SILENCIO ADMINISTRATIVO POSITIVO: Si la DIAN no expide y notifica la resolución que decide el Recurso de Reconsideración dentro del plazo perentorio legal, el recurso se entiende fallado a favor del recurrente.',
    entidadDestino: 'División de Gestión Jurídica de la Dirección Seccional respectiva.',
    checklistEtapa: [
      'Presentar personalmente o por canal electrónico autorizado con poder especial otorgado a abogado (si supera cuantía o actúa apoderado).',
      'Atacar tanto la improcedencia de la vía de decomiso directo como la atipicidad sustancial de la causal.',
    ],
  },
  {
    id: 'requerimiento_especial_aduanero',
    nombre: 'Requerimiento Especial Aduanero (REA)',
    keywords: ['requerimiento especial aduanero', 'rea '],
    etapaActual: 'Acto de formulación de cargos sancionatorios o propuesta de Liquidación Oficial Aduanera',
    actuacionSiguiente: 'Respuesta / Objeción al Requerimiento Especial Aduanero (o Allanamiento con sanción reducida)',
    requisitoProcedibilidad: 'Acto de trámite preparatorio indispensable; es la oportunidad principal para pedir pruebas o acogerse a reducción por allanamiento.',
    normaBase: 'Ley 2586 de 2026, arts. 67 a 73 (y régimen de gradualidad/allanamiento)',
    usuarioPlazoTipo: 'habiles',
    usuarioPlazoValor: 15,
    usuarioPlazoTexto: '15 días hábiles siguientes a la notificación del Requerimiento Especial Aduanero',
    dianPlazoTipo: 'habiles',
    dianPlazoValor: 75,
    dianPlazoTexto: 'Plazo legal de Fiscalización y Liquidación para decidir de fondo tras vencer término de respuesta o cerrarse el periodo probatorio (Ley 2586 de 2026)',
    silencioPositivo: 'SÍ APLICA SILENCIO ADMINISTRATIVO POSITIVO si vence el plazo perentorio para expedir y notificar el acto de fondo sin haberse surtido en debida forma.',
    entidadDestino: 'División de Fiscalización y Liquidación Aduanera de la Seccional emisora.',
    checklistEtapa: [
      'Revisar caducidad de la facultad sancionatoria aduanera (3 años) antes de contestar el fondo.',
      'Comparar por escrito el ahorro de allanarse en esta etapa frente a la probabilidad probatoria de archivo.',
      'Verificar principio de favorabilidad bajo la Ley 2586 de 2026 (reducción o eliminación de sanciones formales).',
    ],
  },
  {
    id: 'resolucion_decomiso_sancion_liquidacion',
    nombre: 'Resolución de Decomiso / Sanción / Liquidación Oficial (1.ª Instancia)',
    keywords: ['resolucion de decomiso', 'liquidacion oficial', 'resolucion sancion'],
    etapaActual: 'Decisión administrativa de fondo de primera instancia',
    actuacionSiguiente: 'Recurso de Reconsideración (Agotamiento obligatorio de vía administrativa)',
    requisitoProcedibilidad: 'INDISPENSABLE: Sin interponer y agotar oportunamente el Recurso de Reconsideración NO puedes demandar ante el Juez Contencioso Administrativo (Art. 161 num. 2 CPACA).',
    normaBase: 'Ley 2586 de 2026, arts. 88, 89, 90, 91, 92, 93 y 94',
    usuarioPlazoTipo: 'habiles',
    usuarioPlazoValor: 15,
    usuarioPlazoTexto: '15 días hábiles siguientes a la fecha en que se entienda surtida la notificación de la Resolución',
    dianPlazoTipo: 'habiles',
    dianPlazoValor: 110,
    dianPlazoTexto: 'Plazo perentorio de la División Jurídica para resolver de fondo y notificar el Recurso de Reconsideración (más eventual suspensión por pruebas conforme a Ley 2586 de 2026)',
    silencioPositivo: 'SÍ APLICA SILENCIO ADMINISTRATIVO POSITIVO: Revisa además si esta resolución de 1.ª instancia ya fue notificada fuera de los 70 días hábiles posteriores a la objeción, para pedir en el mismo Recurso la declaratoria de Silencio Positivo previo.',
    entidadDestino: 'División de Gestión Jurídica de la Dirección Seccional correspondiente.',
    checklistEtapa: [
      'Cotejar constancia de notificación electrónica (fecha de entrega + 5 días del art. 104 Ley 2586 de 2026) a TODOS los vinculados y al apoderado.',
      'Auditar si en primera instancia ya había operado Silencio Administrativo Positivo e incluir la petición expresa.',
      'Incluir todos los cargos y pruebas oportunas dentro de los 15 días hábiles (los alcances extemporáneos no adicionan cargos nuevos, parágrafo 1 art. 88 Ley 2586/2026).',
    ],
  },
  {
    id: 'resolucion_recurso_reconsideracion',
    nombre: 'Resolución que resuelve Recurso de Reconsideración (Agota vía DIAN)',
    keywords: ['resuelve recurso de reconsideracion', 'recurso de reconsideracion', 'no procede recurso alguno'],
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
      'Verificar certificado de notificación electrónica (entrega + 5 días del art. 104 Ley 2586/2026), pero usar la fecha del acto como piso conservador de seguridad para evitar caducidad.',
      'Otorgar Poder Especial a abogado titulado con facultad expresa para conciliar extrajudicialmente y demandar.',
      'Incorporar pruebas sobrevinientes o denegadas en sede administrativa (ej. certificaciones de origen/registro vehicular apostilladas y traducidas).',
      'Radicar memorial preventivo ante Operación Logística de la Seccional DIAN y solicitar en la demanda Medida Cautelar de Urgencia de Suspensión Provisional (Arts. 229-234 CPACA) para frenar disposición física de la mercancía y registro en INFAD.',
    ],
  },
];

export function matchProcessByType(actType = '') {
  const clean = actType.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  if (!clean) return CATALOGO_PROCESOS[0];
  if (clean.includes('reconsideracion')) return CATALOGO_PROCESOS.find((p) => p.id === 'resolucion_recurso_reconsideracion');
  if (clean.includes('decomiso directo')) return CATALOGO_PROCESOS.find((p) => p.id === 'acta_decomiso_directo');
  if (clean.includes('requerimiento especial') || /\brea\b/.test(clean)) return CATALOGO_PROCESOS.find((p) => p.id === 'requerimiento_especial_aduanero');
  if (clean.includes('resolucion') && (clean.includes('decomiso') || clean.includes('sancion') || clean.includes('liquidacion'))) {
    return CATALOGO_PROCESOS.find((p) => p.id === 'resolucion_decomiso_sancion_liquidacion');
  }
  if (clean.includes('aprehensi')) return CATALOGO_PROCESOS.find((p) => p.id === 'acta_aprehension_ordinaria');
  return CATALOGO_PROCESOS[0];
}

export function matchSeccionalByOffice(office = '') {
  const clean = office.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  for (const sec of SECCIONALES_DIAN) {
    if (clean.includes(sec.id)) return sec;
  }
  return SECCIONALES_DIAN[0]; // Cartagena por defecto si no coincide otra
}

export function computeProcedibilidad({ processId, actType, notificationDate, responseFiledDate, seccionalId, office, exclusions = [] }) {
  const proc = (processId && CATALOGO_PROCESOS.find((p) => p.id === processId)) || matchProcessByType(actType);
  const seccional = (seccionalId && SECCIONALES_DIAN.find((s) => s.id === seccionalId)) || matchSeccionalByOffice(office);

  let vencimientoUsuario = null;
  if (notificationDate && validDate(notificationDate)) {
    if (proc.usuarioPlazoTipo === 'habiles' && proc.usuarioPlazoValor) {
      vencimientoUsuario = businessDeadline(notificationDate, proc.usuarioPlazoValor, exclusions);
    } else if (proc.usuarioPlazoTipo === 'meses_calendario' && proc.usuarioPlazoValor) {
      vencimientoUsuario = addCalendarMonths(notificationDate, proc.usuarioPlazoValor);
    }
  }

  // Para calcular el plazo de la DIAN (y posible silencio administrativo positivo),
  // se toma la fecha de radicación/vencimiento informada o el vencimiento del traslado al usuario
  const baseDian = (responseFiledDate && validDate(responseFiledDate)) ? responseFiledDate : vencimientoUsuario;
  let vencimientoDian = null;
  if (baseDian && proc.dianPlazoTipo === 'habiles' && proc.dianPlazoValor) {
    vencimientoDian = businessDeadline(baseDian, proc.dianPlazoValor, exclusions);
  }

  return {
    proceso: proc,
    seccional,
    fechasCalculadas: {
      fechaBaseNotificacion: validDate(notificationDate || '') ? notificationDate : null,
      vencimientoActuacionUsuario: vencimientoUsuario,
      fechaBaseRelojDian: baseDian || null,
      vencimientoMaximoDianSilencioPositivo: vencimientoDian,
    },
  };
}
