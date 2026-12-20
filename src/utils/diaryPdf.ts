import jsPDF from 'jspdf';
import autoTable, { RowInput } from 'jspdf-autotable';
import { HearingEntry, LegalCase } from '../types/legal';

function formatDiaryLongDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatDiaryFileDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`;
}

export function getDailyCasesForDate(
  dateIso: string,
  cases: LegalCase[]
): LegalCase[] {
  return cases
    .filter((c) => c.nextHearingDate === dateIso)
    .sort((a, b) => {
      const courtCmp = (a.courtName || '').localeCompare(b.courtName || '');
      if (courtCmp !== 0) return courtCmp;
      const roomCmp = (a.courtroomNumber || '').localeCompare(
        b.courtroomNumber || ''
      );
      if (roomCmp !== 0) return roomCmp;
      return (a.caseNumber || '').localeCompare(b.caseNumber || '');
    });
}

function formatCaseNoLine(legalCase: LegalCase): string {
  const num = (legalCase.caseNumber || '').trim();
  const yr = (legalCase.caseYear || '').trim();
  if (!num && !yr) return 'Case No. Pending';
  if (yr && !num.includes(yr)) {
    return `${num} of ${yr}`;
  }
  return num || `Year ${yr}`;
}

function pickBusinessDetails(
  legalCase: LegalCase,
  dateIso: string,
  hearingsByCase: Map<string, HearingEntry[]>
): string {
  const list = hearingsByCase.get(legalCase.id) ?? [];
  const exact = list.find(
    (h) => h.hearingDate === dateIso && (h.proceedingSummary || h.judgeRemark)
  );
  if (exact) {
    return [exact.proceedingSummary, exact.judgeRemark]
      .filter(Boolean)
      .join(' — ');
  }
  const latest = [...list]
    .sort((a, b) => (b.hearingDate || '').localeCompare(a.hearingDate || ''))
    .find((h) => h.proceedingSummary || h.judgeRemark);
  if (latest?.proceedingSummary) {
    return latest.proceedingSummary;
  }
  if (legalCase.notesStrategy?.trim()) {
    return legalCase.notesStrategy.trim();
  }
  return legalCase.caseStage || '—';
}

export interface DiaryPdfOptions {
  dateIso: string;
  cases: LegalCase[];
  hearings: HearingEntry[];
  advocateName: string;
}

/**
 * Generates and triggers download of a formatted PDF court diary matching:
 * - Solid orange-amber title banner
 * - Royal blue court establishment header
 * - Light periwinkle sub-court / designation header
 * - Bordered 3-column table: S. No. | Case No. & Parties | Business Details
 * - Left/right muted footer line
 */
export function downloadDailyDiaryPdf({
  dateIso,
  cases,
  hearings,
  advocateName,
}: DiaryPdfOptions): { count: number; fileName: string } {
  const dayCases = getDailyCasesForDate(dateIso, cases);
  const hearingsByCase = new Map<string, HearingEntry[]>();
  for (const h of hearings) {
    const arr = hearingsByCase.get(h.caseId) ?? [];
    arr.push(h);
    hearingsByCase.set(h.caseId, arr);
  }

  const displayDate = formatDiaryLongDate(dateIso);
  const cleanName = advocateName.trim() || 'Advocate';
  const generatedDate = formatDiaryLongDate(
    new Date().toISOString().slice(0, 10)
  );
  const fileName = `My_Court_Diary_-_${formatDiaryFileDate(dateIso)}.pdf`;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const usableWidth = pageWidth - marginX * 2;
  let cursorY = 14;

  // Title banner (Orange/Amber with crisp dark border)
  const titleHeight = 11;
  doc.setFillColor(245, 166, 35); // #F5A623
  doc.setDrawColor(17, 24, 39); // #111827
  doc.setLineWidth(0.35);
  doc.rect(marginX, cursorY, usableWidth, titleHeight, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(17, 24, 39);
  doc.text(
    `${cleanName} - My Court Diary - ${displayDate}`,
    pageWidth / 2,
    cursorY + titleHeight / 2 + 1.4,
    { align: 'center' }
  );

  cursorY += titleHeight + 0.2;

  // Group cases by Court Establishment -> Sub-court/Designation
  const grouped = new Map<string, Map<string, LegalCase[]>>();
  for (const c of dayCases) {
    const courtKey = c.courtName?.trim() || 'Court';
    const roomKey = c.courtroomNumber?.trim() || c.caseType || 'General';
    if (!grouped.has(courtKey)) grouped.set(courtKey, new Map());
    const subMap = grouped.get(courtKey)!;
    if (!subMap.has(roomKey)) subMap.set(roomKey, []);
    subMap.get(roomKey)!.push(c);
  }

  const colSNo = 18;
  const colCase = 64;
  const colBusiness = usableWidth - colSNo - colCase;

  const drawFooter = (yPos: number) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text(`Generated on ${generatedDate}`, marginX, yPos);
    doc.text(
      'Business details auto-fetch from eCourts where available',
      pageWidth - marginX,
      yPos,
      { align: 'right' }
    );
  };

  if (dayCases.length === 0) {
    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      head: [['S. No.', 'Case No. & Parties', 'Business Details']],
      body: [
        [
          '-',
          'No cases scheduled',
          `No court hearings found for ${displayDate}.`,
        ],
      ],
      styles: {
        font: 'helvetica',
        fontSize: 9,
        textColor: [31, 41, 55],
        lineColor: [75, 85, 99],
        lineWidth: 0.2,
        cellPadding: 3,
      },
      headStyles: {
        fillColor: [241, 243, 245],
        textColor: [17, 24, 39],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { cellWidth: colSNo, halign: 'center' },
        1: { cellWidth: colCase },
        2: { cellWidth: colBusiness },
      },
    });
    const lastY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY ?? cursorY + 24;
    drawFooter(Math.min(lastY + 6, doc.internal.pageSize.getHeight() - 10));
    doc.save(fileName);
    return { count: 0, fileName };
  }

  let firstBlock = true;
  for (const [courtName, subMap] of grouped.entries()) {
    const bodyRows: RowInput[] = [];
    const rowMeta: Array<{
      type: 'court' | 'subcourt' | 'colhead' | 'case';
      caseNoLine?: string;
      partiesLine?: string;
    }> = [];

    // Royal blue Court Establishment banner row
    bodyRows.push([
      {
        content: courtName,
        colSpan: 3,
        styles: {
          fillColor: [29, 59, 158], // #1D3B9E
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 10.5,
          halign: 'center',
          cellPadding: { top: 2.8, bottom: 2.8, left: 3, right: 3 },
        },
      },
    ]);
    rowMeta.push({ type: 'court' });

    for (const [subCourt, list] of subMap.entries()) {
      // Light periwinkle sub-court / designation row
      bodyRows.push([
        {
          content: subCourt,
          colSpan: 3,
          styles: {
            fillColor: [220, 228, 247], // #DCE4F7
            textColor: [17, 24, 39],
            fontStyle: 'bold',
            fontSize: 9.5,
            halign: 'center',
            cellPadding: { top: 2.2, bottom: 2.2, left: 3, right: 3 },
          },
        },
      ]);
      rowMeta.push({ type: 'subcourt' });

      // Column headers
      bodyRows.push([
        {
          content: 'S. No.',
          styles: {
            fillColor: [241, 243, 245],
            textColor: [17, 24, 39],
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'center',
          },
        },
        {
          content: 'Case No. & Parties',
          styles: {
            fillColor: [241, 243, 245],
            textColor: [17, 24, 39],
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'center',
          },
        },
        {
          content: 'Business Details',
          styles: {
            fillColor: [241, 243, 245],
            textColor: [17, 24, 39],
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'center',
          },
        },
      ]);
      rowMeta.push({ type: 'colhead' });

      list.forEach((legalCase, idx) => {
        const caseNoLine = formatCaseNoLine(legalCase);
        const partiesLine = (legalCase.caseTitle || legalCase.clientName || '')
          .trim();
        const businessText = pickBusinessDetails(
          legalCase,
          dateIso,
          hearingsByCase
        );

        bodyRows.push([
          {
            content: String(idx + 1),
            styles: {
              halign: 'center',
              valign: 'middle',
              fontSize: 9,
              textColor: [31, 41, 55],
            },
          },
          {
            content: `${caseNoLine}\n${partiesLine}`,
            styles: {
              valign: 'middle',
              fontSize: 8.8,
              textColor: [31, 41, 55],
              cellPadding: { top: 2.8, bottom: 2.8, left: 2.8, right: 2.8 },
            },
          },
          {
            content: businessText,
            styles: {
              valign: 'middle',
              fontSize: 8.8,
              textColor: [31, 41, 55],
              cellPadding: { top: 2.8, bottom: 2.8, left: 2.8, right: 2.8 },
            },
          },
        ]);
        rowMeta.push({ type: 'case', caseNoLine, partiesLine });
      });
    }

    autoTable(doc, {
      startY: firstBlock ? cursorY : cursorY + 4,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      body: bodyRows,
      styles: {
        font: 'helvetica',
        lineColor: [75, 85, 99],
        lineWidth: 0.22,
        overflow: 'linebreak',
      },
      columnStyles: {
        0: { cellWidth: colSNo },
        1: { cellWidth: colCase },
        2: { cellWidth: colBusiness },
      },
      willDrawCell: (data) => {
        if (data.section === 'body' && data.column.index === 1) {
          const meta = rowMeta[data.row.index];
          if (meta?.type === 'case') {
            // Suppress default text so didDrawCell can render bold case no + normal parties
            data.cell.text = [];
          }
        }
      },
      didDrawCell: (data) => {
        if (data.section === 'body' && data.column.index === 1) {
          const meta = rowMeta[data.row.index];
          if (meta?.type === 'case') {
            const padLeft = 2.8;
            const maxW = data.cell.width - padLeft * 2;
            const x = data.cell.x + padLeft;
            const lineH = 3.9;

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.8);
            doc.setTextColor(17, 24, 39);
            const caseNoWrapped = doc.splitTextToSize(
              meta.caseNoLine ?? '',
              maxW
            ) as string[];

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.4);
            doc.setTextColor(31, 41, 55);
            const partiesWrapped = doc.splitTextToSize(
              meta.partiesLine ?? '',
              maxW
            ) as string[];

            const totalLines = caseNoWrapped.length + partiesWrapped.length;
            const blockH = totalLines * lineH;
            let textY =
              data.cell.y + (data.cell.height - blockH) / 2 + lineH * 0.72;

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.8);
            doc.setTextColor(17, 24, 39);
            for (const line of caseNoWrapped) {
              doc.text(line, x, textY);
              textY += lineH;
            }

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.4);
            doc.setTextColor(31, 41, 55);
            for (const line of partiesWrapped) {
              doc.text(line, x, textY);
              textY += lineH;
            }
          }
        }
      },
    });

    cursorY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY ?? cursorY + 30;
    firstBlock = false;
  }

  const pageHeight = doc.internal.pageSize.getHeight();
  const footerY = Math.min(cursorY + 6, pageHeight - 10);
  if (cursorY + 10 > pageHeight) {
    doc.addPage();
    drawFooter(16);
  } else {
    drawFooter(footerY);
  }

  doc.save(fileName);
  return { count: dayCases.length, fileName };
}
