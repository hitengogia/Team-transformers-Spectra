# Evidence Fusion — Integration

## Wire it in

I haven't seen `fusion/pipeline_manager.py`'s actual source (still not in
the shared repo/zip), so I'm not patching it blindly. In `run()`, right
before it returns the `results` dict, add one line:

```python
from fusion.evidence_fusion import fuse

# ... existing code that builds `results` ...

results["fusion"] = fuse(results)
return results
```

That's the entire integration — `fuse()` takes the exact dict shape
`PipelineManager.run()` already produces and returns one more
`AgentResult`-shaped entry to merge in under the `"fusion"` key, matching
what the frontend's `AnalysisResponse.fusion` field already expects.

Verify:
```bash
python scripts/run_demo.py --image /DATA/spectra_datasets/processed/test/fake/diffusionface_sd15__000025.png
```
You should now get a `"fusion"` key alongside the per-agent ones.

## A real limitation, found while testing this before shipping it

Tested `fuse()` against your actual logged results before handing it over
(not just trusting the logic on paper). Two things came out of that:

**1. On your real disagreement case — `auxiliary_agent` (fake, 0.7852,
correct) vs. `universal_fake_detect` (real, 0.0015, wrong) on a
ground-truth-fake image — fusion sided with `universal_fake_detect` and
got it wrong.** Why: `universal_fake_detect`'s confidence was closer to
the extremes (0.0015 vs. 0.5) than `auxiliary_agent`'s (0.7852 vs. 0.5),
so it got more weight — 0.997 vs. 0.570. **Confidence-weighting rewards
how sure an agent sounds, not how often it's actually right.** Those are
different things, and this fusion has no way to tell them apart yet.

**2. Confirms why disabling DIRE mattered beyond "it gives wrong
answers."** DIRE's constant `1.0` output (see `ARCHITECTURE_DECISIONS.md`
decision 9) would have received *maximum possible weight* on every single
image, regardless of correctness — actively worse than just ignoring it,
since it would dominate any fused verdict.

**Real path to fixing #1** (v1.1, not built here — flagging the direction
rather than guessing at implementation): weight each agent partly by its
own known validation accuracy (you already have this for
`auxiliary_agent`: 0.8024, saved in its checkpoint) in addition to
per-image confidence, not confidence alone. That needs a validation
accuracy number for `universal_fake_detect` too, which you likely don't
have yet since it came pretrained rather than trained by you. Worth
running your val split through it once, the same way `auxiliary_v1.pt`
was evaluated, before trusting fusion's real-world accuracy over either
agent individually.

## Files

- `fusion/evidence_fusion.py` — the module itself, pure logic, no model
  loading, no GPU dependency. Tested standalone with `python3 -m py_compile`
  and against your real logged agent outputs (see above) before shipping.
