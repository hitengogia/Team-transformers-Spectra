"""
Minimal HTTP API around PipelineManager, so a frontend can POST an image
and get back the same JSON schema scripts/run_demo.py prints to stdout.

UPDATED: originally hardcoded to DIREAgent only. Since DIREAgent is
disabled (see docs/ARCHITECTURE_DECISIONS.md decision 9 -- constant,
input-invariant output, root cause confirmed), this now loads agents the
same way scripts/run_demo.py does -- from configs/agents.yaml via
agent_loader.py -- so this file and the verified CLI path can never
silently drift apart, and it automatically includes every agent that's
actually enabled (currently universal_agent_ufd, auxiliary_agent) plus
the fusion result PipelineManager.run() now produces.

Run:
    conda activate spectra
    pip install fastapi uvicorn python-multipart --quiet
    python scripts/api_server.py

Then:
    POST http://<server-ip>:8000/analyze   (multipart/form-data, field "image")
    GET  http://<server-ip>:8000/health
"""
import os
import sys
import tempfile

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from fusion.agent_loader import load_agents_from_config, get_pipeline_config
from fusion.pipeline_manager import PipelineManager

app = FastAPI(title="Spectra Forensic API")

# Wide-open CORS for now so the frontend team is never blocked by it during
# early integration. Tighten this to specific origins before any real deploy.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load once at startup, not per-request -- avoids re-checking checkpoint
# files and reloading models on every call. Same config path run_demo.py
# uses, so "what agents does the API actually run" can't drift from
# "what agents does the CLI actually run."
_AGENTS_CONFIG_PATH = os.environ.get("SPECTRA_AGENTS_CONFIG", "configs/agents.yaml")
_agents = load_agents_from_config(_AGENTS_CONFIG_PATH)
_pipeline_cfg = get_pipeline_config(_AGENTS_CONFIG_PATH)
_pipeline = PipelineManager(agents=_agents, max_workers=_pipeline_cfg.get("max_workers", 4))


@app.get("/health")
def health():
    return {"status": "ok", "agents": [a.name for a in _pipeline.agents]}


@app.post("/analyze")
async def analyze(image: UploadFile = File(...)):
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be an image")

    suffix = os.path.splitext(image.filename or "")[1] or ".png"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(await image.read())
        tmp_path = tmp.name

    try:
        results = _pipeline.run(tmp_path)
    finally:
        os.remove(tmp_path)

    return results


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
