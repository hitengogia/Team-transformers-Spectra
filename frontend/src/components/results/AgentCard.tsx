"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { AgentResult, KNOWN_AGENT_LABELS } from "@/types/agent";
import { Card, CardHeader, CardContent } from "@/components/ui/Card";
import { VerdictBadge } from "./VerdictBadge";
import { ConfidenceBar } from "./ConfidenceBar";
import { FeatureList } from "./FeatureList";
import { Heatmap } from "./Heatmap";
import { cn } from "@/lib/utils";

interface AgentCardProps {
  result: AgentResult;
  /** Wall-clock time for this agent's run, if the caller tracked it (e.g.
   * from the analysis progress screen's timeline). Not part of the backend
   * schema — schema has no execution_time field — so this stays optional. */
  executionTimeMs?: number;
}

/**
 * Renders correctly for any agent_name/features shape — see
 * src/types/agent.ts. Never assumes one of the five known agents; falls
 * back to a readable label derived from the raw name for unknown ones.
 */
export function AgentCard({ result, executionTimeMs }: AgentCardProps) {
  const [expanded, setExpanded] = useState(false);
  const label = KNOWN_AGENT_LABELS[result.agent_name] ?? result.agent_name.replace(/_/g, " ");

  return (
    <Card tag className="relative overflow-hidden">
      {/* Left-edge spectrum accent — position on the gradient reflects this
          agent's own confidence, tying the card back to the signature
          element (see docs/DESIGN.md) without a second, separate visual. */}
      <div
        className="absolute inset-y-0 left-0 w-[3px] bg-spectrum-gradient"
        style={{ backgroundPosition: `${Math.round(result.confidence * 100)}% 0` }}
      />
      <CardHeader className="flex-col items-start gap-2 pl-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="truncate font-mono text-[11px] uppercase tracking-widest text-text-tertiary">
            {result.agent_name}
          </p>
          <h3 className="font-display text-base text-text-primary">{label}</h3>
        </div>
        <div className="flex items-center gap-2">
          {executionTimeMs !== undefined && (
            <span className="font-mono text-[11px] text-text-tertiary">{(executionTimeMs / 1000).toFixed(1)}s</span>
          )}
          <VerdictBadge prediction={result.prediction} />
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pl-3">
        <ConfidenceBar confidence={result.confidence} label="confidence" />

        <p className="text-sm leading-relaxed text-text-secondary">{result.reasoning}</p>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 rounded-sm font-mono text-[11px] uppercase tracking-wide text-spectrum-cold hover:text-spectrum-mid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-spectrum-cold focus-visible:ring-offset-2 focus-visible:ring-offset-bg-panel"
          aria-expanded={expanded}
        >
          <ChevronDown size={14} className={cn("transition-transform", expanded && "rotate-180")} />
          {expanded ? "Hide evidence" : "Show evidence"}
        </button>

        {expanded && (
          <div className="space-y-4 border-t border-border-hairline pt-3">
            <div>
              <p className="mb-2 font-mono text-[11px] uppercase tracking-wide text-text-tertiary">Features</p>
              <FeatureList features={result.features} />
            </div>
            <div>
              <p className="mb-2 font-mono text-[11px] uppercase tracking-wide text-text-tertiary">Heatmap</p>
              <Heatmap src={result.heatmap} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
