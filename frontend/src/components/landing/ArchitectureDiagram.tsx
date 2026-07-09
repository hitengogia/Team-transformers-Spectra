"use client";

import { motion } from "framer-motion";
import { AGENT_ROSTER, STATUS_LABEL } from "@/data/agents";
import { cn } from "@/lib/utils";

const STATUS_DOT: Record<string, string> = {
  working: "bg-signal-real",
  in_development: "bg-spectrum-hot",
  not_started: "bg-text-tertiary",
  installed_not_wired: "bg-spectrum-mid",
};

const nodeVariants = {
  hidden: { opacity: 0, y: 12 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

function StageLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-3 font-mono text-[11px] uppercase tracking-widest text-text-tertiary">{children}</p>
  );
}

/**
 * Renders the pipeline Spectra's own docs describe: preprocessing → N
 * parallel forensic agents → evidence fusion → explainability. Reads
 * directly off AGENT_ROSTER rather than a hardcoded count of five, so this
 * doesn't quietly drift out of sync when an agent is added.
 */
export function ArchitectureDiagram() {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-[1fr_auto_2fr_auto_1fr]">
        {/* Preprocessing */}
        <motion.div
          custom={0}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
          variants={nodeVariants}
          className="flex flex-col justify-center rounded-sm border border-border-hairline bg-bg-panel p-4 text-center"
        >
          <StageLabel>01 // Input</StageLabel>
          <p className="font-display text-sm text-text-primary">Image Preprocessing</p>
        </motion.div>

        <Connector />

        {/* Parallel agents */}
        <div className="flex flex-col justify-center gap-2">
          <StageLabel>02 // Parallel Forensic Agents</StageLabel>
          {AGENT_ROSTER.map((agent, i) => (
            <motion.div
              key={agent.id}
              custom={i + 1}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-80px" }}
              variants={nodeVariants}
              className="flex items-center justify-between gap-3 rounded-sm border border-border-hairline bg-bg-panel px-3 py-2"
            >
              <span className="text-sm text-text-primary">{agent.name}</span>
              <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-text-tertiary">
                <span className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[agent.status])} />
                {STATUS_LABEL[agent.status]}
              </span>
            </motion.div>
          ))}
        </div>

        <Connector />

        {/* Fusion + explainability */}
        <div className="flex flex-col justify-center gap-3">
          <motion.div
            custom={AGENT_ROSTER.length + 1}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-80px" }}
            variants={nodeVariants}
            className="rounded-sm border border-border-hairline bg-bg-panel p-4 text-center"
          >
            <StageLabel>03 // Fusion</StageLabel>
            <p className="font-display text-sm text-text-primary">Evidence Fusion</p>
            <p className="mt-1 font-mono text-[10px] text-text-tertiary">not majority voting</p>
          </motion.div>
          <motion.div
            custom={AGENT_ROSTER.length + 2}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-80px" }}
            variants={nodeVariants}
            className="rounded-sm border border-dashed border-border-hairline bg-bg-panel/60 p-4 text-center"
          >
            <StageLabel>04 // Explainability</StageLabel>
            <p className="font-display text-sm text-text-secondary">Structured Report</p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function Connector() {
  return (
    <div className="hidden items-center justify-center md:flex" aria-hidden>
      <div className="h-px w-8 bg-spectrum-gradient opacity-40" />
    </div>
  );
}
