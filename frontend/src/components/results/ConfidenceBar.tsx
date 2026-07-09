import { cn } from "@/lib/utils";

interface ConfidenceBarProps {
  /** 0.0–1.0 */
  confidence: number;
  label?: string;
  size?: "sm" | "md";
  className?: string;
}

/**
 * The one recurring signature visual (see docs/DESIGN.md): confidence is
 * always shown as a position on the cold→mid→hot spectrum gradient, never
 * a plain percentage-only progress bar. A vertical marker on a fixed
 * gradient track reads more like an instrument readout than a generic
 * loading bar, which is the point.
 */
export function ConfidenceBar({ confidence, label, size = "md", className }: ConfidenceBarProps) {
  const pct = Math.round(Math.min(Math.max(confidence, 0), 1) * 100);
  const height = size === "sm" ? "h-1.5" : "h-2.5";

  return (
    <div className={cn("w-full", className)}>
      {label && (
        <div className="mb-1 flex items-center justify-between font-mono text-[11px] text-text-tertiary">
          <span>{label}</span>
          <span className="text-text-secondary">{pct}%</span>
        </div>
      )}
      <div className={cn("relative w-full overflow-hidden rounded-full bg-bg-raised", height)}>
        <div className="absolute inset-0 bg-spectrum-gradient opacity-25" />
        <div
          className="absolute inset-y-0 left-0 bg-spectrum-gradient"
          style={{ width: `${pct}%` }}
        />
        <div
          className="absolute inset-y-0 w-0.5 bg-text-primary shadow-[0_0_4px_rgba(255,255,255,0.6)]"
          style={{ left: `${pct}%` }}
        />
      </div>
    </div>
  );
}
