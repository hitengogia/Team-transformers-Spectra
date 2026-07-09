"use client";

import { useMemo } from "react";
import { X } from "lucide-react";
import { AnalysisJob } from "@/types/api";
import { KNOWN_AGENT_LABELS } from "@/types/agent";
import { AGENT_ROSTER } from "@/data/agents";
import { usePipelineSimulation } from "@/hooks/usePipelineSimulation";
import { useElapsedTimer, formatElapsed } from "@/hooks/useElapsedTimer";
import { PipelineTimeline } from "./PipelineTimeline";
import { LogsPanel } from "./LogsPanel";
import { ConfidenceBar } from "@/components/results/ConfidenceBar";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

interface AnalysisProgressProps {
  job: AnalysisJob;
  uploadProgress: number;
  onCancel: () => void;
}

export function AnalysisProgress({ job, uploadProgress, onCancel }: AnalysisProgressProps) {
  const isBusy = job.status === "uploading" || job.status === "analyzing";
  const agentIds = useMemo(() => AGENT_ROSTER.map((a) => a.id), []);

  const { stages, currentAgentId, logs, preprocessing } = usePipelineSimulation({
    active: job.status === "analyzing",
    agentIds,
    agentLabels: KNOWN_AGENT_LABELS,
    result: job.result,
    errored: job.status === "error",
  });

  const elapsedMs = useElapsedTimer(job.startedAt, isBusy);

  return (
    <div className="mt-4 space-y-4 rounded-sm border border-border-hairline bg-bg-panel p-4">
      <div className="flex items-center justify-between">
        <Badge variant={job.status === "uploading" ? "info" : "neutral"}>
          {job.status === "uploading" ? "Uploading" : "Analyzing"}
        </Badge>
        <span className="font-mono text-[11px] text-text-tertiary">{formatElapsed(elapsedMs)} elapsed</span>
      </div>

      {job.status === "uploading" ? (
        <ConfidenceBar confidence={uploadProgress / 100} label="upload progress" />
      ) : (
        <>
          <PipelineTimeline stages={stages} preprocessing={preprocessing} />
          <p className="font-mono text-[11px] text-text-secondary">
            {currentAgentId
              ? `Running: ${KNOWN_AGENT_LABELS[currentAgentId] ?? currentAgentId}`
              : preprocessing
                ? "Preprocessing image…"
                : "Compiling results…"}
          </p>
          <LogsPanel logs={logs} />
        </>
      )}

      <p className="font-mono text-[10px] leading-relaxed text-text-tertiary">
        The current backend returns all agent results in a single response (see backend handoff
        Section 4) — this timeline paces a plausible per-agent progression while that request is
        in flight and reconciles with the real results the instant they arrive. It's a wait
        indicator, not live per-agent telemetry.
      </p>

      <div className="flex justify-end">
        <Button variant="secondary" size="sm" onClick={onCancel}>
          <X size={14} /> Cancel
        </Button>
      </div>
    </div>
  );
}
