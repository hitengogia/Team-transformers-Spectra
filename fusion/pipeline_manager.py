"""
PipelineManager -- runs all enabled agents on one image and collects their
standardized outputs, ready to hand off to fusion.

Design decision: a thread pool, not a process pool. Agent work here is
GPU-bound (CUDA calls) and I/O/subprocess-bound (DIRE currently shells out
to demo.py), not CPU-bound pure-Python work -- so the GIL isn't the
bottleneck threads would otherwise hit. Threads also avoid the overhead of
re-initializing CUDA contexts per process. Revisit this if/when agents load
models fully in-process and start doing heavy CPU-side preprocessing.
"""

from fusion.evidence_fusion import fuse, load_agent_accuracies
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any, Dict, List

from agents.base_agent import BaseAgent


class PipelineManager:
    def __init__(self, agents: List[BaseAgent], max_workers: int = 4):
        self.agents = agents
        self.max_workers = max_workers

    def run(self, image_path: str) -> Dict[str, Any]:
        """Run every agent on image_path in parallel. Returns a dict keyed
        by agent.name. An agent that raises does NOT take down the whole
        run -- its entry just contains an "error" key instead of a normal
        result, so one broken agent (e.g. UniversalFakeDetect currently
        blocked on the CLIP download) doesn't block the others.
        """
        results: Dict[str, Any] = {}
        with ThreadPoolExecutor(max_workers=self.max_workers) as executor:
            future_to_agent = {
                executor.submit(agent.analyze, image_path): agent
                for agent in self.agents
            }
            for future in as_completed(future_to_agent):
                agent = future_to_agent[future]
                try:
                    results[agent.name] = future.result()
                except Exception as exc:  # noqa: BLE001
                    results[agent.name] = {
                        "agent_name": agent.name,
                        "error": str(exc),
                    }
        results["fusion"] = fuse(results, load_agent_accuracies())
        return results
