import { AlignmentType, Document, Packer, Paragraph, TextRun } from 'docx';
import { letterParagraphs, letterTypography } from '../../src/letter-format.mjs';

export function makeLetter(client, record) {
  const { font, size, lineHeight, paragraphGap } = letterTypography;
  const paragraph = (text, bold = false, before = 0, keepNext = false) => new Paragraph({
    spacing: { before: before * 20, after: paragraphGap * 20, line: lineHeight * 240 },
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
        paragraph('Señores'),
        paragraph('Dirección de Impuestos y Aduanas Nacionales – DIAN', true),
        paragraph(record.office),
        paragraph(`Asunto: ${record.subject}`, true),
        paragraph(`Referencia: ${record.act}  |  Interesado: ${client}`),
        ...letterParagraphs(record.body).map(({ text, heading, before }) => paragraph(text, heading, before, heading)),
        paragraph('Atentamente,'),
        paragraph(record.signer, true),
        paragraph(record.capacity),
        paragraph(record.contact),
        ...(record.attachments ? [paragraph('Anexos', true), ...record.attachments.split(/\r?\n/).filter(Boolean).map((line) => paragraph(line))] : []),
      ],
    }],
  });
  return Packer.toBuffer(document);
}
