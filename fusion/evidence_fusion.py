"""
evidence_fusion.py -- rule-based weighted-confidence fusion (v1).

Per docs/ARCHITECTURE_DECISIONS.md decision 7: fusion should weigh agents
by confidence/relevance rather than simple majority voting, so an agent
with weak signal on a given image contributes little rather than casting
a misleading full vote. This is the rule-based v1 explicitly planned
there; a learned fusion model is the noted v2 upgrade, not implemented
here.

Confidence convention (must match every agent, per backend handoff
Section 3 and every agent wrapper built so far): confidence is P(fake)
directly, 0.0-1.0. Do not feed this function a confidence that means
something else.
"""

from typing import Any, Dict


def _certainty(confidence: float) -> float:
    """Maps confidence to a 0-1 'how sure is this agent' weight, symmetric
    around 0.5. An agent reporting exactly 0.5 is effectively abstaining
    (an agent with no real signal on this image should contribute near
    nothing, not a full misleading vote -- direct application of decision
    7's stated intent). An agent at 0.0 or 1.0 is maximally sure and gets
    full weight.
    """
    return abs(confidence - 0.5) * 2.0


def fuse(agent_results: Dict[str, Dict[str, Any]]) -> Dict[str, Any]:
    """
    agent_results: the same dict PipelineManager.run() already produces
    today (agent_name -> {prediction, confidence, heatmap, features,
    reasoning}), BEFORE a "fusion" key is added.

    Returns a single AgentResult-shaped dict meant to be inserted under a
    "fusion" key -- matches the schema the frontend is already built
    against (AnalysisResponse.fusion, optional, same shape as every other
    agent's result). Insert it via:
        results["fusion"] = fuse(results)
    """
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

    weights = {name: _certainty(r["confidence"]) for name, r in entries}
    total_weight = sum(weights.values())

    if total_weight == 0:
        # Every agent is effectively abstaining (all near 0.5) -- fall back
        # to a simple mean rather than dividing by zero, and say so
        # plainly rather than reporting a falsely confident fused number.
        fused_confidence = sum(r["confidence"] for _, r in entries) / len(entries)
        low_confidence_note = (
            " All agents reported near-uncertain confidence (~0.5) -- this "
            "fused result should be treated as low-reliability."
        )
    else:
        fused_confidence = sum(r["confidence"] * weights[name] for name, r in entries) / total_weight
        low_confidence_note = ""

    prediction = "fake" if fused_confidence >= 0.5 else "real"

    predictions = {r["prediction"] for _, r in entries}
    disagreement = len(predictions) > 1

    ranked = sorted(entries, key=lambda kv: weights[kv[0]], reverse=True)
    top_name, top_result = ranked[0]

    if disagreement:
        reasoning = (
            f"Agents disagreed on prediction. Weighted by each agent's own "
            f"certainty (distance from 0.5), the fused verdict is "
            f"'{prediction}' at {fused_confidence:.4f}. Most influential: "
            f"{top_name} (confidence {top_result['confidence']:.4f}, "
            f"weight {weights[top_name]:.2f})."
        )
    else:
        reasoning = (
            f"All {len(entries)} agent(s) agreed on '{prediction}'. "
            f"Weighted-confidence fusion score: {fused_confidence:.4f}."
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
                }
                for name, r in entries
            },
            "disagreement": disagreement,
        },
        "reasoning": reasoning,
    }
