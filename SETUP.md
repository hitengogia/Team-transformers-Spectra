# Linear Probe Classifier — Setup

Extracts into your existing `agents/`, `scripts/`, `configs/`, `docs/`
folders without touching anything already there (same pattern as the
DIRE/UniversalFakeDetect handoff).

## 1. Deploy

From Windows:
```powershell
scp "C:\Users\hiten\Downloads\spectra_classifier.tar.gz" teaching@dslab:~/Desktop/TeamTransformers-Spectra/
```

In the SSH session:
```bash
cd ~/Desktop/TeamTransformers-Spectra
tar xzf spectra_classifier.tar.gz
rm spectra_classifier.tar.gz
ls agents/linear_probe_agent/linear_probe_agent.py scripts/train_linear_probe.py docs/TRAINING_NOTES.md
```
All three paths should echo back with no errors.

## 2. Read `docs/TRAINING_NOTES.md` before step 3

It's short. It covers a real judgment call (this trains one general
classifier by default, not automatically three specialists) and gives you
two `find`/`ls` commands to confirm your dataset's actual layout matches
what the training script assumes — run those two commands now, before
anything expensive.

## 3. Merge the config snippet

Don't overwrite `configs/agents.yaml` — it already has your two working
agents in it. Open `configs/agents_yaml_snippet.yaml` and paste its
`auxiliary_agent:` block under the existing `agents:` key by hand.

## 4. Train

```bash
conda activate spectra
python scripts/train_linear_probe.py \
    --data-root /DATA/spectra_datasets/processed \
    --output checkpoints/linear_probe/auxiliary_v1.pt \
    --epochs 5 --batch-size 64
```

Expect several minutes per epoch on the A5000, depending on how many of
the 18,888 training images actually resolved. Watch `val_acc` — if it
never rises meaningfully above 0.5, something's wrong with labels/paths
before it's a modeling problem.

## 5. Flip it on and verify through the real pipeline

Once training finishes and `checkpoints/linear_probe/auxiliary_v1.pt`
exists, set `enabled: true` on the `auxiliary_agent` entry in
`configs/agents.yaml`, then:

```bash
python scripts/run_demo.py --image test_images/000611.png
```

You should now get three keys in the output JSON — `diffusion_agent_dire`,
`universal_agent_ufd`, `auxiliary_agent` — through the same
`agent_loader.py` → `PipelineManager` chain as before. Paste the output.
