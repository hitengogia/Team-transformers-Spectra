"""
BaseAgent -- the shared interface every Spectra forensic agent implements.

Design decision: analyze() is synchronous. Parallelism across agents is
handled externally by PipelineManager (via a thread pool), not by each
agent managing its own async logic. This keeps individual agent code
simple to write, test, and debug in isolation -- you can call
agent.analyze(path) directly in a script or notebook with no event loop
required. See fusion/pipeline_manager.py for how multiple agents are run
concurrently on one image.
"""

from abc import ABC, abstractmethod
from typing import Any, Dict, Optional


class BaseAgent(ABC):
    """Every forensic agent (DIRE, UniversalFakeDetect, GAN, VAE,
    Compression, ...) subclasses this and implements load_model() and
    analyze(). Nothing else in the pipeline should need to know which
    concrete agent it's talking to.
    """

    #: Override in each subclass with a short, stable identifier.
    #: Used as the key in PipelineManager's results dict and in fusion.
    name: str = "base_agent"

    @abstractmethod
    def load_model(self) -> None:
        """Load model weights / verify checkpoints exist.

        Called once at pipeline startup, NOT per-image. Should raise
        immediately if something required is missing, so failures surface
        before you're mid-batch on real images.
        """
        raise NotImplementedError

    @abstractmethod
    def analyze(self, image_path: str) -> Dict[str, Any]:
        """Run forensic analysis on a single image.

        Must return the standardized schema (use self._standard_output()
        to build it):
            {
                "agent_name": str,
                "prediction": "real" | "fake",
                "confidence": float,   # 0.0-1.0, probability of being fake
                "heatmap": Any | None,
                "features": dict,
                "reasoning": str,
            }
        """
        raise NotImplementedError

    def _standard_output(
        self,
        prediction: str,
        confidence: float,
        heatmap: Optional[Any] = None,
        features: Optional[Dict[str, Any]] = None,
        reasoning: str = "",
    ) -> Dict[str, Any]:
        """Helper so every subclass produces the schema identically."""
        return {
            "agent_name": self.name,
            "prediction": prediction,
            "confidence": float(confidence),
            "heatmap": heatmap,
            "features": features or {},
            "reasoning": reasoning,
        }
