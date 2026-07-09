"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from "recharts";
import { AnalysisResponse, KNOWN_AGENT_LABELS } from "@/types/agent";
import { AGENT_ROSTER } from "@/data/agents";
import { ChartContainer, ChartTooltip, EmptyChartState } from "./ChartContainer";

/**
 * Plots confidence in pipeline order (roster order, not response key
 * order) rather than sorted by value — the bar chart already shows ranked
 * comparison. This view is for spotting whether agents broadly agree or
 * whether confidence swings wildly as different artifact types get
 * checked, which is a different question than "who's most confident."
 */
export function ConfidenceTimelineChart({ analysis }: { analysis: AnalysisResponse }) {
  const data = AGENT_ROSTER.filter((a) => analysis[a.id]).map((a) => ({
    label: KNOWN_AGENT_LABELS[a.id]?.replace(" Agent", "") ?? a.id,
    confidence: analysis[a.id]!.confidence,
  }));

  if (data.length < 2) {
    return (
      <ChartContainer
        title="Confidence across the pipeline"
        height={200}
        empty={<EmptyChartState message="Needs 2+ agents to show a trend." />}
      />
    );
  }

  return (
    <ChartContainer
      title="Confidence across the pipeline"
      caption="Order follows the pipeline sequence, not ranked by value — for spotting agreement or swings between agents."
    >
      <LineChart data={data} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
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
        <ReferenceLine y={0.5} stroke="#242A38" strokeDasharray="4 4" />
        <Tooltip content={<ChartTooltip />} />
        <Line
          type="monotone"
          dataKey="confidence"
          name="confidence"
          stroke="#A78BFA"
          strokeWidth={2}
          dot={{ fill: "#A78BFA", r: 3 }}
        />
      </LineChart>
    </ChartContainer>
  );
}
