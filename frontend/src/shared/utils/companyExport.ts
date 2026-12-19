import type { DynamicCompanyProfile } from '@/shared/contracts/company';

const TEXT_ENCODER = new TextEncoder();

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = (CRC32_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8)) >>> 0;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function concatBytes(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const buffer = new ArrayBuffer(total);
  const out = new Uint8Array(buffer);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function sanitizeFileSlug(raw: string): string {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return clean || 'company';
}

function buildZipStore(entries: Array<{ name: string; content: string }>): Uint8Array<ArrayBuffer> {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let localOffset = 0;

  for (const entry of entries) {
    const nameBytes = TEXT_ENCODER.encode(entry.name);
    const dataBytes = TEXT_ENCODER.encode(entry.content);
    const checksum = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, localOffset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    localOffset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, localOffset, true);
  ev.setUint16(20, 0, true);

  return concatBytes([...localParts, ...centralParts, eocd]);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function columnLetters(indexZeroBased: number): string {
  let n = indexZeroBased + 1;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function buildWorksheetXml(rows: string[][], colWidths: number[]): string {
  const colsXml = colWidths
    .map(
      (width, idx) =>
        `<col min="${idx + 1}" max="${idx + 1}" width="${width}" customWidth="1"/>`,
    )
    .join('');

  const rowsXml = rows
    .map((cells, rowIdx) => {
      const rowNum = rowIdx + 1;
      const styleIdx = rowIdx === 0 ? 1 : 2;
      const cellXml = cells
        .map((cell, colIdx) => {
          const ref = `${columnLetters(colIdx)}${rowNum}`;
          return `<c r="${ref}" s="${styleIdx}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell)}</t></is></c>`;
        })
        .join('');
      return `<row r="${rowNum}">${cellXml}</row>`;
    })
    .join('');

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<cols>${colsXml}</cols>` +
    `<sheetData>${rowsXml}</sheetData>` +
    '</worksheet>'
  );
}

/**
 * Generates an OOXML (.xlsx) workbook containing company overview,
 * product portfolio, capabilities, and unlocked contact details.
 */
export function buildCompanyXlsxBytes(profile: DynamicCompanyProfile): Uint8Array<ArrayBuffer> {
  const overviewRows: string[][] = [
    ['Field', 'Company Detail'],
    ['Company ID', profile.companyId],
    ['Company Name', profile.companyName],
    ['Verification Status', profile.verified ? 'Verified Partner' : 'Registered Partner'],
    ['Country', profile.country],
    ['Registered Hub', profile.location],
    ['Overview Summary', profile.overviewSummary],
    ['Core Sectors / Categories', profile.categories.join(', ') || 'Chemical & Pharma'],
    ['Regulatory & Quality Standards', profile.regulatoryTags.join(', ') || 'COA & QC Certified'],
    ['Dispatch & Incoterms', profile.incoterms.join(', ') || 'CIF / FOB'],
    ['Indexed CAS Numbers', profile.casNumbers.join(', ') || 'Available on inquiry'],
    [
      'Business Contact Access',
      profile.contactUnlocked ? 'Unlocked' : 'Locked (Unlock inside Inquiries)',
    ],
  ];

  if (profile.contactUnlocked) {
    if (profile.contactUserId) {
      overviewRows.push(['Representative User ID', profile.contactUserId]);
    }
    if (profile.contactPerson) {
      overviewRows.push(['Contact Person', profile.contactPerson]);
    }
    if (profile.contactEmail) {
      overviewRows.push(['Business Email', profile.contactEmail]);
    }
    if (profile.contactPhone) {
      overviewRows.push(['Direct Phone', profile.contactPhone]);
    }
  }

  const portfolioRows: string[][] = [
    ['Item ID', 'Product / Material', 'Category', 'CAS Number', 'Incoterms'],
    ...profile.productPortfolio.map((item) => [
      item.id,
      item.title,
      item.category,
      item.casNumber || '-',
      item.incoterms,
    ]),
  ];

  const highlightRows: string[][] = [
    ['Highlight ID', 'Capability & Compliance Highlight'],
    ...profile.tradeHighlights.map((highlight) => [highlight.id, highlight.text]),
  ];

  const contentTypesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '</Types>';

  const rootRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  const workbookXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheets>' +
    '<sheet name="Company Overview" sheetId="1" r:id="rId1"/>' +
    '<sheet name="Product Portfolio" sheetId="2" r:id="rId2"/>' +
    '<sheet name="Highlights" sheetId="3" r:id="rId3"/>' +
    '</sheets>' +
    '</workbook>';

  const workbookRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>' +
    '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>' +
    '<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '</Relationships>';

  const stylesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2">' +
    '<font><sz val="11"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>' +
    '</fonts>' +
    '<fills count="3">' +
    '<fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF1E293B"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="3">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>' +
    '</cellXfs>' +
    '</styleSheet>';

  return buildZipStore([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: rootRelsXml },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { name: 'xl/styles.xml', content: stylesXml },
    { name: 'xl/worksheets/sheet1.xml', content: buildWorksheetXml(overviewRows, [30, 72]) },
    {
      name: 'xl/worksheets/sheet2.xml',
      content: buildWorksheetXml(portfolioRows, [24, 42, 26, 18, 16]),
    },
    { name: 'xl/worksheets/sheet3.xml', content: buildWorksheetXml(highlightRows, [24, 68]) },
  ]);
}

function toPdfAscii(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[•·]/g, '-')
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7e]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapePdfText(text: string): string {
  return toPdfAscii(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = toPdfAscii(text);
  if (!clean) return [''];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates an A4 PDF 1.4 dossier summarizing public partner capabilities,
 * portfolio lines, compliance highlights, and unlocked contacts.
 */
export function buildCompanyPdfBytes(profile: DynamicCompanyProfile): Uint8Array<ArrayBuffer> {
  const pageWidth = 595;
  const pageHeight = 842;
  const marginX = 44;
  const bottomLimit = 64;

  const pages: string[][] = [];
  let cmds: string[] = [];
  let cursorY = 0;

  const startNewPage = (isFirstPage: boolean) => {
    if (cmds.length > 0) {
      pages.push(cmds);
    }
    cmds = [];
    if (isFirstPage) {
      cmds.push('0.047 0.082 0.161 rg');
      cmds.push(`0 ${pageHeight - 118} ${pageWidth} 118 re f`);
      cmds.push('0.220 0.741 0.973 rg');
      cmds.push(`0 ${pageHeight - 121} ${pageWidth} 3 re f`);

      cmds.push('BT /F2 9 Tf 0.561 0.788 0.988 rg');
      cmds.push(`1 0 0 1 ${marginX} ${pageHeight - 30} Tm (SOFONS CHEMICAL & PHARMA TRADE PARTNER DOSSIER) Tj ET`);

      cmds.push('BT /F2 19 Tf 1 1 1 rg');
      cmds.push(`1 0 0 1 ${marginX} ${pageHeight - 56} Tm (${escapePdfText(profile.companyName)}) Tj ET`);

      const metaLine = `Company ID: ${profile.companyId}  |  ${profile.location}  |  ${
        profile.verified ? 'Verified Partner' : 'Registered Partner'
      }`;
      cmds.push('BT /F1 10 Tf 0.82 0.86 0.93 rg');
      cmds.push(`1 0 0 1 ${marginX} ${pageHeight - 78} Tm (${escapePdfText(metaLine)}) Tj ET`);

      const tagLine = `Standards: ${profile.regulatoryTags.join(' / ') || 'COA & QC'}  |  Terms: ${
        profile.incoterms.join(' / ') || 'CIF / FOB'
      }`;
      cmds.push('BT /F1 9.5 Tf 0.67 0.91 0.80 rg');
      cmds.push(`1 0 0 1 ${marginX} ${pageHeight - 98} Tm (${escapePdfText(tagLine)}) Tj ET`);

      cursorY = pageHeight - 146;
    } else {
      cmds.push('BT /F2 9 Tf 0.35 0.42 0.52 rg');
      cmds.push(
        `1 0 0 1 ${marginX} ${pageHeight - 36} Tm (${escapePdfText(`${profile.companyName} (${profile.companyId})`)}) Tj ET`,
      );
      cmds.push('0.84 0.87 0.92 RG 0.6 w');
      cmds.push(`${marginX} ${pageHeight - 44} m ${pageWidth - marginX} ${pageHeight - 44} l S`);
      cursorY = pageHeight - 68;
    }
  };

  const ensureSpace = (neededHeight: number) => {
    if (cursorY - neededHeight < bottomLimit) {
      startNewPage(false);
    }
  };

  const addSectionHeading = (title: string) => {
    ensureSpace(34);
    cmds.push('0.94 0.96 0.99 rg');
    cmds.push(`${marginX} ${cursorY - 5} ${pageWidth - marginX * 2} 20 re f`);
    cmds.push('0.18 0.34 0.72 rg');
    cmds.push(`${marginX} ${cursorY - 5} 3 20 re f`);
    cmds.push('BT /F2 11 Tf 0.09 0.14 0.25 rg');
    cmds.push(`1 0 0 1 ${marginX + 10} ${cursorY + 1} Tm (${escapePdfText(title)}) Tj ET`);
    cursorY -= 24;
  };

  const addParagraph = (text: string, fontSize = 10, maxChars = 88, indent = 0) => {
    const lines = wrapText(text, maxChars);
    for (const line of lines) {
      ensureSpace(15);
      cmds.push(`BT /F1 ${fontSize} Tf 0.22 0.27 0.35 rg`);
      cmds.push(`1 0 0 1 ${marginX + indent} ${cursorY} Tm (${escapePdfText(line)}) Tj ET`);
      cursorY -= 14;
    }
  };

  const addKeyValue = (label: string, value: string) => {
    const valueLines = wrapText(value, 64);
    ensureSpace(15 * Math.max(1, valueLines.length));
    cmds.push('BT /F2 9.5 Tf 0.12 0.18 0.29 rg');
    cmds.push(`1 0 0 1 ${marginX + 6} ${cursorY} Tm (${escapePdfText(`${label}:`)}) Tj ET`);
    valueLines.forEach((line, idx) => {
      if (idx > 0) ensureSpace(14);
      cmds.push('BT /F1 9.5 Tf 0.24 0.29 0.38 rg');
      cmds.push(`1 0 0 1 ${marginX + 150} ${cursorY} Tm (${escapePdfText(line)}) Tj ET`);
      cursorY -= 14;
    });
  };

  startNewPage(true);

  addSectionHeading('Company Overview');
  addParagraph(profile.overviewSummary, 10, 90, 4);
  cursorY -= 8;

  addSectionHeading('Trade Capabilities & Compliance');
  addKeyValue('Company ID', profile.companyId);
  addKeyValue('Trade Origin', `${profile.country} (${profile.location})`);
  addKeyValue('Core Domains', profile.categories.join(', ') || 'Chemical & Pharma');
  addKeyValue('Quality Standards', profile.regulatoryTags.join(', ') || 'COA & QC Certified');
  addKeyValue('Dispatch Terms', profile.incoterms.join(' / ') || 'CIF / FOB');
  if (profile.casNumbers.length > 0) {
    addKeyValue('Indexed CAS Numbers', profile.casNumbers.join(', '));
  }
  cursorY -= 8;

  addSectionHeading('Products & Materials Portfolio');
  if (profile.productPortfolio.length === 0) {
    addParagraph('Product specifications are available upon direct inquiry.', 9.5, 88, 6);
  } else {
    profile.productPortfolio.forEach((item, idx) => {
      const meta = [
        item.category,
        item.casNumber ? `CAS ${item.casNumber}` : null,
        item.incoterms,
        item.id,
      ]
        .filter(Boolean)
        .join('  |  ');
      ensureSpace(32);
      cmds.push('BT /F2 10 Tf 0.09 0.14 0.25 rg');
      cmds.push(
        `1 0 0 1 ${marginX + 6} ${cursorY} Tm (${escapePdfText(`${idx + 1}. ${item.title}`)}) Tj ET`,
      );
      cursorY -= 13;
      addParagraph(meta, 9, 86, 18);
      cursorY -= 3;
    });
  }
  cursorY -= 6;

  addSectionHeading('Key Company Highlights');
  profile.tradeHighlights.forEach((highlight) => {
    addParagraph(`- ${highlight.text}`, 9.5, 88, 6);
  });
  cursorY -= 8;

  addSectionHeading('Direct Business Contacts');
  if (profile.contactUnlocked) {
    if (profile.contactPerson) addKeyValue('Contact Person', profile.contactPerson);
    if (profile.contactUserId) addKeyValue('User ID', profile.contactUserId);
    if (profile.contactEmail) addKeyValue('Business Email', profile.contactEmail);
    if (profile.contactPhone) addKeyValue('Direct Phone', profile.contactPhone);
    addKeyValue('Registered Hub', profile.location);
  } else {
    addParagraph(
      'Contact details are currently locked. Unlock partner contact details in Sofons Inquiries to include direct email and telephone numbers.',
      9.5,
      88,
      6,
    );
  }

  pages.push(cmds);

  const totalPages = pages.length;
  const finalizedStreams = pages.map((pageCmds, index) => {
    const footer = `Generated via Sofons (sofons.tech) | Company ID: ${profile.companyId} | Page ${index + 1} of ${totalPages}`;
    return [
      ...pageCmds,
      '0.84 0.87 0.92 RG 0.5 w',
      `${marginX} 42 m ${pageWidth - marginX} 42 l S`,
      'BT /F1 8.5 Tf 0.42 0.48 0.56 rg',
      `1 0 0 1 ${marginX} 28 Tm (${escapePdfText(footer)}) Tj ET`,
    ].join('\n');
  });

  const objects: string[] = [];
  const pageRefs: string[] = [];
  const firstPageObjNum = 5;

  for (let i = 0; i < finalizedStreams.length; i += 1) {
    pageRefs.push(`${firstPageObjNum + i * 2} 0 R`);
  }

  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push(`<< /Type /Pages /Kids [${pageRefs.join(' ')}] /Count ${finalizedStreams.length} >>`);
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  objects.push(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  );

  finalizedStreams.forEach((streamText, i) => {
    const pageObjNum = firstPageObjNum + i * 2;
    const contentObjNum = pageObjNum + 1;
    const streamByteLen = TEXT_ENCODER.encode(streamText).length;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>`,
    );
    objects.push(`<< /Length ${streamByteLen} >>\nstream\n${streamText}\nendstream`);
  });

  const chunks: Uint8Array[] = [TEXT_ENCODER.encode('%PDF-1.4\n')];
  let byteOffset = chunks[0]!.length;
  const offsets: number[] = [0];

  objects.forEach((body, idx) => {
    offsets.push(byteOffset);
    const objChunk = TEXT_ENCODER.encode(`${idx + 1} 0 obj\n${body}\nendobj\n`);
    chunks.push(objChunk);
    byteOffset += objChunk.length;
  });

  const xrefStart = byteOffset;
  const xrefLines = [`xref`, `0 ${objects.length + 1}`, '0000000000 65535 f '];
  for (let i = 1; i < offsets.length; i += 1) {
    xrefLines.push(`${String(offsets[i]!).padStart(10, '0')} 00000 n `);
  }
  const trailer =
    `${xrefLines.join('\n')}\n` +
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n` +
    `startxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(TEXT_ENCODER.encode(trailer));

  return concatBytes(chunks);
}

function triggerBrowserDownload(bytes: Uint8Array<ArrayBuffer>, mimeType: string, filename: string) {
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCompanyExcel(profile: DynamicCompanyProfile): string {
  const filename = `${sanitizeFileSlug(profile.companyId)}-company-profile.xlsx`;
  const bytes = buildCompanyXlsxBytes(profile);
  triggerBrowserDownload(
    bytes,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    filename,
  );
  return filename;
}

export function downloadCompanyPdf(profile: DynamicCompanyProfile): string {
  const filename = `${sanitizeFileSlug(profile.companyId)}-company-profile.pdf`;
  const bytes = buildCompanyPdfBytes(profile);
  triggerBrowserDownload(bytes, 'application/pdf', filename);
  return filename;
}
