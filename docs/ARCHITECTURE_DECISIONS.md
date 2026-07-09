# Architecture Decisions — Project Spectra

This document records *why* key decisions were made, not just what was built.
Update it whenever a decision is reversed or a new one is made — the reasoning
is more valuable long-term than the summary report.

---

## 1. Multi-agent design instead of a single classifier

**Decision:** Use multiple specialized forensic agents instead of one binary classifier.

**Why:** Different generative methods (diffusion models, GANs, VAEs) leave different
kinds of artifacts. A single classifier trained across all of them tends to overfit to
whichever generator dominates the training set and generalizes poorly to unseen ones.
Specialized agents each targeting one artifact family, combined via fusion, are more
robust and — critically — more explainable, since each agent's evidence can be reported
individually rather than collapsed into one opaque score.

---

## 2. DIRE for diffusion detection

**Decision:** Use DIRE (Diffusion Reconstruction Error) for the Diffusion Agent.

**Why:** DIRE detects diffusion-generated images by measuring how well an image can be
reconstructed through a diffusion model's forward/reverse process — real images
reconstruct poorly, diffusion-generated images reconstruct well. This gives a
mechanism-grounded signal specific to diffusion artifacts, rather than a generic
learned classifier boundary. Repository and checkpoint integration confirmed working.

---

## 3. UniversalFakeDetect as the general-purpose agent

**Decision:** Use UniversalFakeDetect as the Universal Agent rather than relying solely
on specialized detectors.

**Why:** Specialized agents (Diffusion, GAN, VAE, Compression) will miss generators
outside their target category, including future/unknown ones. UniversalFakeDetect is
built to generalize across generator families, so it acts as a baseline safety net —
its evidence is one more vote/signal in fusion, not the final word.

---

## 4. DINOv2 as a backbone, not a standalone agent

**Decision:** Treat DINOv2 as a shared feature extractor other agents can draw on,
rather than giving it its own prediction/vote in fusion.

**Why:** DINOv2 provides strong general-purpose visual features but wasn't trained for
deepfake detection specifically — using its raw embeddings as a "vote" would conflate
general visual similarity with forensic evidence. It's more useful as infrastructure
(e.g. feeding embeddings into the GAN or VAE agents) than as an agent in its own right.
This may be revisited once a detection head is trained on top of it.

---

## 5. Checkpoints excluded from Git

**Decision:** Store all model checkpoints locally under `checkpoints/`, git-ignored.

**Why:** Checkpoints are large binary files that don't belong in version control —
they bloat repo size and history, and are reproducible from documented download
sources rather than needing to be versioned themselves.

---

## 6. Third-party repositories wrapped, not modified

**Decision:** Vendor DIRE, UniversalFakeDetect, and DINOv2 as-is (with internal `.git`
folders removed), and write custom wrapper code around them instead of editing their
internals.

**Why:** Keeps upstream repos diffable against their original source for debugging and
upgrades, avoids merge conflicts if upstream is ever re-pulled, and forces a clean
separation between "vendored model code" and "our framework code" — which is exactly
what the `BaseAgent` interface is meant to formalize.

---

## 7. Evidence fusion instead of majority voting

**Decision:** Fuse agent outputs via a weighted evidence model rather than simple
majority voting.

**Why:** Majority voting treats every agent's vote as equally informative regardless of
confidence or relevance to the specific image. A GAN agent's "real" vote on a diffusion
image, for instance, isn't meaningful evidence either way. Fusion needs to weigh
per-agent confidence, feature embeddings, and artifact-specific evidence so that
agents "abstain" (via low confidence) rather than casting a misleading vote.

---

## 8. Shared `BaseAgent` interface

**Decision:** Every agent — working or planned — implements a common `analyze()`
interface returning `{prediction, confidence, heatmap, features, reasoning}`.

**Why:** This is what makes the system genuinely modular rather than modular in name
only. New SOTA detectors can be swapped in later without touching the pipeline runner,
fusion module, or explainability layer, as long as they conform to this contract.

---

## Open decisions (not yet made)

- Final model choice for the GAN Agent (Fingerprint ViT vs. GAN fingerprint detector
  vs. a newer CVPR 2025 model) — pending evaluation.
- Exact fusion algorithm (rule-based weighted confidence vs. a learned fusion model) —
  currently leaning rule-based for v1, learned fusion as a v2 upgrade.
- Whether DINOv2 eventually gets its own detection head and becomes a full agent.

---

## 9. DIRE agent disabled — root cause identified, environment-blocked, not a wrapper bug

**Decision:** Disable `diffusion_agent_dire` (`enabled: false`) rather than
attempt a repair on this server.

**What was actually happening:** DIRE (Diffusion Reconstruction Error)
requires a two-stage pipeline — (1) reconstruct the image through a
diffusion model's forward/reverse process to produce a residual "DIRE
image," then (2) classify *that* residual. `checkpoints/dire/` only ever
contained the stage-2 classifiers. Stage 1 was never run. Every result
DIRE produced, including the original single-image verification, was the
classifier scoring a raw photo it was never trained to see.

**Evidence:** Tested across 5 unrelated images (3 real-labeled, 2
fake-labeled, 3 different source datasets). `celebahq_sdv2.pth` returned
exactly `1.0000` every time; `lsun_iddpm`/`imagenet_adm` returned exactly
`0.0` every time — a near-constant, input-invariant output regardless of
what image was fed in. Confirmed directly against `demo.py` (bypassing our
wrapper entirely) — same behavior, ruling out a wrapper bug.

**Why it's not being fixed right now:** Stage 1 (`compute_dire.py`) hard-
requires `mpi4py` and a working MPI runtime (`MPI.COMM_WORLD`,
`dist_util.setup_dist`) — no such runtime exists on this server
(`which mpirun` returns nothing), and this account has no sudo access
(confirmed via `sudo -l`) to install one. This is a genuine environment
blocker, not a time/effort tradeoff — there is no path to fix this on the
current server.

**Path forward, if ever revisited:** Needs a different machine with root
access to install an MPI runtime, plus a separate domain-matched diffusion
checkpoint (~2GB+) per classifier checkpoint already vendored, plus
adapting `compute_dire.py`'s batch/distributed invocation for single-image
use. Not attempted here given `universal_agent_ufd` and `auxiliary_agent`
are both genuinely discriminating today.
