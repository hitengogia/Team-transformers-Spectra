"""
evidence_fusion.py -- rule-based weighted-confidence fusion (v1 + v1.1).

Per docs/ARCHITECTURE_DECISIONS.md decision 7: fusion should weigh agents
by confidence/relevance rather than simple majority voting.

v1 (confidence-only weighting) had a confirmed real problem: on an actual
test case, a confidently-WRONG agent (universal_fake_detect, 0.15%
confidence, incorrect) outweighed a correctly-hedged agent
(auxiliary_agent, 78.5% confidence, correct) purely because it was more
extreme, not more accurate. See INTEGRATION.md for the full writeup.

v1.1 (this version) fixes that by also weighting each agent by its own
KNOWN validation accuracy, loaded from checkpoints/agent_accuracy.json
(produced by scripts/eval_agent_accuracy.py). An agent with no accuracy
on record yet falls back to confidence-only weighting (weight factor
1.0), so this is fully backward-compatible -- fusion doesn't break or
require re-evaluating every agent before it can run.

Confidence convention (must match every agent, per backend handoff
Section 3 and every agent wrapper built so far): confidence is P(fake)
directly, 0.0-1.0. Do not feed this function a confidence that means
something else.
"""

import json
import os
from typing import Any, Dict, Optional


def _certainty(confidence: float) -> float:
    """Maps confidence to a 0-1 'how sure is this agent' weight, symmetric
    around 0.5. An agent reporting exactly 0.5 is effectively abstaining
    (an agent with no real signal on this image should contribute near
    nothing, not a full misleading vote -- direct application of decision
    7's stated intent). An agent at 0.0 or 1.0 is maximally sure and gets
    full weight.
    """
    return abs(confidence - 0.5) * 2.0


def _accuracy_factor(accuracy: Optional[float]) -> float:
    """Maps a known validation accuracy to a 0-1 multiplier. An agent at
    50% accuracy (no better than a coin flip) gets factor 0.0 -- it
    contributes NOTHING to fusion regardless of how confident it sounds
    on this particular image, which is exactly the fix for the confirmed
    problem above. An agent at 100% accuracy gets factor 1.0 (full
    trust). Unknown accuracy (None) returns 1.0 -- confidence-only
    weighting, unchanged from v1 -- rather than penalizing agents that
    simply haven't been evaluated yet.
    """
    if accuracy is None:
        return 1.0
    return max(0.0, 2.0 * max(accuracy, 0.5) - 1.0)


def load_agent_accuracies(path: str = "checkpoints/agent_accuracy.json") -> Dict[str, float]:
    """Reads scripts/eval_agent_accuracy.py's output. Missing file (no
    agent evaluated yet) returns an empty dict, NOT an error -- fusion
    should still work, just fall back to v1 confidence-only behavior for
    every agent."""
    if not os.path.exists(path):
        return {}
    with open(path) as f:
        data = json.load(f)
    return {agent_id: entry["val_accuracy"] for agent_id, entry in data.items() if "val_accuracy" in entry}


def fuse(
    agent_results: Dict[str, Dict[str, Any]],
    agent_accuracies: Optional[Dict[str, float]] = None,
) -> Dict[str, Any]:
    """
    agent_results: the same dict PipelineManager.run() already produces
    today (agent_name -> {prediction, confidence, heatmap, features,
    reasoning}), BEFORE a "fusion" key is added.

    agent_accuracies: optional {agent_name: val_accuracy}, typically from
    load_agent_accuracies(). Agents not present in this dict fall back to
    confidence-only weighting (backward compatible with v1).

    Returns a single AgentResult-shaped dict meant to be inserted under a
    "fusion" key -- matches the schema the frontend is already built
    against (AnalysisResponse.fusion, optional, same shape as every other
    agent's result). Insert it via:
        results["fusion"] = fuse(results, load_agent_accuracies())
    """
    agent_accuracies = agent_accuracies or {}

    entries = [
        (name, r)
        for name, r in agent_results.items()
        if name != "fusion" and isinstance(r.get("confidence"), (int, float))
    ]

    if not entries:
        return {
            "agent_name": "fusion",
            "prediction": "real",
            "confidence": 0.0,
            "heatmap": None,
            "features": {"per_agent_votes": {}, "note": "no agent results to fuse"},
            "reasoning": "No agent results were available to fuse.",
        }

    weights = {}
    for name, r in entries:
        certainty = _certainty(r["confidence"])
        acc_factor = _accuracy_factor(agent_accuracies.get(name))
        weights[name] = certainty * acc_factor

    total_weight = sum(weights.values())

    if total_weight == 0:
        # Either every agent is near-0.5 (abstaining), or every agent
        # with a known accuracy scored at/below chance -- either way,
        # fall back to a simple mean rather than dividing by zero, and
        # say so plainly rather than reporting a falsely confident
        # fused number.
        fused_confidence = sum(r["confidence"] for _, r in entries) / len(entries)
        low_confidence_note = (
            " All agents were effectively zero-weight (near-uncertain confidence, "
            "or known accuracy at/below chance level) -- this fused result should "
            "be treated as low-reliability."
        )
    else:
        fused_confidence = sum(r["confidence"] * weights[name] for name, r in entries) / total_weight
        low_confidence_note = ""

    prediction = "fake" if fused_confidence >= 0.5 else "real"

    predictions = {r["prediction"] for _, r in entries}
    disagreement = len(predictions) > 1

    ranked = sorted(entries, key=lambda kv: weights[kv[0]], reverse=True)
    top_name, top_result = ranked[0]
    top_acc = agent_accuracies.get(top_name)
    acc_note = f", known accuracy {top_acc:.1%}" if top_acc is not None else " (accuracy not yet evaluated)"

    if disagreement:
        reasoning = (
            f"Agents disagreed on prediction. Weighted by each agent's certainty "
            f"AND known validation accuracy (where available), the fused verdict "
            f"is '{prediction}' at {fused_confidence:.4f}. Most influential: "
            f"{top_name} (confidence {top_result['confidence']:.4f}, weight "
            f"{weights[top_name]:.2f}{acc_note})."
        )
    else:
        reasoning = (
            f"All {len(entries)} agent(s) agreed on '{prediction}'. "
            f"Accuracy-weighted confidence fusion score: {fused_confidence:.4f}."
        )
    reasoning += low_confidence_note

    return {
        "agent_name": "fusion",
        "prediction": prediction,
        "confidence": round(fused_confidence, 4),
        "heatmap": None,
        "features": {
            "per_agent_votes": {
                name: {
                    "prediction": r["prediction"],
                    "confidence": r["confidence"],
                    "weight": round(weights[name], 4),
                    "known_accuracy": agent_accuracies.get(name),
                }
                for name, r in entries
            },
            "disagreement": disagreement,
        },
        "reasoning": reasoning,
    }
