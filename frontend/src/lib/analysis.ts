import { AnalysisResponse, AgentResult } from "@/types/agent";

export interface OverallVerdict extends AgentResult {
  /** True once a real fusion module exists and returned this — false means
   * this is the highest-confidence individual agent standing in, per
   * backend handoff Section 3 ("expect an additional top-level 'fusion'
   * key... design UI to show both"). Surface this distinction in the UI;
   * don't let a stand-in look like a real fused verdict. */
  isFusion: boolean;
}

export function deriveOverallVerdict(analysis: AnalysisResponse): OverallVerdict | null {
  if (analysis.fusion) {
    return { ...analysis.fusion, isFusion: true };
  }
  const agents = Object.entries(analysis)
    .filter(([name]) => name !== "fusion")
    .map(([, r]) => r);
  if (agents.length === 0) return null;
  const top = [...agents].sort((a, b) => b.confidence - a.confidence)[0];
  return { ...top, isFusion: false };
}

/** Categorical risk band for the RiskMeter — distinct from raw confidence:
 * a "fake" prediction at a given confidence reads as materially higher risk
 * than a "real" prediction at the same confidence, since the meter is
 * answering "how much should this image concern you," not just echoing
 * the number ConfidenceBar already shows. */
export type RiskBand = "low" | "moderate" | "high" | "critical";

export function deriveRiskBand(verdict: OverallVerdict): RiskBand {
  if (verdict.prediction === "real") {
    return verdict.confidence > 0.8 ? "low" : "moderate";
  }
  if (verdict.confidence > 0.85) return "critical";
  if (verdict.confidence > 0.6) return "high";
  return "moderate";
}
