"use client";

import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Tooltip } from "recharts";
import { AnalysisResponse, KNOWN_AGENT_LABELS } from "@/types/agent";
import { ChartContainer, ChartTooltip, EmptyChartState } from "./ChartContainer";

const MIN_AGENTS_FOR_RADAR = 3;

export function AgentRadarChart({ analysis }: { analysis: AnalysisResponse }) {
  const data = Object.entries(analysis)
    .filter(([name]) => name !== "fusion")
    .map(([id, r]) => ({
      label: KNOWN_AGENT_LABELS[id]?.replace(" Agent", "") ?? id,
      confidence: r.confidence,
    }));

  // A radar chart with 1-2 axes is just a line and is actively misleading
  // about "shape" — fall back to an honest empty state rather than render
  // a degenerate radar. Today's backend (2 verified agents) hits this case.
  if (data.length < MIN_AGENTS_FOR_RADAR) {
    return (
      <ChartContainer
        title="Evidence shape across agents"
        height={200}
        empty={
          <EmptyChartState
            message={`Needs ${MIN_AGENTS_FOR_RADAR}+ agents to be meaningful — only ${data.length} reported here.`}
          />
        }
      />
    );
  }

  return (
    <ChartContainer
      title="Evidence shape across agents"
      caption="How far each axis extends is that agent's confidence, regardless of its prediction direction."
    >
      <RadarChart data={data} outerRadius="75%">
        <PolarGrid stroke="#242A38" />
        <PolarAngleAxis dataKey="label" tick={{ fill: "#8A94A6", fontSize: 10, fontFamily: "monospace" }} />
        <PolarRadiusAxis domain={[0, 1]} tick={false} axisLine={false} />
        <Tooltip content={<ChartTooltip />} />
        <Radar dataKey="confidence" name="confidence" stroke="#4FD1E8" fill="#4FD1E8" fillOpacity={0.25} />
      </RadarChart>
    </ChartContainer>
  );
}
