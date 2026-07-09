"""
CompressionAgent -- Error Level Analysis (ELA), a classical forensic
technique, not a trained classifier.

Why classical, not ML: there's no per-category labeled data available
(see docs/TRAINING_NOTES.md) to train a real "compression artifact"
classifier -- the datasets are generic real/fake, not labeled by
editing/compression history. ELA doesn't need training data at all: it's
a deterministic signal from how JPEG re-compression behaves differently
on regions with different compression histories.

How it works: re-save the image at a known JPEG quality, then diff it
pixel-by-pixel against the original. Untouched, single-compression
regions settle into a stable, low, uniform error pattern. Regions that
were edited, pasted in, or compressed multiple times at different
qualities show a measurably different (usually higher, or spatially
inconsistent) error response -- because they don't share the same
compression history as the rest of the image.

Limitation, stated plainly: ELA on a whole image (not per-region) mostly
answers "was any part of this image edited/recompressed," not "is this
AI-generated." A camera photo saved once as JPEG can have a completely
normal, low ELA score; a heavily-edited real photo can score higher than
a lightly-processed AI-generated one. This agent is a genuine, useful
signal, not a fake/real classifier in the same sense as the ML agents --
its reasoning text says so explicitly rather than implying more certainty
than the technique actually provides.

SECOND, CONFIRMED limitation: whole-image ELA is texture-sensitive, not
just tampering-sensitive. Tested directly (see docs/CLASSICAL_AGENTS.md)
-- a plain high-texture/noisy image scored a HIGHER (more "fake") ELA
error than a deliberately double-compressed test image, because random/
high-frequency content responds more strongly to any JPEG recompression
than smooth content does, independent of tampering history. Real forensic
ELA tools compare error *between regions of similar texture* within one
image, not absolute error across the whole image, to control for this.
This whole-image version doesn't do that -- treat a high score as "worth
a closer look," not "confirmed edited," especially for naturally
high-texture photos (skin close-ups, foliage, fabric).
"""

import io
from typing import Any, Dict

import numpy as np
from PIL import Image

from agents.base_agent import BaseAgent


class CompressionAgent(BaseAgent):
    name = "compression_agent"

    def __init__(
        self,
        ela_quality: int = 90,
        # Thresholds picked from ELA literature conventions (0-255 scale
        # mean error), not tuned against your dataset -- there's no
        # labeled compression-artifact data to tune against. Revisit if
        # you ever get labeled data for this specific signal.
        low_threshold: float = 8.0,
        high_threshold: float = 20.0,
        agent_name: str = "compression_agent",
    ):
        self.ela_quality = ela_quality
        self.low_threshold = low_threshold
        self.high_threshold = high_threshold
        self.agent_name = agent_name

    def load_model(self) -> None:
        # No model to load -- this is a deterministic signal-processing
        # technique, not a learned one. Method exists to satisfy the
        # BaseAgent/agent_loader contract (which calls load_model() on
        # every configured agent uniformly).
        pass

    def _compute_ela(self, image_path: str) -> Dict[str, float]:
        original = Image.open(image_path).convert("RGB")

        buffer = io.BytesIO()
        original.save(buffer, "JPEG", quality=self.ela_quality)
        buffer.seek(0)
        recompressed = Image.open(buffer).convert("RGB")

        orig_arr = np.asarray(original, dtype=np.float32)
        recompressed_arr = np.asarray(recompressed, dtype=np.float32)

        if orig_arr.shape != recompressed_arr.shape:
            # Shouldn't happen (recompression doesn't resize), but fail
            # loudly rather than silently comparing mismatched arrays.
            raise ValueError(
                f"ELA shape mismatch: original {orig_arr.shape} vs "
                f"recompressed {recompressed_arr.shape}"
            )

        diff = np.abs(orig_arr - recompressed_arr)
        mean_error = float(diff.mean())
        max_error = float(diff.max())
        # Spatial inconsistency: std of per-pixel error across the image.
        # A uniformly-compressed image has low variance in its error map;
        # a spliced/edited region tends to create localized high-error
        # patches, raising this even if the mean stays moderate.
        std_error = float(diff.std())

        return {"mean_error": mean_error, "max_error": max_error, "std_error": std_error}

    def analyze(self, image_path: str) -> Dict[str, Any]:
        ela = self._compute_ela(image_path)
        mean_error = ela["mean_error"]

        # Map mean ELA error to a 0-1 "synthetic/edited probability" via
        # linear interpolation between the two threshold points, not a
        # trained sigmoid -- there's no data to fit one. This is
        # intentionally a coarse, explainable mapping, not a precise
        # probability.
        if mean_error <= self.low_threshold:
            confidence = 0.1 + 0.2 * (mean_error / self.low_threshold)
        elif mean_error >= self.high_threshold:
            confidence = min(0.95, 0.7 + 0.25 * ((mean_error - self.high_threshold) / self.high_threshold))
        else:
            span = self.high_threshold - self.low_threshold
            confidence = 0.3 + 0.4 * ((mean_error - self.low_threshold) / span)

        prediction = "fake" if confidence >= 0.5 else "real"

        reasoning = (
            f"Error Level Analysis (recompressed at quality={self.ela_quality}): "
            f"mean error {mean_error:.2f}, spatial std {ela['std_error']:.2f} "
            f"(0-255 scale). This is a classical compression-consistency signal, "
            f"not a trained classifier -- it flags recompression/editing "
            f"artifacts, which correlate with but are not identical to "
            f"'AI-generated.' Treat as supporting evidence, not a standalone verdict."
        )
        if confidence >= 0.6:
            reasoning += (
                " Note: high-texture images (skin close-ups, foliage, fabric) "
                "can trigger elevated ELA scores even when untouched -- confirm "
                "this isn't simply a naturally detailed/noisy photo before "
                "treating this as strong evidence."
            )

        return self._standard_output(
            prediction=prediction,
            confidence=round(confidence, 4),
            heatmap=None,
            features={
                "technique": "error_level_analysis",
                "ela_quality": self.ela_quality,
                **{k: round(v, 3) for k, v in ela.items()},
            },
            reasoning=reasoning,
        )
