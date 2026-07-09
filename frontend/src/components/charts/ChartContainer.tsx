"use client";

import { ResponsiveContainer } from "recharts";
import { ReactNode } from "react";

export function ChartContainer({
  title,
  caption,
  height = 240,
  empty,
  children,
}: {
  title: string;
  caption?: string;
  height?: number;
  /** When set, renders this instead of the chart — bypasses
   * ResponsiveContainer, which requires an SVG-based chart child and will
   * mis-size a plain empty-state element passed through it. */
  empty?: ReactNode;
  children?: React.ReactElement;
}) {
  return (
    <div className="rounded-sm border border-border-hairline bg-bg-panel p-4">
      <p className="mb-3 font-mono text-[11px] uppercase tracking-widest text-text-tertiary">{title}</p>
      {empty ? (
        <div style={{ height }}>{empty}</div>
      ) : (
        children && (
          <ResponsiveContainer width="100%" height={height}>
            {children}
          </ResponsiveContainer>
        )
      )}
      {caption && !empty && <p className="mt-2 font-mono text-[10px] text-text-tertiary">{caption}</p>}
    </div>
  );
}

interface TooltipPayloadEntry {
  name?: string;
  value?: number | string;
}

/** Custom tooltip matching the design system — Recharts' default tooltip
 * ignores our theme entirely, so every chart passes this instead. */
export function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-sm border border-border-hairline bg-bg-raised px-3 py-2 shadow-lg">
      {label && <p className="mb-1 font-mono text-[10px] uppercase tracking-wide text-text-tertiary">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className="font-mono text-xs text-text-primary">
          {p.name}: <span className="text-spectrum-cold">{formatValue(p.value)}</span>
        </p>
      ))}
    </div>
  );
}

function formatValue(v: unknown): string {
  if (typeof v === "number") return v <= 1 ? `${Math.round(v * 100)}%` : String(v);
  return String(v);
}

export function EmptyChartState({ message }: { message: ReactNode }) {
  return (
    <div className="flex h-full items-center justify-center font-mono text-[11px] text-text-tertiary">
      {message}
    </div>
  );
}
