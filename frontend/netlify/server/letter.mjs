import { AlignmentType, Document, Packer, Paragraph, TextRun } from 'docx';
import { letterParagraphs, letterRecipient, letterTypography } from '../../src/letter-format.mjs';

export function makeLetter(client, record) {
  const { font, size, lineHeight, paragraphGap } = letterTypography;
  const paragraph = (text, bold = false, before = 0, keepNext = false, after = paragraphGap, alignment = AlignmentType.JUSTIFIED) => new Paragraph({
    alignment,
    spacing: { before: before * 20, after: after * 20, line: lineHeight * 240 },
    keepNext,
    children: [new TextRun({ text, bold })],
  });
  const formattedDate = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'America/Bogota' }).format(new Date());
  const city = (record.city || 'Bogotá D.C.').trim();
  const dateLine = `${city}, ${formattedDate}`;
  const clientLine = record.clientNit
    ? `${client || '[PENDIENTE: identificar interesado]'} — NIT ${record.clientNit}`
    : (client || '[PENDIENTE: identificar interesado]');

  const document = new Document({
    title: record.subject,
    styles: { default: { document: { run: { font, size: size * 2, color: '202020' } } } },
    sections: [{
      children: [
        ...(!record.reviewed ? [paragraph('BORRADOR · PENDIENTE DE REVISIÓN', true, 0, true, 6, AlignmentType.LEFT)] : []),
        new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 300 }, text: dateLine }),
        paragraph('Señores', false, 0, true, 0, AlignmentType.LEFT),
        paragraph('Dirección de Impuestos y Aduanas Nacionales – DIAN', true, 0, true, 0, AlignmentType.LEFT),
        paragraph(letterRecipient(record) || '[PENDIENTE: confirmar dependencia destinataria]', true, 0, true, 4, AlignmentType.LEFT),
        paragraph(`Asunto: ${record.subject || '[PENDIENTE: indicar asunto]'}`, true, 6, true, 2, AlignmentType.LEFT),
        paragraph(`Referencia: ${record.act || '[PENDIENTE: identificar acto]'}`, false, 0, true, 2, AlignmentType.LEFT),
        paragraph(`Interesado: ${clientLine}`, false, 0, true, 13, AlignmentType.LEFT),
        ...letterParagraphs(record.body).map(({ text, heading, before }) => paragraph(text, heading, before, heading, paragraphGap, AlignmentType.JUSTIFIED)),
        paragraph('Atentamente,', false, 10, true, 25, AlignmentType.LEFT),
        paragraph(record.signer || '[PENDIENTE: nombre del firmante]', true, 0, true, 1, AlignmentType.LEFT),
        ...(record.signerId ? [paragraph(record.signerId, false, 0, true, 1, AlignmentType.LEFT)] : []),
        paragraph(record.capacity || '[PENDIENTE: calidad en la que actúa]', false, 0, true, 2, AlignmentType.LEFT),
        paragraph(`Notificaciones: ${record.contact || '[PENDIENTE: datos para notificaciones]'}`, false, 0, false, paragraphGap, AlignmentType.LEFT),
        ...(record.attachments ? [paragraph('Anexos', true, 4, true, 2, AlignmentType.LEFT), ...record.attachments.split(/\r?\n/).filter(Boolean).map((line) => paragraph(line, false, 0, false, 2, AlignmentType.LEFT))] : []),
      ],
    }],
  });
  return Packer.toBuffer(document);
}
