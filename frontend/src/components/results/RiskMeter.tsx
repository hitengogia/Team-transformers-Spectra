"use client";

import { motion } from "framer-motion";
import { RiskBand } from "@/lib/analysis";
import { cn } from "@/lib/utils";

const BANDS: { id: RiskBand; label: string }[] = [
  { id: "low", label: "Low" },
  { id: "moderate", label: "Moderate" },
  { id: "high", label: "High" },
  { id: "critical", label: "Critical" },
];

const BAND_COLOR: Record<RiskBand, string> = {
  low: "bg-signal-real",
  moderate: "bg-spectrum-mid",
  high: "bg-spectrum-hot",
  critical: "bg-signal-fake",
};

const BAND_POSITION: Record<RiskBand, number> = { low: 12.5, moderate: 37.5, high: 62.5, critical: 87.5 };

/**
 * Answers "how much should this concern you," not "what's the confidence
 * number" — that's ConfidenceGauge's job. A "real" verdict and a "fake"
 * verdict at the same confidence land in different bands here (see
 * lib/analysis.ts:deriveRiskBand), which is the point of having both.
 */
export function RiskMeter({ band }: { band: RiskBand }) {
  return (
    <div className="w-full">
      <div className="flex h-2 overflow-hidden rounded-full">
        {BANDS.map((b) => (
          <div key={b.id} className={cn("flex-1", BAND_COLOR[b.id], "opacity-25")} />
        ))}
      </div>
      <div className="relative mt-1 h-4">
        <motion.div
          className="absolute -top-3 flex -translate-x-1/2 flex-col items-center"
          initial={{ left: "12.5%" }}
          animate={{ left: `${BAND_POSITION[band]}%` }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className={cn("h-2.5 w-2.5 rotate-45", BAND_COLOR[band])} />
        </motion.div>
      </div>
      <div className="mt-1 flex justify-between font-mono text-[10px] uppercase tracking-wide text-text-tertiary">
        {BANDS.map((b) => (
          <span key={b.id} className={b.id === band ? "text-text-primary" : undefined}>
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}
