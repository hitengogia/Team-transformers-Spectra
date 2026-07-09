"""
domain_guard.py -- CLIP zero-shot check: is this even a photograph of a
human face? Runs BEFORE the forensic agents, so the pipeline doesn't
hand back a confident real/fake verdict on content it was never built to
judge (paintings, illustrations, screenshots, non-face photos).

NOT FUNCTIONALLY TESTED against the real CLIP checkpoint or real images --
only syntax-checked here, since the sandbox this was written in doesn't
have `clip`/torch/the cached ViT-L/14 checkpoint available. Test this for
real on the server before trusting it (see docs/CLASSICAL_AGENTS.md for
the exact test to run -- it includes the painting image that motivated
building this in the first place).

Design: zero-shot CLIP similarity against a small set of prompts, split
into "is a face photo" vs "is not." Uses relative softmax over ALL
prompts together (not independent per-prompt thresholds) so the result
is a genuine "which of these is most likely," not five independent coin
flips that could all fire or all miss together.
"""

import os
import sys
from typing import Any, Dict, List

import torch
from PIL import Image

_CLIP_VENDOR_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "models", "UniversalFakeDetect")
)
if _CLIP_VENDOR_PATH not in sys.path:
    sys.path.insert(0, _CLIP_VENDOR_PATH)

FACE_PHOTO_PROMPTS: List[str] = [
    "a photograph of a human face",
    "a close-up photo of a person's face",
    "a portrait photograph of a person",
]
NOT_FACE_PHOTO_PROMPTS: List[str] = [
    "a painting or illustration",
    "digital art or a drawing",
    "a cartoon or animated character",
    "a photograph of a scene with no people",
    "a screenshot or graphic design",
]
ALL_PROMPTS = FACE_PHOTO_PROMPTS + NOT_FACE_PHOTO_PROMPTS


class DomainGuard:
    def __init__(self, clip_arch: str = "ViT-L/14", use_cpu: bool = False, threshold: float = 0.5):
        self.clip_arch = clip_arch
        self.device = "cpu" if use_cpu or not torch.cuda.is_available() else "cuda"
        self.threshold = threshold
        self.model = None
        self.preprocess = None
        self.text_features = None

    def load_model(self) -> None:
        import clip  # vendored, same source every other CLIP-based agent uses

        self.model, self.preprocess = clip.load(self.clip_arch, device=self.device)
        self.model.eval()

        tokens = clip.tokenize(ALL_PROMPTS).to(self.device)
        with torch.no_grad():
            text_features = self.model.encode_text(tokens).float()
            self.text_features = text_features / text_features.norm(dim=-1, keepdim=True)

    def check(self, image_path: str) -> Dict[str, Any]:
        if self.model is None:
            raise RuntimeError("DomainGuard: load_model() must be called before check().")

        image = Image.open(image_path).convert("RGB")
        tensor = self.preprocess(image).unsqueeze(0).to(self.device)

        with torch.no_grad():
            image_features = self.model.encode_image(tensor).float()
            image_features = image_features / image_features.norm(dim=-1, keepdim=True)
            similarity = (image_features @ self.text_features.T).squeeze(0)
            probs = similarity.softmax(dim=0)

        face_score = float(probs[: len(FACE_PHOTO_PROMPTS)].sum())
        top_idx = int(similarity.argmax())
        top_label = ALL_PROMPTS[top_idx]

        return {
            "is_face_photo": face_score >= self.threshold,
            "face_photo_score": round(face_score, 4),
            "top_label": top_label,
            "all_scores": {prompt: round(float(p), 4) for prompt, p in zip(ALL_PROMPTS, probs)},
        }


def build_not_applicable_response(domain_result: Dict[str, Any]) -> Dict[str, Any]:
    """What the API/CLI returns instead of running forensic agents, when
    the domain check fails. Deliberately NOT shaped like an AgentResult
    (no prediction/confidence) -- returning a fake 'real' or 'fake'
    verdict for content this tool can't actually judge would be worse
    than refusing to answer."""
    return {
        "not_applicable": True,
        "reason": (
            f"This image was classified as '{domain_result['top_label']}' "
            f"(face-photo likelihood: {domain_result['face_photo_score']:.1%}). "
            f"Spectra's forensic agents are trained and calibrated on "
            f"photographic human faces specifically -- they were not built to "
            f"judge illustrations, digital art, or non-face photographic content, "
            f"and a verdict on this image would not be meaningful."
        ),
        "domain_check": domain_result,
    }
