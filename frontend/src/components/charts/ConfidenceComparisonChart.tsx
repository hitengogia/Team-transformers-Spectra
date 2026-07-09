"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";
import { AnalysisResponse, KNOWN_AGENT_LABELS } from "@/types/agent";
import { ChartContainer, ChartTooltip } from "./ChartContainer";

const REAL = "#3DDC84";
const FAKE = "#F5484B";

export function ConfidenceComparisonChart({ analysis }: { analysis: AnalysisResponse }) {
  const data = Object.entries(analysis)
    .filter(([name]) => name !== "fusion")
    .map(([id, r]) => ({
      id,
      label: KNOWN_AGENT_LABELS[id]?.replace(" Agent", "") ?? id,
      confidence: r.confidence,
      prediction: r.prediction,
    }));

  return (
    <ChartContainer
      title="Confidence by agent"
      caption="Bar color reflects that agent's own prediction — real vs. fake, not overall risk."
    >
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#242A38" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fill: "#8A94A6", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "#242A38" }}
          tickLine={false}
        />
        <YAxis
          domain={[0, 1]}
          tickFormatter={(v) => `${Math.round(v * 100)}%`}
          tick={{ fill: "#8A94A6", fontSize: 10, fontFamily: "monospace" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "#181D28" }} />
        <Bar dataKey="confidence" name="confidence" radius={[3, 3, 0, 0]}>
          {data.map((d) => (
            <Cell key={d.id} fill={d.prediction === "fake" ? FAKE : REAL} fillOpacity={0.85} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
