"""
End-to-end test of the full multi-agent pipeline, driven by configs/agents.yaml.
    conda activate spectra
    python scripts/run_demo.py --image test_images/000611.png
"""
import argparse
import json
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fusion.agent_loader import load_agents_from_config, get_pipeline_config
from fusion.pipeline_manager import PipelineManager


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--image", required=True, help="Path to image to analyze")
    parser.add_argument("--config", default="configs/agents.yaml")
    args = parser.parse_args()

    agents = load_agents_from_config(args.config)
    pipeline_cfg = get_pipeline_config(args.config)

    pipeline = PipelineManager(agents=agents, max_workers=pipeline_cfg.get("max_workers", 4))
    results = pipeline.run(args.image)
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
