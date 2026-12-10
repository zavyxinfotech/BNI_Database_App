/**
 * Lightweight, zero-dependency A4 PDF report generator (%PDF-1.4).
 * Produces a print-ready, multi-page PDF with aligned tables, clean typography,
 * and automatic page breaks without adding external bundle dependencies.
 */

export interface ReportPdfSummaryItem {
  label: string;
  value: string;
}

export interface ReportPdfStatusRow {
  label: string;
  count: number;
  pct: number;
}

export interface ReportPdfMemberRow {
  name: string;
  total: number;
  visited: number;
  applications: number;
  inducted: number;
  overdue: number;
  conversionRate: number;
}

export interface ReportPdfPayload {
  title: string;
  subtitle: string;
  generatedAt: string;
  dateRangeLabel: string;
  summary: ReportPdfSummaryItem[];
  statusRows: ReportPdfStatusRow[];
  memberRows: ReportPdfMemberRow[];
}

function escapePdfText(raw: string): string {
  // Strip non-ASCII characters to safe WinAnsi equivalents and escape PDF parens/backslashes
  const ascii = raw
    .replace(/[–—]/g, '-')
    .replace(/[·]/g, '|')
    .replace(/[^\x20-\x7E]/g, '');
  return ascii.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(0, maxChars - 3))}...`;
}

export function buildReportPdfBytes(payload: ReportPdfPayload): Uint8Array {
  const PAGE_W = 595.28; // A4 width in pt
  const PAGE_H = 841.89; // A4 height in pt
  const MARGIN_L = 42;
  const MARGIN_R = 42;
  const CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R;

  const pages: string[][] = [];
  let cmds: string[] = [];
  let y = PAGE_H - 42;

  const startNewPage = () => {
    if (cmds.length > 0) pages.push(cmds);
    cmds = [];
    y = PAGE_H - 48;
  };

  const ensureSpace = (neededHeight: number) => {
    if (y - neededHeight < 52) {
      startNewPage();
    }
  };

  const drawText = (
    text: string,
    x: number,
    yPos: number,
    size: number,
    font: 'F1' | 'F2' = 'F1',
    rgb: [number, number, number] = [0.12, 0.1, 0.09]
  ) => {
    cmds.push(
      `BT /${font} ${size} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${x.toFixed(2)} ${yPos.toFixed(2)} Tm (${escapePdfText(text)}) Tj ET`
    );
  };

  const drawRect = (
    x: number,
    yPos: number,
    w: number,
    h: number,
    rgb: [number, number, number]
  ) => {
    cmds.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} rg ${x.toFixed(2)} ${yPos.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  };

  const drawLine = (x1: number, y1: number, x2: number, y2: number, rgb: [number, number, number] = [0.88, 0.85, 0.91]) => {
    cmds.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} RG 0.6 w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  };

  // Header Banner
  drawRect(0, PAGE_H - 76, PAGE_W, 76, [0.49, 0.1, 0.16]); // #7D1928
  drawText('BNI TYCOON - GROWTH TEAM CRM', MARGIN_L, PAGE_H - 30, 10, 'F2', [1, 0.92, 0.93]);
  drawText(payload.title, MARGIN_L, PAGE_H - 52, 18, 'F2', [1, 1, 1]);

  y = PAGE_H - 98;
  drawText(`Generated: ${payload.generatedAt}`, MARGIN_L, y, 9.5, 'F1', [0.4, 0.36, 0.43]);
  drawText(`Period: ${payload.dateRangeLabel}`, MARGIN_L + 260, y, 9.5, 'F1', [0.4, 0.36, 0.43]);
  y -= 14;
  drawText(payload.subtitle, MARGIN_L, y, 9.5, 'F1', [0.4, 0.36, 0.43]);
  y -= 12;
  drawLine(MARGIN_L, y, PAGE_W - MARGIN_R, y);
  y -= 22;

  // Section 1: Executive Summary (2-column grid)
  drawText('1. Executive Summary', MARGIN_L, y, 12, 'F2', [0.49, 0.1, 0.16]);
  y -= 16;

  const colW = (CONTENT_W - 12) / 2;
  for (let i = 0; i < payload.summary.length; i += 2) {
    ensureSpace(34);
    for (let c = 0; c < 2; c++) {
      const item = payload.summary[i + c];
      if (!item) continue;
      const boxX = MARGIN_L + c * (colW + 12);
      drawRect(boxX, y - 24, colW, 28, [0.97, 0.96, 0.99]);
      drawText(item.label, boxX + 10, y - 10, 9, 'F1', [0.4, 0.36, 0.43]);
      drawText(item.value, boxX + colW - 10 - item.value.length * 5.2, y - 11, 10.5, 'F2', [0.12, 0.1, 0.09]);
    }
    y -= 34;
  }

  y -= 10;

  // Section 2: Status Distribution
  ensureSpace(60);
  drawText('2. Prospect Status Distribution', MARGIN_L, y, 12, 'F2', [0.49, 0.1, 0.16]);
  y -= 18;

  // Table header
  drawRect(MARGIN_L, y - 16, CONTENT_W, 20, [0.95, 0.93, 0.98]);
  drawText('STAGE', MARGIN_L + 8, y - 10, 8.5, 'F2', [0.35, 0.31, 0.4]);
  drawText('PROSPECTS', MARGIN_L + 310, y - 10, 8.5, 'F2', [0.35, 0.31, 0.4]);
  drawText('SHARE', MARGIN_L + 430, y - 10, 8.5, 'F2', [0.35, 0.31, 0.4]);
  y -= 24;

  for (const row of payload.statusRows) {
    ensureSpace(20);
    drawText(row.label, MARGIN_L + 8, y - 4, 9.5, 'F1');
    drawText(String(row.count), MARGIN_L + 330, y - 4, 9.5, 'F2');
    drawText(`${row.pct}%`, MARGIN_L + 435, y - 4, 9.5, 'F1', [0.4, 0.36, 0.43]);
    drawLine(MARGIN_L, y - 10, PAGE_W - MARGIN_R, y - 10);
    y -= 18;
  }

  y -= 14;

  // Section 3: Member Performance
  ensureSpace(64);
  drawText('3. Member Performance & Conversion', MARGIN_L, y, 12, 'F2', [0.49, 0.1, 0.16]);
  y -= 18;

  const drawMemberHeader = () => {
    drawRect(MARGIN_L, y - 16, CONTENT_W, 20, [0.95, 0.93, 0.98]);
    drawText('MEMBER', MARGIN_L + 8, y - 10, 8.5, 'F2', [0.35, 0.31, 0.4]);
    drawText('TOTAL', MARGIN_L + 215, y - 10, 8.5, 'F2', [0.35, 0.31, 0.4]);
    drawText('VISITED', MARGIN_L + 265, y - 10, 8.5, 'F2', [0.35, 0.31, 0.4]);
    drawText('APPS', MARGIN_L + 322, y - 10, 8.5, 'F2', [0.35, 0.31, 0.4]);
    drawText('INDUCTED', MARGIN_L + 368, y - 10, 8.5, 'F2', [0.35, 0.31, 0.4]);
    drawText('OVERDUE', MARGIN_L + 428, y - 10, 8.5, 'F2', [0.35, 0.31, 0.4]);
    drawText('CONV %', MARGIN_L + 478, y - 10, 8.5, 'F2', [0.35, 0.31, 0.4]);
    y -= 24;
  };

  drawMemberHeader();

  for (const row of payload.memberRows) {
    if (y - 20 < 52) {
      startNewPage();
      drawMemberHeader();
    }
    drawText(truncateText(row.name, 30), MARGIN_L + 8, y - 4, 9.5, 'F1');
    drawText(String(row.total), MARGIN_L + 224, y - 4, 9.5, 'F1');
    drawText(String(row.visited), MARGIN_L + 278, y - 4, 9.5, 'F1');
    drawText(String(row.applications), MARGIN_L + 332, y - 4, 9.5, 'F1');
    drawText(String(row.inducted), MARGIN_L + 384, y - 4, 9.5, 'F2', [0.1, 0.37, 0.2]);
    drawText(String(row.overdue), MARGIN_L + 442, y - 4, 9.5, 'F1', [0.49, 0.1, 0.16]);
    drawText(`${row.conversionRate}%`, MARGIN_L + 485, y - 4, 9.5, 'F1');
    drawLine(MARGIN_L, y - 10, PAGE_W - MARGIN_R, y - 10);
    y -= 18;
  }

  if (cmds.length > 0) pages.push(cmds);

  // Add footer to every page
  const totalPages = pages.length;
  pages.forEach((pageCmds, index) => {
    const footerY = 26;
    pageCmds.push(
      `0.88 0.85 0.91 RG 0.5 w ${MARGIN_L} ${footerY + 12} m ${PAGE_W - MARGIN_R} ${footerY + 12} l S`
    );
    pageCmds.push(
      `BT /F1 8 Tf 0.45 0.42 0.49 rg 1 0 0 1 ${MARGIN_L} ${footerY} Tm (BNI Tycoon Growth Team CRM | Page ${index + 1} of ${totalPages}) Tj ET`
    );
  });

  // Assemble PDF objects
  const objects: string[] = [];
  const pageObjectIds: number[] = [];

  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push(''); // placeholder for Pages object (id 2)
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');

  let nextId = 5;
  for (const pageCmds of pages) {
    const streamData = pageCmds.join('\n');
    const contentId = nextId++;
    const pageId = nextId++;
    pageObjectIds.push(pageId);

    objects.push(
      `${contentId} 0 obj\n<< /Length ${streamData.length} >>\nstream\n${streamData}\nendstream\nendobj\n`
    );
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
  }

  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>\nendobj\n`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  const encoder = new TextEncoder();
  return encoder.encode(pdf);
}

export function downloadReportPdf(payload: ReportPdfPayload, filename: string) {
  const bytes = buildReportPdfBytes(payload);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
