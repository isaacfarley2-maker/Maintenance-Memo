import jsPDF from "jspdf";
import QRCode from "qrcode";
import type { MemoResponse } from "@/lib/api";

const NAVY_R = 30, NAVY_G = 42, NAVY_B = 68;
const DARK_R = 32, DARK_G = 40, DARK_B = 55;
const GRAY_R = 100, GRAY_G = 112, GRAY_B = 130;
const LGRAY_R = 243, LGRAY_G = 244, LGRAY_B = 246;
const WHITE_R = 255, WHITE_G = 255, WHITE_B = 255;
const GREEN_R = 6, GREEN_G = 78, GREEN_B = 59;  // emerald-900 #064e3b
const YELLOW_R = 133, YELLOW_G = 77, YELLOW_B = 14;
const RED_R = 153, RED_G = 27, RED_B = 27;

const PAGE_W = 215.9;
const PAGE_H = 279.4;
const M = 14;
const CONTENT_W = PAGE_W - M * 2;

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

function statusColor(status: string): [number, number, number] {
  switch (status) {
    case "Complete": return [GREEN_R, GREEN_G, GREEN_B];
    case "Partial": return [YELLOW_R, YELLOW_G, YELLOW_B];
    case "Skipped": return [RED_R, RED_G, RED_B];
    default: return [GRAY_R, GRAY_G, GRAY_B];
  }
}

function courseStatusColor(status: string): [number, number, number] {
  switch (status) {
    case "All systems normal": return [GREEN_R, GREEN_G, GREEN_B];
    case "Minor issue": return [YELLOW_R, YELLOW_G, YELLOW_B];
    case "Major issue": return [RED_R, RED_G, RED_B];
    default: return [GRAY_R, GRAY_G, GRAY_B];
  }
}

function drawDivider(doc: jsPDF, y: number): void {
  doc.setDrawColor(210, 215, 220);
  doc.setLineWidth(0.3);
  doc.line(M, y, PAGE_W - M, y);
}

function sectionLabel(doc: jsPDF, text: string, y: number): number {
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(GRAY_R, GRAY_G, GRAY_B);
  doc.text(text.toUpperCase(), M, y);
  doc.setDrawColor(GRAY_R, GRAY_G, GRAY_B);
  doc.setLineWidth(0.3);
  doc.line(M + doc.getTextWidth(text.toUpperCase()) + 2, y - 0.5, PAGE_W - M, y - 0.5);
  return y + 5;
}

function labeledRow(doc: jsPDF, label: string, value: string, y: number): number {
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(DARK_R, DARK_G, DARK_B);
  doc.text(label, M, y);
  doc.setFont("helvetica", "normal");
  const labelW = 38;
  const lines = doc.splitTextToSize(value, CONTENT_W - labelW);
  doc.text(lines, M + labelW, y);
  return y + (lines.length * 4.5);
}

export async function generateMemoPDF(memo: MemoResponse, publicUrl: string): Promise<Blob> {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "letter" });

  // ── HEADER BAR ──
  doc.setFillColor(NAVY_R, NAVY_G, NAVY_B);
  doc.rect(0, 0, PAGE_W, 24, "F");

  doc.setTextColor(WHITE_R, WHITE_G, WHITE_B);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Bloomingdale Golf Club", M, 10);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("Daily Work Memo", M, 16.5);

  // Date top-right
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(formatDate(memo.date), PAGE_W - M, 11, { align: "right" });

  let y = 30;

  // ── SUBTITLE ──
  doc.setTextColor(GRAY_R, GRAY_G, GRAY_B);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  const subtitle = [memo.dayType, `Crew: ${memo.crewCount}`, memo.courseStatus].join("   ·   ");
  doc.text(subtitle, M, y);
  y += 6;
  drawDivider(doc, y);
  y += 6;

  // ── SNAPSHOT ──
  y = sectionLabel(doc, "Snapshot", y);

  if (memo.overallUpdate) {
    y = labeledRow(doc, "Update", memo.overallUpdate, y);
    y += 1;
  }

  // Flags
  if (memo.quickFlags.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(DARK_R, DARK_G, DARK_B);
    doc.text("Flags", M, y);
    let fx = M + 38;
    memo.quickFlags.forEach((flag) => {
      const fw = doc.getTextWidth(flag) + 4;
      if (fx + fw > PAGE_W - M) { fx = M + 38; y += 5; }
      doc.setFillColor(230, 233, 240);
      doc.roundedRect(fx - 1.5, y - 3.5, fw + 1, 5, 1, 1, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(NAVY_R, NAVY_G, NAVY_B);
      doc.text(flag, fx, y);
      fx += fw + 3;
    });
    y += 6;
  }

  if (memo.paulFollowUp) {
    y = labeledRow(doc, "Paul Follow-up", memo.paulFollowUp, y);
    y += 1;
  }
  if (memo.tomorrowCarryover) {
    y = labeledRow(doc, "Tomorrow", memo.tomorrowCarryover, y);
    y += 1;
  }

  y += 3;
  drawDivider(doc, y);
  y += 6;

  // ── WORK BY AREA ──
  y = sectionLabel(doc, "Work By Area", y);

  const AREAS: Array<{ key: keyof MemoResponse; label: string }> = [
    { key: "dailySetup", label: "Daily Setup" },
    { key: "greens", label: "Greens" },
    { key: "teesApproaches", label: "Tees / Approaches" },
    { key: "fairwaysRough", label: "Fairways / Rough" },
    { key: "bunkers", label: "Bunkers" },
    { key: "irrigation", label: "Irrigation" },
    { key: "shopEquipment", label: "Shop / Equipment" },
    { key: "projectsAdmin", label: "Projects / Admin / Safety" },
  ];

  for (const { key, label } of AREAS) {
    const area = memo[key] as { status: string; mainWork: string; otherWork: string[]; skipReason: string };
    if (!area || area.status === "N/A") continue;

    // Check page overflow
    if (y > PAGE_H - 40) {
      doc.addPage();
      y = 16;
    }

    const [sR, sG, sB] = statusColor(area.status);

    // Area name
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(DARK_R, DARK_G, DARK_B);
    doc.text(label, M, y);

    // Status pill (right side)
    const pillText = area.status.toUpperCase();
    const pillW = doc.getTextWidth(pillText) + 5;
    doc.setFillColor(sR, sG, sB);
    doc.roundedRect(PAGE_W - M - pillW, y - 3.5, pillW, 5, 1.5, 1.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(WHITE_R, WHITE_G, WHITE_B);
    doc.text(pillText, PAGE_W - M - pillW / 2, y - 0.5, { align: "center" });

    y += 4.5;

    // Main work
    if (area.mainWork) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(DARK_R, DARK_G, DARK_B);
      doc.text(`Main: ${area.mainWork}`, M + 4, y);
      y += 4;
    }

    // Other work
    if (area.otherWork && area.otherWork.length > 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(GRAY_R, GRAY_G, GRAY_B);
      const otherStr = area.otherWork.join("  \u00b7  ");
      const lines = doc.splitTextToSize(`Also: ${otherStr}`, CONTENT_W - 4);
      doc.text(lines, M + 4, y);
      y += lines.length * 3.8;
    }

    // No work details selected — show subtle note for Complete/Partial
    if (!area.mainWork && (!area.otherWork || area.otherWork.length === 0) && (area.status === "Complete" || area.status === "Partial")) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7.5);
      doc.setTextColor(GRAY_R, GRAY_G, GRAY_B);
      doc.text("Routine completed", M + 4, y);
      y += 4;
    }

    // Skip reason
    if (area.skipReason && (area.status === "Partial" || area.status === "Skipped")) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7.5);
      doc.setTextColor(GRAY_R + 20, GRAY_G + 20, GRAY_B + 20);
      const lines = doc.splitTextToSize(area.skipReason, CONTENT_W - 4);
      doc.text(lines, M + 4, y);
      y += lines.length * 3.8;
    }

    y += 3;
    doc.setDrawColor(225, 228, 232);
    doc.setLineWidth(0.2);
    doc.line(M, y, PAGE_W - M, y);
    y += 4;
  }

  // ── PAUL CALLOUT BOX ──
  if (memo.paulNote) {
    if (y > PAGE_H - 50) { doc.addPage(); y = 16; }
    y += 3;

    const noteLines = doc.splitTextToSize(memo.paulNote, CONTENT_W - 8);
    const boxH = 10 + noteLines.length * 4.5;

    doc.setFillColor(LGRAY_R, LGRAY_G, LGRAY_B);
    doc.setDrawColor(NAVY_R, NAVY_G, NAVY_B);
    doc.setLineWidth(0.4);
    doc.roundedRect(M, y, CONTENT_W, boxH, 2, 2, "FD");

    doc.setFillColor(NAVY_R, NAVY_G, NAVY_B);
    doc.roundedRect(M, y, CONTENT_W, 6.5, 2, 2, "F");
    doc.rect(M, y + 3, CONTENT_W, 3.5, "F"); // square bottom of top bar

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(WHITE_R, WHITE_G, WHITE_B);
    doc.text("WHAT PAUL NEEDS TO KNOW", M + 4, y + 4.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(DARK_R, DARK_G, DARK_B);
    doc.text(noteLines, M + 4, y + 11);

    y += boxH + 6;
  }

  // ── FOOTER ──
  const QR_SIZE = 22; // mm
  const footerY = PAGE_H - QR_SIZE - 8;
  drawDivider(doc, footerY - 3);

  // QR code — generated as PNG data URL, embedded in PDF right side
  const qrDataUrl = await QRCode.toDataURL(publicUrl, {
    width: 200,
    margin: 1,
    color: { dark: "#1e2a44", light: "#ffffff" },
  });
  doc.addImage(qrDataUrl, "PNG", PAGE_W - M - QR_SIZE, footerY, QR_SIZE, QR_SIZE);

  // "Scan to reply" label under QR
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.setTextColor(GRAY_R, GRAY_G, GRAY_B);
  doc.text("Scan to reply", PAGE_W - M - QR_SIZE / 2, footerY + QR_SIZE + 3, { align: "center" });

  // Left side: label + URL text
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(DARK_R, DARK_G, DARK_B);
  doc.text("Reply with comments:", M, footerY + 5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(NAVY_R, NAVY_G, NAVY_B);
  const urlLines = doc.splitTextToSize(publicUrl, PAGE_W - M * 2 - QR_SIZE - 6);
  doc.text(urlLines, M, footerY + 10);

  // Generated timestamp bottom-left
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(GRAY_R, GRAY_G, GRAY_B);
  doc.text(`Generated ${new Date().toLocaleString()}`, M, footerY + QR_SIZE + 3);

  return doc.output("blob");
}

export function memoFileName(date: string): string {
  return `${date}_Bloomingdale_Daily_Memo.pdf`;
}
