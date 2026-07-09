import { AnalysisResponse } from "@/types/agent";
import { OverallVerdict } from "./analysis";
import { buildTextReport, reportFilename } from "./report";

const PAGE_WIDTH = 210; // A4 mm
const MARGIN = 18;
const MAX_LINE_WIDTH = PAGE_WIDTH - MARGIN * 2;
const LINE_HEIGHT = 5.2;
const PAGE_BOTTOM = 280;

/**
 * Deliberately a simple text-flow PDF, not a rasterized screenshot of the
 * UI (html2canvas-style). A screenshot would bake in whatever viewport
 * size/scroll state the browser happened to be at and produce a blurry,
 * non-selectable, non-searchable PDF — a text PDF stays crisp, searchable,
 * and identical regardless of screen size.
 *
 * Genuinely built from buildTextReport's output (not a separately
 * hand-written duplicate) — the header line gets slightly different
 * styling for readability, everything else is the exact same text
 * "Copy Report" produces, so the two can't drift apart.
 */
export async function generatePdfReport(analysis: AnalysisResponse, verdict: OverallVerdict, jobId: string) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const lines = buildTextReport(analysis, verdict, jobId).split("\n");

  let y = MARGIN;
  const advance = () => {
    y += LINE_HEIGHT;
    if (y > PAGE_BOTTOM) {
      doc.addPage();
      y = MARGIN;
    }
  };

  lines.forEach((line, i) => {
    const isHeader = i === 0;
    const isDivider = line.startsWith("---") || line.startsWith("===");
    doc.setFont("courier", isHeader ? "bold" : "normal");
    doc.setFontSize(isHeader ? 13 : 9);
    if (isDivider) {
      doc.setDrawColor(200);
      doc.line(MARGIN, y - 2, PAGE_WIDTH - MARGIN, y - 2);
      return;
    }
    if (line.trim() === "") {
      advance();
      return;
    }
    const wrapped: string[] = doc.splitTextToSize(line, MAX_LINE_WIDTH);
    wrapped.forEach((w) => {
      doc.text(w, MARGIN, y);
      advance();
    });
  });

  doc.save(reportFilename(jobId, "pdf"));
}
