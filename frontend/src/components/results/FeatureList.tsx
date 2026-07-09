import { AgentFeatures, isDireFeatures } from "@/types/agent";
import { ConfidenceBar } from "./ConfidenceBar";

/**
 * Renders whatever `features` an agent returned. Known shapes (currently
 * just DIRE's per-checkpoint scores) get a purpose-built view; anything
 * else falls back to a generic key/value list — so a 6th agent with a
 * feature shape nobody's seen yet still renders something useful instead
 * of nothing.
 */
export function FeatureList({ features }: { features: AgentFeatures }) {
  if (Object.keys(features).length === 0) {
    return <p className="font-mono text-xs text-text-tertiary">No supporting feature data returned.</p>;
  }

  if (isDireFeatures(features)) {
    const scores = Object.entries(features.per_checkpoint_scores).sort((a, b) => b[1] - a[1]);
    return (
      <div className="space-y-2.5">
        {scores.map(([checkpoint, score]) => (
          <ConfidenceBar key={checkpoint} confidence={score} label={checkpoint} size="sm" />
        ))}
      </div>
    );
  }

  return (
    <dl className="space-y-1.5 font-mono text-xs">
      {Object.entries(features).map(([key, value]) => (
        <div key={key} className="flex items-baseline justify-between gap-4">
          <dt className="text-text-tertiary">{key}</dt>
          <dd className="text-text-secondary">{String(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
