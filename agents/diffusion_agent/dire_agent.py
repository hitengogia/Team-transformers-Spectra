"""
DIREAgent -- wraps the vendored DIRE repo's demo.py rather than
reimplementing DIRE's internal model-loading/inference code.

Why wrap the script instead of importing DIRE's model class directly:
demo.py is the verified, working entry point (confirmed end-to-end during
evaluation on a real image). Wrapping it is lower-risk than re-deriving
DIRE's internal module structure under time pressure. The cost is
subprocess overhead per checkpoint. TODO: once there's time to read DIRE's
internals, replace subprocess calls with a direct in-process model load
that stays resident across images (currently demo.py reloads the model
from disk on every single call, which is the dominant cost here).

Why multiple checkpoints, aggregated: live testing showed a single
checkpoint does NOT generalize across domains -- a scene-trained
checkpoint (lsun_adm) missed a face image (0.006, wrong) that a
face-trained checkpoint (celebahq_sdv2) caught correctly (1.000, right).
Running all available checkpoints and aggregating is a direct response to
that observed failure mode, not a theoretical concern.
"""

import os
import re
import subprocess
from typing import Any, Dict, List, Optional

from agents.base_agent import BaseAgent


class DIREAgent(BaseAgent):
    name = "diffusion_agent_dire"

    # All checkpoints available under checkpoints/dire/ as of the last
    # verified run. celebahq_sdv2 is listed first since it's the one
    # confirmed to correctly detect face images.
    DEFAULT_CHECKPOINTS = [
        "celebahq_sdv2.pth",
        "lsun_adm.pth",
        "imagenet_adm.pth",
        "lsun_iddpm.pth",
        "lsun_pndm.pth",
        "lsun_stylegan.pth",
    ]

    def __init__(
        self,
        dire_repo_path: str,
        checkpoints_dir: str,
        checkpoints: Optional[List[str]] = None,
        aggregation: str = "max",  # "max" or "mean"
        use_cpu: bool = False,
        timeout_seconds: int = 120,
    ):
        self.dire_repo_path = os.path.abspath(dire_repo_path)
        self.checkpoints_dir = os.path.abspath(checkpoints_dir)
        self.checkpoints = checkpoints or list(self.DEFAULT_CHECKPOINTS)
        self.aggregation = aggregation
        self.use_cpu = use_cpu
        self.timeout_seconds = timeout_seconds

    def load_model(self) -> None:
        """No persistent model object -- each analyze() call shells out to
        demo.py per checkpoint. What we CAN verify up front is that every
        checkpoint file actually exists, so a missing file fails loudly at
        startup instead of silently mid-analysis.
        """
        missing = [
            ckpt
            for ckpt in self.checkpoints
            if not os.path.isfile(os.path.join(self.checkpoints_dir, ckpt))
        ]
        if missing:
            raise FileNotFoundError(
                f"DIREAgent: missing checkpoint file(s) in "
                f"{self.checkpoints_dir}: {missing}"
            )
        if not os.path.isfile(os.path.join(self.dire_repo_path, "demo.py")):
            raise FileNotFoundError(
                f"DIREAgent: demo.py not found at {self.dire_repo_path}"
            )

    def _run_single_checkpoint(self, image_path: str, checkpoint: str) -> float:
        model_path = os.path.join(self.checkpoints_dir, checkpoint)
        cmd = ["python", "demo.py", "-f", os.path.abspath(image_path), "-m", model_path]
        if self.use_cpu:
            cmd.append("--use_cpu")

        result = subprocess.run(
            cmd,
            cwd=self.dire_repo_path,
            capture_output=True,
            text=True,
            timeout=self.timeout_seconds,
        )

        match = re.search(r"Prob of being synthetic:\s*([0-9.]+)", result.stdout)
        if not match:
            raise RuntimeError(
                f"Could not parse DIRE output for checkpoint '{checkpoint}'.\n"
                f"--- stdout ---\n{result.stdout}\n--- stderr ---\n{result.stderr}"
            )
        return float(match.group(1))

    def analyze(self, image_path: str) -> Dict[str, Any]:
        per_checkpoint_scores: Dict[str, Optional[float]] = {}

        for checkpoint in self.checkpoints:
            try:
                per_checkpoint_scores[checkpoint] = self._run_single_checkpoint(
                    image_path, checkpoint
                )
            except Exception as exc:  # noqa: BLE001 -- log and continue
                per_checkpoint_scores[checkpoint] = None
                print(f"[DIREAgent] checkpoint '{checkpoint}' failed: {exc}")

        valid_scores = [s for s in per_checkpoint_scores.values() if s is not None]
        if not valid_scores:
            raise RuntimeError("DIREAgent: every checkpoint failed to produce a score.")

        if self.aggregation == "mean":
            confidence = sum(valid_scores) / len(valid_scores)
        else:  # default: "max"
            confidence = max(valid_scores)

        prediction = "fake" if confidence >= 0.5 else "real"

        best_checkpoint = max(
            per_checkpoint_scores,
            key=lambda k: per_checkpoint_scores[k] if per_checkpoint_scores[k] is not None else -1,
        )
        reasoning = (
            f"Aggregated ({self.aggregation}) synthetic-probability across "
            f"{len(valid_scores)}/{len(self.checkpoints)} checkpoints. "
            f"Highest-scoring checkpoint: {best_checkpoint} "
            f"({per_checkpoint_scores[best_checkpoint]:.4f})."
        )

        return self._standard_output(
            prediction=prediction,
            confidence=confidence,
            heatmap=None,
            features={"per_checkpoint_scores": per_checkpoint_scores},
            reasoning=reasoning,
        )
