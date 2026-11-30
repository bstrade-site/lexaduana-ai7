import { AlignmentType, Document, Packer, Paragraph, TextRun } from 'docx';
import { letterParagraphs, letterRecipient, letterTypography } from '../../src/letter-format.mjs';

export function makeLetter(client, record) {
  const { font, size, lineHeight, paragraphGap } = letterTypography;
  const paragraph = (text, bold = false, before = 0, keepNext = false, after = paragraphGap) => new Paragraph({
    spacing: { before: before * 20, after: after * 20, line: lineHeight * 240 },
    keepNext,
    children: [new TextRun({ text, bold })],
  });
  const today = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'America/Bogota' }).format(new Date());
  const document = new Document({
    title: record.subject,
    styles: { default: { document: { run: { font, size: size * 2, color: '202020' } } } },
    sections: [{
      children: [
        ...(!record.reviewed ? [paragraph('BORRADOR · PENDIENTE DE REVISIÓN', true)] : []),
        new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 300 }, text: today }),
        paragraph('Señores', false, 0, true, 0),
        paragraph('Dirección de Impuestos y Aduanas Nacionales – DIAN', true, 0, true, 0),
        paragraph(letterRecipient(record) || '[PENDIENTE: confirmar dependencia destinataria]', true, 0, true),
        paragraph(`Asunto: ${record.subject || '[PENDIENTE: indicar asunto]'}`, true, 5, true, 2),
        paragraph(`Referencia: ${record.act || '[PENDIENTE: identificar acto]'}`, false, 0, true, 2),
        paragraph(`Interesado: ${client || '[PENDIENTE: identificar interesado]'}`, false, 0, true, 13),
        ...letterParagraphs(record.body).map(({ text, heading, before }) => paragraph(text, heading, before, heading)),
        paragraph('Atentamente,', false, 10, true, 25),
        paragraph(record.signer || '[PENDIENTE: nombre del firmante]', true, 0, true, 2),
        paragraph(record.capacity || '[PENDIENTE: calidad en la que actúa]', false, 0, true, 2),
        paragraph(`Notificaciones: ${record.contact || '[PENDIENTE: datos para notificaciones]'}`),
        ...(record.attachments ? [paragraph('Anexos', true), ...record.attachments.split(/\r?\n/).filter(Boolean).map((line) => paragraph(line))] : []),
      ],
    }],
  });
  return Packer.toBuffer(document);
}
