"""
LinearProbeAgent -- frozen CLIP backbone + a trained linear head.

Honesty note (see docs/TRAINING_NOTES.md): trained on a generic real/fake
split unless you specifically pointed training at per-method subfolders
(e.g. FaceForensics++'s NeuralTextures/Deepfakes). Don't register this
under a specialist config key like "gan_agent" unless the checkpoint it
loads actually was trained on generator-specific data -- the config key
alone shouldn't imply expertise the checkpoint doesn't have.
"""

import os
import sys
from typing import Any, Dict, Optional

import torch
import torch.nn as nn
from PIL import Image

from agents.base_agent import BaseAgent

# Reuse the already-vendored, already-working CLIP loader instead of adding
# a new dependency or reimplementing CLIP loading -- per
# docs/ARCHITECTURE_DECISIONS.md rule 6 (vendor repos wrapped, not modified).
_CLIP_VENDOR_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..", "models", "UniversalFakeDetect")
)
if _CLIP_VENDOR_PATH not in sys.path:
    sys.path.insert(0, _CLIP_VENDOR_PATH)


class LinearHead(nn.Module):
    """Single linear layer on frozen CLIP features -- deliberately not an
    MLP. A deeper head tends to overfit to the training generator's
    specific artifacts rather than the general synthetic signal; a linear
    probe is also what UniversalFakeDetect itself uses, so results stay
    architecturally comparable to the Universal Agent's."""

    def __init__(self, in_dim: int):
        super().__init__()
        self.fc = nn.Linear(in_dim, 1)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.fc(x)


class LinearProbeAgent(BaseAgent):
    def __init__(
        self,
        checkpoint_path: str,
        clip_arch: str = "ViT-L/14",
        agent_name: str = "auxiliary_agent",
        use_cpu: bool = False,
    ):
        self.checkpoint_path = checkpoint_path
        self.clip_arch = clip_arch
        self.agent_name = agent_name
        self.device = "cpu" if use_cpu or not torch.cuda.is_available() else "cuda"
        self.clip_model = None
        self.head = None
        self.preprocess = None
        self._trained_val_acc: Optional[float] = None

    @property
    def name(self) -> str:
        return self.agent_name

    def load_model(self) -> None:
        import clip  # vendored copy at models/UniversalFakeDetect/models/clip

        self.clip_model, self.preprocess = clip.load(self.clip_arch, device=self.device)
        self.clip_model.eval()
        for p in self.clip_model.parameters():
            p.requires_grad = False

        in_dim = self.clip_model.visual.output_dim
        self.head = LinearHead(in_dim).to(self.device)

        state = torch.load(self.checkpoint_path, map_location=self.device)
        head_state = state["head"] if isinstance(state, dict) and "head" in state else state
        self.head.load_state_dict(head_state)
        self.head.eval()
        self._trained_val_acc = state.get("val_acc") if isinstance(state, dict) else None

    def analyze(self, image_path: str) -> Dict[str, Any]:
        if self.clip_model is None or self.head is None:
            raise RuntimeError(f"{self.agent_name}: load_model() must be called before analyze().")

        image = Image.open(image_path).convert("RGB")
        tensor = self.preprocess(image).unsqueeze(0).to(self.device)

        with torch.no_grad():
            features = self.clip_model.encode_image(tensor).float()
            features = features / features.norm(dim=-1, keepdim=True)
            logit = self.head(features).squeeze()
            # Confidence is P(fake) directly, 0.0-1.0 -- matches the schema
            # contract in the backend handoff (Section 3) and what the
            # frontend was built against. Do NOT flip this for a "real"
            # prediction (e.g. reporting 1-p) -- a low number here IS the
            # correct, expected shape for a confident "real" call.
            confidence = torch.sigmoid(logit).item()

        prediction = "fake" if confidence >= 0.5 else "real"

        reasoning = (
            f"Linear probe on frozen CLIP ({self.clip_arch}) features scored "
            f"{confidence:.4f} synthetic-probability."
        )
        if self._trained_val_acc is not None:
            reasoning += f" Checkpoint validation accuracy: {self._trained_val_acc:.4f}."

        return {
            "agent_name": self.agent_name,
            "prediction": prediction,
            "confidence": round(confidence, 4),
            "heatmap": None,
            "features": {"clip_arch": self.clip_arch},
            "reasoning": reasoning,
        }
