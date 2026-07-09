# Training Notes — Linear Probe Classifier

Read this before running `scripts/train_linear_probe.py`. It explains one
real judgment call, and gives two cheap verification commands to run first
so a wrong assumption costs you a `find` command, not a training run.

## The honesty issue: this is NOT automatically 3 specialists

The plan from the last session was "train a lightweight classifier per
category — GAN, VAE, Compression." But `diffusionface`, `ffpp`, `mfv`, and
`wilddeepfake` are general real/fake datasets, not labeled by generator
family. A classifier trained on a `0_real`/`1_fake` split learns "is this
image synthetic at all," not "is this specifically a GAN artifact."

**So: what this script trains by default is one general-purpose auxiliary
classifier — not a GAN specialist, not a VAE specialist.** Don't wire its
output into `configs/agents.yaml` under a name like `gan_agent` unless it
was actually trained on GAN-specific data — that would misrepresent what
the agent's evidence means, the same way the frontend's `AgentCard` is
built to never let a stand-in verdict look more authoritative than it is.

### One real path to true specialists, worth checking first

FaceForensics++ (`ffpp`) has per-method manipulation subfolders —
`Deepfakes` (autoencoder/VAE-family), `NeuralTextures` (GAN-based),
`Face2Face`/`FaceSwap` (graphics-based, not learned generation at all). If
your preprocessing script preserved that structure into the processed
split, you can train real specialists off *those* specific subfolders
instead of the merged `0_real`/`1_fake` set. Check before deciding:

```bash
find /DATA/spectra_datasets/raw -maxdepth 5 -iname "*Deepfakes*" -o -iname "*NeuralTextures*" -o -iname "*Face2Face*" -o -iname "*FaceSwap*" 2>/dev/null
find /DATA/spectra_datasets/processed -maxdepth 4 -type d | head -30
```

If those method-specific folders survived preprocessing: point
`--data-root` at the `NeuralTextures` subset specifically for a real GAN
agent, and treat `Deepfakes` as a genuine (if narrow) VAE-family signal.
If they didn't survive (most likely, given the earlier preprocessing step
described the output as a flat `0_real`/`1_fake` split): train the one
general auxiliary classifier below, and be upfront in the eval that
GAN/VAE/Compression remain unimplemented rather than quietly relabeling a
general classifier as three specialists.

## Verify the dataset layout matches this script's assumption

This script assumes `<data-root>/{train,val}/{0_real,1_fake}/*.{jpg,png}` —
the same convention `UniversalFakeDetect`'s own `dataset_paths.py` uses,
and the one your earlier `find ... -name "0_real"` commands were checking
for. Confirm it before running the real training job:

```bash
ls /DATA/spectra_datasets/processed/
ls /DATA/spectra_datasets/processed/train/
find /DATA/spectra_datasets/processed/train -maxdepth 1 -type d
```

If it doesn't match (e.g. there's a manifest CSV instead, or a different
split naming), the only thing that needs to change is
`ImageFolderRealFake` in `scripts/train_linear_probe.py` — the training
loop, CLIP feature extraction, and checkpoint format all stay the same.

## What the checkpoint format is, so the agent wrapper stays in sync

`torch.save({"head": head.state_dict(), "val_acc": ..., "clip_arch": ...}, path)`
— `LinearProbeAgent.load_model()` in
`agents/linear_probe_agent/linear_probe_agent.py` reads this exact shape.
If you change the training script's save format, update the loader too.

## Confidence semantics — must match the rest of the system

Per the backend handoff's Section 3 contract (and what the frontend was
built against): `confidence` is P(fake) directly, 0.0–1.0 — not
"confidence in whatever was predicted." A `real` call with `confidence:
0.12` is correct and expected under this convention; don't flip it to
`0.88` to make it read as "88% confident it's real." `LinearProbeAgent`
follows this convention already — keep it that way if you modify it.
