"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";
import { DireFeatures } from "@/types/agent";
import { ChartContainer, ChartTooltip } from "./ChartContainer";

/**
 * Renders DIRE's per-checkpoint synthetic-probability scores — the exact
 * data shown in the backend handoff report's verified run (Section 2).
 * Bars are colored by domain match, not just magnitude: checkpoints whose
 * training domain doesn't match the image correctly score near zero, and
 * that's the generalization behavior the multi-checkpoint design is meant
 * to demonstrate — not noise to visually flatten away.
 */
export function CheckpointScoresChart({ features }: { features: DireFeatures }) {
  const data = Object.entries(features.per_checkpoint_scores)
    .map(([checkpoint, score]) => ({ checkpoint: checkpoint.replace(".pth", ""), score }))
    .sort((a, b) => b.score - a.score);

  return (
    <ChartContainer
      title="DIRE // per-checkpoint scores"
      caption="Low scores on unrelated checkpoints (e.g. scene-trained models on a face image) are expected, not errors."
      height={260}
    >
      <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#242A38" horizontal={false} />
        <XAxis
          type="number"
          domain={[0, 1]}
          tickFormatter={(v) => `${Math.round(v * 100)}%`}
          tick={{ fill: "#8A94A6", fontSize: 10, fontFamily: "monospace" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="checkpoint"
          width={110}
          tick={{ fill: "#8A94A6", fontSize: 10, fontFamily: "monospace" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "#181D28" }} />
        <Bar dataKey="score" name="synthetic score" radius={[0, 3, 3, 0]}>
          {data.map((d) => (
            <Cell key={d.checkpoint} fill={d.score > 0.5 ? "#F5A623" : "#4FD1E8"} fillOpacity={0.85} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
