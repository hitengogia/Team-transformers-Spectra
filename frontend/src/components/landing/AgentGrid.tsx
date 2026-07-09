"use client";

import { motion } from "framer-motion";
import { AGENT_ROSTER, STATUS_LABEL } from "@/data/agents";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

const statusVariant: Record<string, "real" | "info" | "neutral"> = {
  working: "real",
  in_development: "info",
  not_started: "neutral",
  installed_not_wired: "neutral",
};

export function AgentGrid() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {AGENT_ROSTER.map((agent, i) => (
        <motion.div
          key={agent.id}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5, delay: i * 0.06 }}
          className={cn("evidence-tag rounded-sm border border-border-hairline bg-bg-panel p-4")}
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-base text-text-primary">{agent.name}</h3>
            <Badge variant={statusVariant[agent.status]}>{STATUS_LABEL[agent.status]}</Badge>
          </div>
          <p className="mt-1 font-mono text-[11px] text-text-tertiary">{agent.method}</p>
          <p className="mt-3 text-sm leading-relaxed text-text-secondary">{agent.purpose}</p>
        </motion.div>
      ))}
    </div>
  );
}
