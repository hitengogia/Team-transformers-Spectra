"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Dropzone } from "@/components/upload/Dropzone";
import { ImagePreview } from "@/components/upload/ImagePreview";
import { Button } from "@/components/ui/Button";
import { VerdictBadge } from "@/components/results/VerdictBadge";
import { useAnalysis } from "@/hooks/useAnalysis";
import { usePasteImage } from "@/hooks/usePasteImage";
import { AnalysisProgress } from "@/components/analysis/AnalysisProgress";
import { deriveOverallVerdict } from "@/lib/analysis";

export default function DashboardPage() {
  const [file, setFile] = useState<File | null>(null);
  const [rejectionMessage, setRejectionMessage] = useState<string | null>(null);
  const { job, uploadProgress, start, cancel, reset } = useAnalysis();

  const handleFile = useCallback((f: File) => {
    setRejectionMessage(null);
    setFile(f);
  }, []);

  const isBusy = job.status === "uploading" || job.status === "analyzing";
  const doneVerdict = job.status === "done" && job.result ? deriveOverallVerdict(job.result) : null;

  usePasteImage(handleFile, !file && !isBusy);

  function handleRemove() {
    setFile(null);
    reset();
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-widest text-text-tertiary">Investigation dashboard</p>
      <h1 className="mt-2 font-display text-3xl text-text-primary">Upload an image</h1>
      <p className="mt-2 text-text-secondary">
        Every forensic agent analyzes it independently. You'll see each one's evidence, not just
        a final score.
      </p>

      <div className="mt-8">
        {!file ? (
          <Dropzone onFile={handleFile} onRejected={setRejectionMessage} />
        ) : (
          <ImagePreview file={file} onRemove={isBusy ? undefined : handleRemove} removable={!isBusy} />
        )}
      </div>

      {rejectionMessage && (
        <div className="mt-3 flex items-center gap-2 rounded-sm border border-signal-fake/30 bg-signal-fake/5 px-3 py-2 text-sm text-signal-fake">
          <AlertTriangle size={14} />
          {rejectionMessage}
        </div>
      )}

      {file && job.status === "idle" && (
        <div className="mt-4 flex justify-end">
          <Button onClick={() => start(file)}>Analyze</Button>
        </div>
      )}

      {isBusy && <AnalysisProgress job={job} uploadProgress={uploadProgress} onCancel={cancel} />}

      {job.status === "error" && (
        <div className="mt-4 flex items-start justify-between gap-3 rounded-sm border border-signal-fake/30 bg-signal-fake/5 p-4">
          <div>
            <p className="text-sm text-signal-fake">{job.error?.message ?? "Analysis failed."}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => file && start(file)}>
            Retry
          </Button>
        </div>
      )}

      {job.status === "done" && job.result && (
        <div className="mt-4 space-y-4 rounded-sm border border-border-hairline bg-bg-panel p-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] uppercase tracking-widest text-text-tertiary">
              Analysis complete — {Object.keys(job.result).length} agent(s) reported
            </p>
            {doneVerdict && <VerdictBadge prediction={doneVerdict.prediction} />}
          </div>
          <Link
            href="/results/live"
            className="inline-block rounded-sm font-mono text-xs uppercase tracking-wide text-spectrum-cold hover:text-spectrum-mid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-spectrum-cold focus-visible:ring-offset-2 focus-visible:ring-offset-bg-panel"
          >
            View full evidence report →
          </Link>
        </div>
      )}
    </main>
  );
}
