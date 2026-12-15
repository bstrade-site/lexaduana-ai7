const WIN_ANSI_MAP = new Map([
  [0x20ac, 0x80], [0x201a, 0x82], [0x0192, 0x83], [0x201e, 0x84], [0x2026, 0x85],
  [0x2020, 0x86], [0x2021, 0x87], [0x02c6, 0x88], [0x2030, 0x89], [0x0160, 0x8a],
  [0x2039, 0x8b], [0x0152, 0x8c], [0x017d, 0x8e], [0x2018, 0x91], [0x2019, 0x92],
  [0x201c, 0x93], [0x201d, 0x94], [0x2022, 0x95], [0x2013, 0x96], [0x2014, 0x97],
  [0x02dc, 0x98], [0x2122, 0x99], [0x0161, 0x9a], [0x203a, 0x9b], [0x0153, 0x9c],
  [0x017e, 0x9e], [0x0178, 0x9f],
]);

function normalizeInput(text) {
  return String(text ?? '')
    .replace(/→/g, '->')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

function pdfEscapeWinAnsi(raw) {
  const str = normalizeInput(raw);
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    let byte = 0x3f; // '?'
    if (code >= 0x20 && code <= 0x7e) {
      byte = code;
    } else if (code >= 0xa0 && code <= 0xff) {
      byte = code;
    } else if (WIN_ANSI_MAP.has(code)) {
      byte = WIN_ANSI_MAP.get(code);
    }
    if (byte === 0x28 || byte === 0x29 || byte === 0x5c) {
      out += '\\' + String.fromCharCode(byte);
    } else if (byte >= 0x20 && byte <= 0x7e) {
      out += String.fromCharCode(byte);
    } else {
      out += '\\' + byte.toString(8).padStart(3, '0');
    }
  }
  return out;
}

function estimateWidth(text, size, bold = false) {
  let units = 0;
  const factor = bold ? 1.06 : 1.0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ('ilI1.,:;|!()[]\'` '.includes(ch)) units += 0.29;
    else if ('mwMW@%'.includes(ch)) units += 0.82;
    else if (ch >= 'A' && ch <= 'Z') units += 0.67;
    else units += 0.53;
  }
  return units * size * factor;
}

function wrapText(raw, maxWidth, size, bold = false) {
  const paragraphs = normalizeInput(raw).split('\n');
  const lines = [];
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (!current || estimateWidth(candidate, size, bold) <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length ? lines : [''];
}

function formatIsoDate(value, emptyLabel = 'No registrada (ingresa fecha base para calcular)') {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return emptyLabel;
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
}

export function makeProcedibilidadPdf({ resultado, caseContext = null }) {
  const PAGE_W = 612;
  const PAGE_H = 792;
  const MARGIN_X = 48;
  const CONTENT_W = PAGE_W - MARGIN_X * 2; // 516
  const TOP_Y = PAGE_H - 48;
  const BOTTOM_Y = 58;

  const pages = [[]];
  let y = TOP_Y;

  const currentStream = () => pages[pages.length - 1];
  const ensureSpace = (needed) => {
    if (y - needed < BOTTOM_Y) {
      pages.push([]);
      y = TOP_Y;
    }
  };

  const drawRect = (x, yTop, w, h, fillRgb, strokeRgb = null) => {
    const ops = ['q'];
    if (fillRgb) ops.push(`${fillRgb.join(' ')} rg`);
    if (strokeRgb) ops.push(`${strokeRgb.join(' ')} RG 0.7 w`);
    const yBottom = (yTop - h).toFixed(2);
    const cmd = fillRgb && strokeRgb ? 'B' : fillRgb ? 'f' : 'S';
    ops.push(`${x.toFixed(2)} ${yBottom} ${w.toFixed(2)} ${h.toFixed(2)} re ${cmd}`, 'Q');
    currentStream().push(ops.join(' '));
  };

  const drawTextLine = (text, x, baselineY, size = 9.5, bold = false, rgb = [0.14, 0.13, 0.12]) => {
    if (!text) return;
    const font = bold ? '/F2' : '/F1';
    currentStream().push(
      `BT ${font} ${size} Tf ${rgb.join(' ')} rg 1 0 0 1 ${x.toFixed(2)} ${baselineY.toFixed(2)} Tm (${pdfEscapeWinAnsi(text)}) Tj ET`
    );
  };

  const drawSectionHeader = (title) => {
    ensureSpace(34);
    y -= 8;
    drawRect(MARGIN_X, y, CONTENT_W, 22, [0.95, 0.93, 0.89], [0.84, 0.80, 0.74]);
    drawTextLine(title.toUpperCase(), MARGIN_X + 10, y - 15, 9.5, true, [0.22, 0.17, 0.13]);
    y -= 30;
  };

  const drawField = (label, value, highlight = false) => {
    const cleanVal = String(value || 'No identificado').trim();
    const lines = wrapText(cleanVal, CONTENT_W - 16, 9.5, highlight);
    const blockHeight = 14 + lines.length * 13 + 6;
    ensureSpace(blockHeight);
    drawTextLine(label, MARGIN_X + 6, y - 10, 8, true, [0.45, 0.39, 0.33]);
    y -= 13;
    for (const line of lines) {
      drawTextLine(line, MARGIN_X + 6, y - 10, 9.5, highlight, highlight ? [0.12, 0.10, 0.08] : [0.18, 0.17, 0.16]);
      y -= 13;
    }
    currentStream().push(`q 0.89 0.87 0.83 RG 0.5 w ${MARGIN_X} ${(y - 2).toFixed(2)} m ${MARGIN_X + CONTENT_W} ${(y - 2).toFixed(2)} l S Q`);
    y -= 6;
  };

  // Encabezado principal
  drawRect(MARGIN_X, y, CONTENT_W, 66, [0.13, 0.11, 0.10]);
  drawRect(MARGIN_X, y - 63, CONTENT_W, 3, [0.76, 0.51, 0.33]);
  drawTextLine('CEXTAC BUSINESS GROUP · LEXADUANA COLOMBIA', MARGIN_X + 16, y - 21, 8.5, true, [0.85, 0.65, 0.48]);
  drawTextLine('INFORME DE PROCEDIBILIDAD, TÉRMINOS Y COMPETENCIA', MARGIN_X + 16, y - 39, 13, true, [1, 1, 1]);
  const emittedAt = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'America/Bogota' }).format(new Date());
  drawTextLine(`Fecha de generación: ${emittedAt}`, MARGIN_X + 16, y - 54, 8.5, false, [0.82, 0.80, 0.77]);
  y -= 78;

  const proc = resultado?.proceso;
  const sec = resultado?.seccional;
  const fechas = resultado?.fechasCalculadas;

  if (caseContext) {
    drawSectionHeader('1. Datos del expediente vinculado');
    drawField('Cliente / Interesado', caseContext.clientNit ? `${caseContext.client || 'Por identificar'} — NIT ${caseContext.clientNit}` : (caseContext.client || 'Por identificar'), true);
    drawField('Acto administrativo', `${caseContext.type || 'Acto DIAN'}${caseContext.act ? ` · ${caseContext.act}` : ''}`);
    if (caseContext.office) drawField('Dependencia identificada en el PDF', caseContext.office);
    if (caseContext.radicado || caseContext.filed) {
      drawField('Constancia de radicación registrada', `${caseContext.radicado || 'Sin número'} · Fecha: ${formatIsoDate(caseContext.filed, 'Sin fecha')}`);
    }
  }

  if (proc) {
    drawSectionHeader(caseContext ? '2. Ruta procesal y procedibilidad' : '1. Ruta procesal y procedibilidad');
    drawField('Tipo de actuación o acto analizado', proc.nombre, true);
    drawField('Fundamento normativo principal', proc.normaBase);
    drawField('Etapa procesal actual', proc.etapaActual);
    drawField('Actuación jurídica que sigue', proc.actuacionSiguiente, true);
    drawField('Requisito de procedibilidad', proc.requisitoProcedibilidad);
    drawField('Dependencia o entidad destinataria', proc.entidadDestino);

    drawSectionHeader(caseContext ? '3. Cómputo estimado de términos y silencio positivo' : '2. Cómputo estimado de términos y silencio positivo');
    drawField('Fecha base de notificación considerada', formatIsoDate(fechas?.fechaBaseNotificacion));
    drawField('Regla de plazo para el interesado', proc.usuarioPlazoTexto);
    drawField('Vencimiento estimado para actuar el interesado', formatIsoDate(fechas?.vencimientoActuacionUsuario, 'Pendiente de fecha de notificación'), true);
    drawField('Fecha base para reloj de la autoridad', formatIsoDate(fechas?.fechaBaseRelojDian, 'Pendiente de fecha de radicación o vencimiento de traslado'));
    drawField('Plazo legal de la autoridad para decidir', proc.dianPlazoTexto);
    if (fechas?.vencimientoMaximoDianSilencioPositivo) {
      drawField('Fecha límite estimada DIAN (sin periodo probatorio)', formatIsoDate(fechas.vencimientoMaximoDianSilencioPositivo), true);
    }
    drawField('Control de Silencio Administrativo Positivo', proc.silencioPositivo);
  }

  if (sec) {
    drawSectionHeader(caseContext ? '4. Competencia territorial y canales oficiales' : '3. Competencia territorial y canales oficiales');
    drawField('Dirección Seccional y jurisdicción', `${sec.nombre} — ${sec.ciudad}`, true);
    drawField('Sede administrativa DIAN', sec.sedeDian);
    drawField('Conciliación Extrajudicial (Procuraduría)', sec.procuraduria);
    drawField('Buzón de traslado previo obligatorio DIAN (Art. 101 Ley 2220 de 2022)', sec.buzonJudicialDian, true);
    drawField('Jurisdicción Contenciosa (1.ª instancia — menor cuantía)', sec.contenciosoMenorCuantia);
    drawField('Jurisdicción Contenciosa (1.ª instancia — mayor cuantía)', sec.contenciosoMayorCuantia);
    drawField('Canal oficial de radicación judicial', sec.canalJudicial);
  }

  if (proc?.checklistEtapa?.length) {
    drawSectionHeader(caseContext ? '5. Lista de verificación obligatoria en esta etapa' : '4. Lista de verificación obligatoria en esta etapa');
    proc.checklistEtapa.forEach((item, idx) => {
      const lines = wrapText(`${idx + 1}. ${item}`, CONTENT_W - 16, 9, false);
      ensureSpace(lines.length * 13 + 6);
      for (const line of lines) {
        drawTextLine(line, MARGIN_X + 8, y - 10, 9, false, [0.18, 0.17, 0.16]);
        y -= 13;
      }
      y -= 4;
    });
  }

  // Nota técnica de cierre
  const noteLines = wrapText(
    'Nota de control jurídico: Los vencimientos aquí proyectados son estimaciones calculadas con el calendario oficial de días hábiles de Colombia o meses calendario según la etapa. Antes de radicar, verifique siempre la constancia oficial de notificación electrónica (incluido el diferimiento legal cuando aplique), eventuales suspensiones por práctica de pruebas o contingencias informáticas declaradas por la DIAN.',
    CONTENT_W - 20,
    8,
    false
  );
  const noteHeight = noteLines.length * 11 + 14;
  ensureSpace(noteHeight + 10);
  y -= 6;
  drawRect(MARGIN_X, y, CONTENT_W, noteHeight, [0.98, 0.96, 0.93], [0.86, 0.80, 0.71]);
  let ny = y - 12;
  for (const line of noteLines) {
    drawTextLine(line, MARGIN_X + 10, ny, 8, false, [0.38, 0.33, 0.28]);
    ny -= 11;
  }

  // Numeración de pie de página en todas las hojas
  const totalPages = pages.length;
  pages.forEach((stream, idx) => {
    stream.push(`q 0.84 0.81 0.76 RG 0.6 w ${MARGIN_X} 42 m ${MARGIN_X + CONTENT_W} 42 l S Q`);
    const footerLeft = 'LexAduana · CEXTAC Business Group — Uso corporativo privado';
    const footerRight = `Página ${idx + 1} de ${totalPages}`;
    stream.push(`BT /F1 8 Tf 0.45 0.42 0.38 rg 1 0 0 1 ${MARGIN_X} 29 Tm (${pdfEscapeWinAnsi(footerLeft)}) Tj ET`);
    const rightX = MARGIN_X + CONTENT_W - estimateWidth(footerRight, 8, false);
    stream.push(`BT /F1 8 Tf 0.45 0.42 0.38 rg 1 0 0 1 ${rightX.toFixed(2)} 29 Tm (${pdfEscapeWinAnsi(footerRight)}) Tj ET`);
  });

  // Ensamblaje binario PDF 1.4 (100% ASCII con escapes octales WinAnsi)
  const objects = [];
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';

  const kids = [];
  pages.forEach((ops, idx) => {
    const contentId = 5 + idx * 2;
    const pageId = 6 + idx * 2;
    const body = ops.join('\n');
    objects[contentId] = `<< /Length ${Buffer.byteLength(body, 'ascii')} >>\nstream\n${body}\nendstream`;
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`;
    kids.push(`${pageId} 0 R`);
  });
  objects[2] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = Buffer.byteLength(pdf, 'ascii');
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id++) {
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'ascii');
}
