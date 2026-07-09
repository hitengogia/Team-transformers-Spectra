"""
UniversalFakeDetectAgent -- wraps UniversalFakeDetect's CLIP:ViT-L/14
model directly in-process (unlike DIREAgent, there is no single-image
demo.py in this repo to shell out to -- validate.py is dataset/batch
oriented, so we load the model once and run our own single-image forward
pass, following the exact same preprocessing/loading steps validate.py
uses).
"""

import os
from typing import Any, Dict

import torch
import torchvision.transforms as transforms
from PIL import Image

from agents.base_agent import BaseAgent

import sys

_UFD_ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "models", "UniversalFakeDetect")
_UFD_ROOT = os.path.abspath(_UFD_ROOT)
if _UFD_ROOT not in sys.path:
    sys.path.insert(0, _UFD_ROOT)

from models import get_model  # noqa: E402

CLIP_MEAN = [0.48145466, 0.4578275, 0.40821073]
CLIP_STD = [0.26862954, 0.26130258, 0.27577711]


class UniversalFakeDetectAgent(BaseAgent):
    name = "universal_fake_detect"

    def __init__(
        self,
        checkpoint_path: str,
        arch: str = "CLIP:ViT-L/14",
        use_cpu: bool = True,
        threshold: float = 0.5,
    ):
        self.checkpoint_path = os.path.abspath(checkpoint_path)
        self.arch = arch
        self.use_cpu = use_cpu
        self.threshold = threshold
        self.model = None
        self.transform = transforms.Compose(
            [
                transforms.CenterCrop(224),
                transforms.ToTensor(),
                transforms.Normalize(mean=CLIP_MEAN, std=CLIP_STD),
            ]
        )

    def load_model(self) -> None:
        if not os.path.isfile(self.checkpoint_path):
            raise FileNotFoundError(
                f"UniversalFakeDetectAgent: checkpoint not found at "
                f"{self.checkpoint_path}"
            )

        model = get_model(self.arch)
        state_dict = torch.load(self.checkpoint_path, map_location="cpu")
        model.fc.load_state_dict(state_dict)
        model.eval()

        if not self.use_cpu and torch.cuda.is_available():
            model.cuda()

        self.model = model

    def analyze(self, image_path: str) -> Dict[str, Any]:
        if self.model is None:
            raise RuntimeError(
                "UniversalFakeDetectAgent: load_model() must be called "
                "before analyze()."
            )

        img = Image.open(image_path).convert("RGB")
        tensor = self.transform(img).unsqueeze(0)

        if not self.use_cpu and torch.cuda.is_available():
            tensor = tensor.cuda()

        with torch.no_grad():
            logit = self.model(tensor)
            prob_fake = torch.sigmoid(logit).flatten().item()

        prediction = "fake" if prob_fake >= self.threshold else "real"

        reasoning = (
            f"CLIP:ViT-L/14 + linear head sigmoid output: "
            f"{prob_fake:.4f} probability of being synthetic "
            f"(threshold={self.threshold})."
        )

        return self._standard_output(
            prediction=prediction,
            confidence=prob_fake,
            heatmap=None,
            features={"raw_sigmoid_score": prob_fake},
            reasoning=reasoning,
        )
