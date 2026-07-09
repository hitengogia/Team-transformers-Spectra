"use client";

import { motion } from "framer-motion";
import { Check, Loader2, Circle, Minus, X } from "lucide-react";
import { StageState } from "@/hooks/usePipelineSimulation";
import { cn } from "@/lib/utils";

const ICON: Record<StageState["status"], typeof Check> = {
  done: Check,
  running: Loader2,
  queued: Circle,
  skipped: Minus,
  error: X,
};

const COLOR: Record<StageState["status"], string> = {
  done: "text-signal-real border-signal-real/40 bg-signal-real/10",
  running: "text-spectrum-cold border-spectrum-cold/40 bg-spectrum-cold/10",
  queued: "text-text-tertiary border-border-hairline bg-bg-panel",
  skipped: "text-text-tertiary border-border-hairline bg-bg-panel opacity-60",
  error: "text-signal-fake border-signal-fake/40 bg-signal-fake/10",
};

export function PipelineTimeline({ stages, preprocessing }: { stages: StageState[]; preprocessing: boolean }) {
  return (
    <div className="flex items-start gap-1 overflow-x-auto pb-2">
      <TimelineNode
        label="Preprocessing"
        status={preprocessing ? "running" : "done"}
      />
      {stages.map((stage) => (
        <TimelineNode key={stage.id} label={stage.label} status={stage.status} />
      ))}
    </div>
  );
}

function TimelineNode({ label, status }: { label: string; status: StageState["status"] }) {
  const Icon = ICON[status];
  return (
    <div className="flex min-w-[92px] flex-1 flex-col items-center gap-2">
      <motion.div
        initial={{ scale: 0.85, opacity: 0.6 }}
        animate={{ scale: status === "running" ? 1.05 : 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
        className={cn("flex h-9 w-9 items-center justify-center rounded-full border", COLOR[status])}
      >
        <Icon size={14} className={status === "running" ? "animate-spin" : undefined} />
      </motion.div>
      <p className="text-center font-mono text-[10px] leading-tight text-text-tertiary">{label}</p>
      <div className="h-0.5 w-full rounded-full bg-border-hairline">
        {status !== "queued" && (
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            style={{ transformOrigin: "left" }}
            transition={{ duration: 0.3 }}
            className={cn(
              "h-0.5 rounded-full",
              status === "done" && "bg-signal-real",
              status === "running" && "bg-spectrum-cold",
              status === "skipped" && "bg-text-tertiary",
              status === "error" && "bg-signal-fake"
            )}
          />
        )}
      </div>
    </div>
  );
}
