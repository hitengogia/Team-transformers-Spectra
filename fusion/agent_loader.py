"""
agent_loader -- reads configs/agents.yaml and instantiates enabled agents.
"""

import importlib
from typing import Any, Dict, List

import yaml

from agents.base_agent import BaseAgent


def load_agents_from_config(config_path: str) -> List[BaseAgent]:
    with open(config_path, "r") as f:
        config = yaml.safe_load(f)

    agents: List[BaseAgent] = []
    agent_configs: Dict[str, Any] = config.get("agents", {})

    for agent_key, agent_cfg in agent_configs.items():
        if not agent_cfg.get("enabled", False):
            print(f"[agent_loader] Skipping '{agent_key}' (enabled: false)")
            continue

        module_path = agent_cfg["module"]
        class_name = agent_cfg["class"]
        params = agent_cfg.get("params", {})

        try:
            module = importlib.import_module(module_path)
            agent_class = getattr(module, class_name)
            agent = agent_class(**params)
            agent.load_model()
        except Exception as exc:
            raise RuntimeError(
                f"agent_loader: failed to load agent '{agent_key}' "
                f"({module_path}.{class_name}): {exc}"
            ) from exc

        agents.append(agent)
        print(f"[agent_loader] Loaded '{agent_key}' -> {agent.name}")

    return agents


def get_pipeline_config(config_path: str) -> Dict[str, Any]:
    with open(config_path, "r") as f:
        config = yaml.safe_load(f)
    return config.get("pipeline", {"max_workers": 4})
