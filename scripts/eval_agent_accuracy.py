"""
eval_agent_accuracy.py -- runs one configured agent against a labeled
val split (expects <val-root>/{real,fake}/*.{jpg,png}, same convention
as scripts/train_linear_probe.py) and records its real accuracy.

Why this exists: fusion/evidence_fusion.py currently weights agents by
per-image confidence alone, which lets a confidently-wrong agent
outweigh a correctly-hedged one (confirmed happening for real -- see
docs/CLASSICAL_AGENTS.md and INTEGRATION.md). Accuracy-weighting fixes
that, but needs a real accuracy number per agent. auxiliary_agent
already has one (0.8024, saved in its own checkpoint from training).
universal_fake_detect doesn't, since it came pretrained rather than
trained by you -- this script gets that number the same honest way:
actually running it against your val data and counting.

Usage:
    conda activate spectra
    python scripts/eval_agent_accuracy.py \\
        --agent-id universal_agent_ufd \\
        --config configs/agents.yaml \\
        --val-root /DATA/spectra_datasets/processed/val \\
        --output checkpoints/agent_accuracy.json

Run once per agent you want accuracy-weighted in fusion. Results merge
into one JSON file (existing entries for other agents are preserved,
not overwritten) -- fusion/evidence_fusion.py reads this file at runtime.
"""

import argparse
import importlib
import json
import os
import time
from pathlib import Path
from typing import Any, Dict

import yaml

import sys, os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


def load_single_agent(config_path: str, agent_id: str):
    with open(config_path, "r") as f:
        config = yaml.safe_load(f)

    agent_cfg = config.get("agents", {}).get(agent_id)
    if agent_cfg is None:
        raise ValueError(
            f"'{agent_id}' not found in {config_path}. Available: "
            f"{list(config.get('agents', {}).keys())}"
        )

    module = importlib.import_module(agent_cfg["module"])
    agent_class = getattr(module, agent_cfg["class"])
    agent = agent_class(**agent_cfg.get("params", {}))
    agent.load_model()
    return agent


def collect_images(val_root: str):
    samples = []
    for label, subdir in [(0, "real"), (1, "fake")]:
        class_dir = Path(val_root) / subdir
        if not class_dir.exists():
            raise FileNotFoundError(
                f"Expected {class_dir} to exist. This script uses the same "
                f"real/fake layout as train_linear_probe.py -- check "
                f"--val-root if your layout differs."
            )
        for p in class_dir.rglob("*"):
            if p.suffix.lower() in (".jpg", ".jpeg", ".png"):
                samples.append((str(p), label))
    return samples


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--agent-id", required=True, help="Key under 'agents:' in the config file")
    parser.add_argument("--config", default="configs/agents.yaml")
    parser.add_argument("--val-root", required=True, help="Directory containing real/ and fake/ subfolders")
    parser.add_argument("--output", default="checkpoints/agent_accuracy.json")
    parser.add_argument(
        "--limit",
        type=int,
        default=0,
        help="Cap number of images per class for a quick run (0 = use all)",
    )
    args = parser.parse_args()

    print(f"[eval] Loading agent '{args.agent_id}' from {args.config}...")
    agent = load_single_agent(args.config, args.agent_id)

    samples = collect_images(args.val_root)
    if args.limit > 0:
        real = [s for s in samples if s[1] == 0][: args.limit]
        fake = [s for s in samples if s[1] == 1][: args.limit]
        samples = real + fake

    print(f"[eval] Running on {len(samples)} images ({args.val_root})...")

    correct = 0
    total = 0
    true_positive = false_positive = true_negative = false_negative = 0
    started = time.time()

    for i, (path, true_label) in enumerate(samples):
        try:
            result = agent.analyze(path)
        except Exception as exc:  # noqa: BLE001
            print(f"[eval]   skipping {path}: {exc}")
            continue

        pred_label = 1 if result["prediction"] == "fake" else 0
        correct += int(pred_label == true_label)
        total += 1

        if true_label == 1 and pred_label == 1:
            true_positive += 1
        elif true_label == 0 and pred_label == 1:
            false_positive += 1
        elif true_label == 0 and pred_label == 0:
            true_negative += 1
        else:
            false_negative += 1

        if (i + 1) % 200 == 0:
            elapsed = time.time() - started
            print(f"[eval]   {i + 1}/{len(samples)}  running_acc={correct / total:.4f}  ({elapsed:.0f}s elapsed)")

    if total == 0:
        raise RuntimeError("No images were successfully evaluated -- check errors above.")

    accuracy = correct / total
    precision = true_positive / (true_positive + false_positive) if (true_positive + false_positive) > 0 else 0.0
    recall = true_positive / (true_positive + false_negative) if (true_positive + false_negative) > 0 else 0.0

    print(f"\n[eval] Done. n={total}  accuracy={accuracy:.4f}  precision={precision:.4f}  recall={recall:.4f}")

    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    existing: Dict[str, Any] = {}
    if output_path.exists():
        with open(output_path) as f:
            existing = json.load(f)

    existing[agent.name] = {
        "val_accuracy": round(accuracy, 4),
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "n_samples": total,
        "val_root": args.val_root,
    }

    with open(output_path, "w") as f:
        json.dump(existing, f, indent=2)

    print(f"[eval] Saved to {output_path}")


if __name__ == "__main__":
    main()
