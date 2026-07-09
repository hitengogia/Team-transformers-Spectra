# Spectra — Design System (Phase 1 tokens)

This is the design brief every later phase (landing, dashboard, results, charts)
builds against. Don't improvise new colors/type mid-build — extend this file
first, then use it.

## Why this direction, not the generic "AI dashboard" look

Spectra's actual subject is spectral/forensic analysis — the name is literal.
The signature visual idea is a **spectrum**: confidence isn't a single color,
it's a gradient position, the same way a forensic scientist reads a
wavelength. That's the one idea everything else stays quiet around.

Avoided on purpose: warm cream + serif + terracotta (generic "AI product"
default), near-black + single acid accent (generic "dark dashboard" default).
Instead: a cold, instrument-panel dark theme with the spectrum gradient as the
only saturated element — everything else is desaturated slate.

## Color

| Token | Hex | Use |
|---|---|---|
| `--bg-base` | `#0A0D12` | App background |
| `--bg-panel` | `#12161F` | Cards, panels |
| `--bg-panel-raised` | `#181D28` | Hover/active panel state |
| `--border-hairline` | `#242A38` | 1px dividers, card borders |
| `--text-primary` | `#E8EAED` | Headings, primary text |
| `--text-secondary` | `#8A94A6` | Body, labels |
| `--text-tertiary` | `#565F70` | Captions, timestamps |
| `--spectrum-cold` | `#4FD1E8` | Low-confidence-fake / "real" end |
| `--spectrum-mid` | `#A78BFA` | Midpoint |
| `--spectrum-hot` | `#F5A623` | High-confidence-fake |
| `--signal-real` | `#3DDC84` | Real verdict, success states (sparingly) |
| `--signal-fake` | `#F5484B` | Fake verdict, error states (sparingly) |

The `--spectrum-*` trio forms a single CSS gradient (`spectrum-gradient` in
Tailwind config) used for: confidence bars, the radial risk meter, and agent
card accent edges. It is the one recurring signature element — don't
introduce a second gradient elsewhere.

## Type

- **Display / headings:** Space Grotesk — geometric, slightly technical, not
  a default AI-product serif.
- **Body:** Inter — neutral, high legibility at small sizes for dense
  forensic data.
- **Data / mono:** IBM Plex Mono — used specifically for anything that reads
  as "raw evidence": confidence scores, checkpoint names, agent IDs, hashes,
  timestamps. This is what makes agent cards feel like instrument readouts
  rather than marketing cards.

## Layout concept: the evidence board

Not a generic SaaS dashboard grid. Cards read as **evidence tags**: hairline
border, a single clipped corner (4px diagonal cut via `clip-path`), a thin
left-edge spectrum accent bar indicating that agent's confidence. Section
labels use eyebrow-style mono captions (`AGENT_04 // GAN_FINGERPRINT`) rather
than plain headings — this is earned by the subject matter (a forensic
report has case-file labeling conventions), not decoration for its own sake.

```
┌─ AGENT_01 // DIFFUSION_DIRE ──────────┐
│▌ prediction: FAKE          conf 1.00  │
│▌ ──────────────spectrum bar────────── │
│▌ reasoning text, 2 lines max, mono... │
└────────────────────────────────────────┘
```

## Motion

One orchestrated moment, not scattered effects:
- Landing hero: staged reveal (headline → architecture diagram draws in →
  agent cards fade up in sequence).
- Analysis screen: the pipeline timeline is the motion centerpiece — agents
  light up along a horizontal track as they complete. Everything else is
  still.
- Respect `prefers-reduced-motion` everywhere.

## Signature element

**The spectrum confidence bar.** Every place a confidence score appears
(agent cards, overall verdict, checkpoint breakdown), it's rendered as a
horizontal position on the cold→mid→hot gradient, not a generic progress
bar or a percentage in isolation. This is what ties the whole UI back to
the project's name and its actual mechanism (aggregating signal across a
spectrum of forensic checks).
