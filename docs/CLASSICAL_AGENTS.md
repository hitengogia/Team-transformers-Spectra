# Classical Agents, Domain Guard, Fusion v1.1 — Test Results & Integration

Everything here was actually tested before being handed over, not just
written and assumed correct. Here's exactly what was tested, what broke,
what got fixed, and what's still genuinely untested.

## 1. GAN / VAE / Compression agents — why classical, not ML

No per-generator-family labeled data exists in this project's datasets
(confirmed earlier: searched for FF++'s NeuralTextures/Deepfakes
subfolders, found none survived preprocessing). Training real GAN/VAE
specialist classifiers isn't possible without that data. These three
agents use classical (non-ML) forensic signal-processing techniques
instead — legitimate, documented in the forensics literature, and need
zero training data:

- **GAN Agent**: FFT spectral periodicity — targets checkerboard artifacts
  from transposed-convolution upsampling
- **Compression Agent**: Error Level Analysis (ELA) — recompression
  response inconsistency
- **VAE Agent**: high-frequency energy ratio — targets VAE-characteristic
  over-smoothing

### A real bug found and fixed during testing

Built 4 synthetic test images (noisy/random, smooth gradient, a hand-made
checkerboard pattern, and a deliberately double-compressed image) and ran
all three agents against them before shipping. The checkerboard image —
built specifically to have obvious periodic structure — should have
triggered the GAN agent's *highest* score. It scored the *lowest*
(0.02, "very real"). Root cause: `peak_energy` computed a percentile over
the whole spectrum array including thousands of exactly-zero masked
pixels, while `median_energy` correctly filtered to nonzero values only —
an inconsistency between two lines of my own code. Fixed by applying the
same `[masked > 0]` filtering to both. Re-tested: checkerboard now scores
meaningfully higher (peak_ratio 1.64 vs ~1.1 for non-periodic images).

**The default threshold (2.2) is calibrated from this synthetic test
only, not real GAN samples** — none were available to test against. If
you get access to real GAN-generated images (the earlier progress
summary mentioned `/DATA/dl_grp_20/dffd/stylegan_celeba` on this server,
though that belongs to a different group — get permission first), re-run
a calibration pass and update the default in `gan_agent.py`.

### A real limitation confirmed, not just theorized

Testing also showed the Compression Agent's plain-noise test image scored
a *higher* (more "fake") ELA error than the deliberately double-compressed
test image — backwards from what you'd want from a pure tampering
detector. This is a well-documented, known limitation of whole-image ELA
(texture-heavy content responds more to recompression than smooth content
does, independent of tampering) — confirmed here directly rather than
just cited from literature. The agent's own reasoning text now surfaces
this caveat automatically whenever its confidence is high, so a user
sees it, not just a developer reading source.

### VAE Agent — deliberately the weakest signal

Its confidence output is intentionally compressed toward the middle of
the range (clipped to 0.15–0.75, vs. GAN/Compression's wider range) — see
its docstring for why. This isn't a bug, it's a deliberate choice given
how many innocent explanations "smoother than typical" has.

## 2. Out-of-domain guard — NOT functionally tested

`fusion/domain_guard.py` only got `py_compile` syntax-checked, not run
against real images or the real CLIP checkpoint — this sandbox doesn't
have `clip`/torch/the cached ViT-L/14 weights available. **Test this for
real before trusting it.** Specifically, test it against the painting
image that motivated building it in the first place:

```bash
python3 -c "
from fusion.domain_guard import DomainGuard
g = DomainGuard(use_cpu=False)
g.load_model()
result = g.check('/path/to/the/rabbit/painting.webp')
print(result)
"
```

Expect `is_face_photo: False`, `top_label` something like "a painting or
illustration." If it doesn't behave that way, the prompt set or threshold
in `domain_guard.py` needs adjusting — don't deploy it into the real
pipeline until you've confirmed this works on at least the one image that
motivated it.

## 3. Fusion v1.1 — accuracy-weighting, tested against the real logged case

Re-ran the exact disagreement case from your actual session logs
(`auxiliary_agent`: fake, 78.5%, correct vs. `universal_fake_detect`:
real, 0.15%, incorrect — ground truth was fake):

| Scenario | Fused confidence | Verdict |
|---|---|---|
| v1 (confidence-only) | 0.2867 | real (**wrong**) |
| v1.1, with a *hypothetical* 65% accuracy for universal_fake_detect | 0.4213 | real (**still wrong**, but much closer to flipping) |

**Honest read on this:** the fix demonstrably works as designed — it
correctly identified `auxiliary_agent` as more trustworthy (weight 0.345
vs 0.299, reversed from v1's 0.570 vs 0.997) and moved the fused
confidence substantially toward the correct answer. But it did **not**
fully flip the verdict in this test, because I used a made-up 65% for
`universal_fake_detect` — I don't have its real accuracy number. Whether
this actually fixes real disagreements depends entirely on running
`scripts/eval_agent_accuracy.py` and getting the real number. Don't
assume this is "solved" until that's done.

## Integration steps

### 1. Merge the new agent config
`configs/agents_yaml_snippet_classical.yaml` → paste under `agents:` in
your real `configs/agents.yaml`.

### 2. Get universal_fake_detect's real accuracy
```bash
python scripts/eval_agent_accuracy.py \
    --agent-id universal_agent_ufd \
    --val-root /DATA/spectra_datasets/processed/val \
    --output checkpoints/agent_accuracy.json
```
Also worth re-running for `auxiliary_agent` for consistency (should land
close to the 0.8024 from training, on a different split):
```bash
python scripts/eval_agent_accuracy.py \
    --agent-id auxiliary_agent \
    --val-root /DATA/spectra_datasets/processed/val \
    --output checkpoints/agent_accuracy.json
```

### 3. Wire v1.1 fusion into pipeline_manager.py
The `fuse(results)` call already there (from the previous integration)
needs one small change:
```python
from fusion.evidence_fusion import fuse, load_agent_accuracies
# ...
results["fusion"] = fuse(results, load_agent_accuracies())
```

### 4. Test the domain guard for real (see section 2 above) before wiring
it into `api_server.py`/`run_demo.py`. Once confirmed working, the
integration point is right before `pipeline.run(image_path)` — if
`guard.check(image_path)["is_face_photo"]` is `False`, return
`build_not_applicable_response(domain_result)` instead of running the
pipeline.

### 5. Verify everything together
```bash
python scripts/run_demo.py --image /DATA/spectra_datasets/processed/test/fake/diffusionface_sd15__000025.png
```
Expect 6 keys now: `universal_fake_detect`, `auxiliary_agent`,
`gan_agent`, `vae_agent`, `compression_agent`, `fusion`.
