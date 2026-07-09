/**
 * Matches Spectra Backend Handoff Report, Section 3 ("Output Schema —
 * Frontend Integration Contract") exactly. Do not add fields the backend
 * doesn't emit — features/reasoning are intentionally loose (agent-specific)
 * rather than over-typed, since new agents add new feature shapes without
 * needing a schema migration here.
 */

export type Prediction = "real" | "fake";

/**
 * Per-agent supporting data. Kept as an open record — e.g. DIRE emits
 * `per_checkpoint_scores`, a future GAN agent might emit `fingerprint_map`.
 * Components that want to render a specific shape (like the DIRE checkpoint
 * bar chart) should narrow this themselves, not widen the base type.
 */
export type AgentFeatures = Record<string, unknown>;

export interface AgentResult {
  agent_name: string;
  prediction: Prediction;
  /** 0.0–1.0, probability of being synthetic. */
  confidence: number;
  /** Reserved for visual explainability. Not populated by any agent yet. */
  heatmap: string | null;
  features: AgentFeatures;
  reasoning: string;
}

/**
 * Shape of `features` for diffusion_agent_dire specifically — narrow to
 * this when you know you're rendering a DIRE card. See handoff Section 2.
 */
export interface DireFeatures extends AgentFeatures {
  per_checkpoint_scores: Record<string, number>;
}

export function isDireFeatures(features: AgentFeatures): features is DireFeatures {
  return (
    "per_checkpoint_scores" in features &&
    typeof features.per_checkpoint_scores === "object" &&
    features.per_checkpoint_scores !== null
  );
}

/**
 * Top-level POST /analyze response: a dict keyed by agent_name. Once fusion
 * exists, an additional "fusion" key appears carrying the combined verdict —
 * treat that key as optional and absent today, not as a required field with
 * a placeholder value.
 */
export type AnalysisResponse = Record<string, AgentResult> & {
  fusion?: AgentResult;
};

/** Known agent name prefixes, for icon/label lookup — not exhaustive by
 * design. Anything not in this map still renders via a generic fallback
 * (see components/AgentCard once Phase 2 lands), so a 6th agent the backend
 * adds tomorrow doesn't require a frontend change. */
export const KNOWN_AGENT_LABELS: Record<string, string> = {
  diffusion_agent_dire: "Diffusion Agent (DIRE)",
  universal_agent: "Universal Agent",
  gan_agent: "GAN Agent",
  vae_agent: "VAE Agent",
  compression_agent: "Compression Agent",
  fusion: "Fusion Verdict",
};
