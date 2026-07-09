"""
VAEAgent -- high-frequency energy ratio, a classical forensic technique,
not a trained classifier.

Why classical: same data reason as GANAgent/CompressionAgent.

The signal: VAEs optimize a reconstruction loss plus a KL-divergence
regularization term against a latent prior. In practice this trade-off
tends to bias VAE output toward smoother reconstructions -- fine detail
and high-frequency texture (skin pores, hair strands, fabric weave) gets
partially averaged out relative to a camera photo, which captures
whatever noise and detail was actually present optically.

This is explicitly the weakest signal of the three classical agents,
and its confidence output is intentionally compressed toward the middle
of the range rather than confidently extreme -- because "somewhat
smoother than typical" has many innocent causes: soft focus, denoising,
downscaling, beauty filters, or just a naturally soft-lit photo. A camera
photo through a denoising algorithm can look smoother than a sharp VAE
reconstruction. Don't weight this agent's votes as heavily as the other
two in any downstream fusion without accounting for that.
"""

from typing import Any, Dict

import numpy as np
from PIL import Image

from agents.base_agent import BaseAgent


class VAEAgent(BaseAgent):
    name = "vae_agent"

    def __init__(
        self,
        resize_to: int = 256,
        # High-frequency energy ratio thresholds -- coarse, not fitted to
        # labeled data (none exists for this signal specifically).
        low_threshold: float = 0.12,
        high_threshold: float = 0.22,
        agent_name: str = "vae_agent",
    ):
        self.resize_to = resize_to
        self.low_threshold = low_threshold
        self.high_threshold = high_threshold
        self.agent_name = agent_name

    def load_model(self) -> None:
        pass  # deterministic signal processing, no model to load

    def _high_freq_ratio(self, image_path: str) -> float:
        img = Image.open(image_path).convert("L")
        img = img.resize((self.resize_to, self.resize_to), Image.BICUBIC)
        arr = np.asarray(img, dtype=np.float32)

        f = np.fft.fft2(arr)
        f_shifted = np.fft.fftshift(f)
        magnitude = np.abs(f_shifted)

        h, w = magnitude.shape
        cy, cx = h // 2, w // 2
        y, x = np.ogrid[:h, :w]
        dist = np.sqrt((x - cx) ** 2 + (y - cy) ** 2)
        max_dist = np.sqrt(cx**2 + cy**2)

        # "High frequency" = outer 40% of the spectrum by radius -- fine
        # detail and texture live here; low/mid frequencies capture
        # overall shape and shading, which isn't the signal of interest.
        high_freq_mask = dist >= (0.6 * max_dist)

        total_energy = float(magnitude.sum())
        high_freq_energy = float(magnitude[high_freq_mask].sum())

        return high_freq_energy / total_energy if total_energy > 0 else 0.0

    def analyze(self, image_path: str) -> Dict[str, Any]:
        ratio = self._high_freq_ratio(image_path)

        # Inverted relationship: LOWER high-freq ratio => more likely
        # over-smoothed => higher fake-probability. Deliberately
        # compressed toward the middle (0.35-0.65 range mostly) rather
        # than reaching the confident extremes GAN/Compression can --
        # this signal has too many innocent explanations for smoothness
        # to justify high confidence in either direction.
        if ratio >= self.high_threshold:
            confidence = 0.35 - 0.15 * min(1.0, (ratio - self.high_threshold) / self.high_threshold)
        elif ratio <= self.low_threshold:
            confidence = 0.55 + 0.15 * min(1.0, (self.low_threshold - ratio) / self.low_threshold)
        else:
            span = self.high_threshold - self.low_threshold
            confidence = 0.55 - 0.20 * ((ratio - self.low_threshold) / span)

        confidence = float(np.clip(confidence, 0.15, 0.75))  # never lets this agent claim extreme certainty
        prediction = "fake" if confidence >= 0.5 else "real"

        reasoning = (
            f"High-frequency spectral energy ratio: {ratio:.4f} (thresholds "
            f"{self.low_threshold}-{self.high_threshold}). Lower ratios suggest "
            f"the VAE-characteristic over-smoothing pattern, but this is the "
            f"weakest of the classical signals -- soft focus, denoising, and "
            f"downscaling all produce the same effect. Weight this agent's vote "
            f"conservatively relative to GAN/Compression signals."
        )

        return self._standard_output(
            prediction=prediction,
            confidence=round(confidence, 4),
            heatmap=None,
            features={"technique": "high_frequency_energy_ratio", "high_freq_ratio": round(ratio, 4)},
            reasoning=reasoning,
        )
