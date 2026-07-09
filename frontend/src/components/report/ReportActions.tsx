"use client";

import { useState } from "react";
import { Download, FileText, Copy, Share2, Check, Loader2 } from "lucide-react";
import { AnalysisResponse } from "@/types/agent";
import { OverallVerdict } from "@/lib/analysis";
import { buildJsonReport, buildTextReport, downloadBlob, reportFilename } from "@/lib/report";
import { Button } from "@/components/ui/Button";

interface ReportActionsProps {
  analysis: AnalysisResponse;
  verdict: OverallVerdict;
  jobId: string;
}

type FeedbackState = null | "copied" | "shared" | "share-unsupported" | "pdf-generating" | "error";

export function ReportActions({ analysis, verdict, jobId }: ReportActionsProps) {
  const [feedback, setFeedback] = useState<FeedbackState>(null);

  const flash = (state: FeedbackState, ms = 2000) => {
    setFeedback(state);
    if (state !== "pdf-generating") setTimeout(() => setFeedback(null), ms);
  };

  function handleDownloadJson() {
    downloadBlob(new Blob([buildJsonReport(analysis)], { type: "application/json" }), reportFilename(jobId, "json"));
  }

  async function handleDownloadPdf() {
    flash("pdf-generating", 0);
    try {
      const { generatePdfReport } = await import("@/lib/reportPdf");
      await generatePdfReport(analysis, verdict, jobId);
      setFeedback(null);
    } catch {
      flash("error");
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildTextReport(analysis, verdict, jobId));
      flash("copied");
    } catch {
      flash("error"); // clipboard failures are rare and share the same generic messaging
    }
  }

  async function handleShare() {
    const text = buildTextReport(analysis, verdict, jobId);
    if (navigator.share) {
      try {
        await navigator.share({ title: "Spectra Investigation Report", text });
        flash("shared");
      } catch {
        // User cancelled the share sheet — not an error, say nothing.
      }
      return;
    }
    // No Web Share API (most desktop browsers) — fall back to clipboard
    // rather than silently doing nothing.
    try {
      await navigator.clipboard.writeText(text);
      flash("share-unsupported");
    } catch {
      flash("error");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" size="sm" onClick={handleDownloadJson}>
        <Download size={14} /> JSON
      </Button>
      <Button variant="secondary" size="sm" onClick={handleDownloadPdf} disabled={feedback === "pdf-generating"}>
        {feedback === "pdf-generating" ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}
        PDF
      </Button>
      <Button variant="secondary" size="sm" onClick={handleCopy}>
        {feedback === "copied" ? <Check size={14} className="text-signal-real" /> : <Copy size={14} />}
        Copy report
      </Button>
      <Button variant="secondary" size="sm" onClick={handleShare}>
        <Share2 size={14} />
        Share
      </Button>

      {feedback && (
        <span className="font-mono text-[11px] text-text-tertiary">
          {feedback === "copied" && "Copied to clipboard."}
          {feedback === "shared" && "Shared."}
          {feedback === "share-unsupported" && "Sharing isn't supported here — copied to clipboard instead."}
          {feedback === "error" && "Something went wrong — try again."}
        </span>
      )}
    </div>
  );
}
