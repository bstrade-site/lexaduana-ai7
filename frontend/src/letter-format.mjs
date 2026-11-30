export const letterTypography = { font: 'Calibri', size: 11.5, lineHeight: 1.2, paragraphGap: 7 };

export function letterRecipient(record) {
  const office = (record.letterOffice?.trim() || record.office?.trim() || '').replace(/\s+/g, ' ');
  const name = office.normalize('NFD').replace(/\p{M}/gu, '');
  return /^(?:dian|direccion de impuestos y aduanas nacionales(?:\s*[-–—(]\s*dian\)?)?)\.?$/i.test(name) ? '' : office;
}

export function letterParagraphs(body) {
  const paragraphs = [];
  let blankLines = 0;
  for (const line of body.split(/\r\n?|\n/)) {
    if (!line.trim()) {
      blankLines += 1;
      continue;
    }
    const heading = /^[IVXLCDM]+\.\s+\S/u.test(line.trim());
    const before = paragraphs.length ? Math.max(heading ? 7 : 0, blankLines * 6) : 0;
    paragraphs.push({ text: line, heading, before });
    blankLines = 0;
  }
  return paragraphs;
}

const escapeHtml = (text) => text.replace(/[&<>]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[character]);

export function letterClipboardHtml(body) {
  const { font, size, lineHeight, paragraphGap } = letterTypography;
  return letterParagraphs(body).map(({ text, heading, before }) => {
    const content = escapeHtml(text);
    return `<p style="margin:${before}pt 0 ${paragraphGap}pt;font-family:${font},sans-serif;font-size:${size}pt;line-height:${lineHeight};color:#202020;white-space:pre-wrap">${heading ? `<strong>${content}</strong>` : content}</p>`;
  }).join('');
}
