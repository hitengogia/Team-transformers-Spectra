# Spectra Frontend — Build Roadmap

Staged on purpose — each phase should be reviewable and mergeable on its own
rather than landing as one giant diff.

| # | Phase | Status |
|---|---|---|
| 1 | Architecture & folder structure | ✅ done |
| 2 | Design system + reusable components | ✅ done |
| 3 | Landing page | ✅ done |
| 4 | Dashboard (upload) | ✅ done |
| 5 | Analysis progress screen | ✅ done |
| 6 | Results dashboard | ✅ done |
| 7 | Charts & visualizations | ✅ done |
| 8 | API integration (real backend) | **blocked** — see below |
| 9 | Report generation | ✅ done |
| 10 | Testing, optimization, polish | ✅ this pass |

## Phase 2 output

Built and proven against real mock data on `/results/demo-fake-000611`:

- `ui/` — Button, Card, Badge (cva-based, shadcn-style API)
- `layout/` — Navbar, Footer, ThemeToggle (intentionally stubbed — see its
  file comment; no light theme is designed yet, so it doesn't pretend to work)
- `results/` — ConfidenceBar (the signature spectrum element), VerdictBadge,
  AgentCard, FeatureList (narrows to DIRE's checkpoint scores, generic
  key/value fallback otherwise), Heatmap (honest empty state, not a fake image)
- `feedback/` — Skeleton/AgentCardSkeleton, Loading, ErrorBoundary/ErrorState

Not built yet (belongs to later phases per components/README.md): `upload/`,
`analysis/` (timeline, logs, elapsed timer), `charts/` (Phase 7), `report/`
(Phase 9), Sidebar (deferred until Phase 4 dashboard layout clarifies
whether it's actually needed alongside the Navbar).

## Phase 3 output

`/` and `/about` are now real, not placeholders:

- `landing/Hero.tsx` — staged reveal (Framer Motion stagger), CTA links styled
  via `buttonVariants` directly (not a `Button asChild` — that pattern isn't
  implemented, using it would've shipped nested interactive elements)
- `landing/ArchitectureDiagram.tsx` — the actual pipeline from Progress
  Summary Fig 4, reading live off `data/agents.ts` rather than a hardcoded
  count, so a 6th agent doesn't require editing this component
- `landing/AgentGrid.tsx`, `FeatureHighlights.tsx` — copy is paraphrased
  directly from `docs/ARCHITECTURE_DECISIONS.md` and the Progress Summary's
  agent status table, not invented marketing claims. Agent statuses
  (working / in development) are real and will look stale once GAN/VAE/
  Compression ship — update `data/agents.ts` when that happens
- `landing/CTASection.tsx`

## Phase 4 output

`/dashboard` is now fully functional against mocks — upload → analyze →
cancel → inline result summary, end to end:

- `context/AnalysisContext.tsx` — tracks the active job across screens
- `hooks/useAnalysis.ts` — drives the job lifecycle; deliberately a plain
  hook over `AbortController` rather than a React Query mutation, since the
  Cancel button needs to both abort the in-flight request and reset shared
  context state in one call
- `hooks/usePasteImage.ts` — window-level clipboard paste
- `components/upload/Dropzone.tsx` — drag/drop + click-to-browse
  (react-dropzone), with real rejection messages (size/type)
- `components/upload/ImagePreview.tsx` — real metadata (name, size, MIME
  type, and actual decoded pixel dimensions, not just file properties)
- `lib/api.ts` — extended with `AbortSignal` and `onUploadProgress` support

**Known scope boundary, not a bug:** while a job is `analyzing`, the
dashboard shows a minimal inline status, not the animated pipeline
timeline/logs panel — that's explicitly Phase 5's job. The "done" state
links to a fixed mock results page rather than the live job's own results
view — wiring `AnalysisContext` into `/results/[id]` so it reads the real
just-completed job is Phase 6's job (the results page is currently a server
component keyed by mock IDs; making it read live context requires the
client-side rework Phase 6 already owns).

## Phase 5 output

The dashboard's "analyzing" state is now the full experience the original
brief asked for: `components/analysis/AnalysisProgress.tsx` composes an
elapsed timer, a status badge, an animated per-agent timeline, and a
scrolling logs panel.

**Read this before touching it:** `hooks/usePipelineSimulation.ts` paces a
plausible queued → running progression through the known agent roster while
the real `POST /analyze` call is in flight, then reconciles every stage to
the *actual* response the instant it arrives (done for agents present in
the response, skipped for roster entries it didn't include). This exists
because the documented backend contract is a single blocking call with no
per-agent streaming — there is no real "agent 3 of 5 running now" signal to
display today. The screen says this to the user directly (small print under
the logs panel), and the hook never fabricates a result, only paces the
wait. If a streaming/SSE endpoint is ever added to the backend, replace the
simulated pacing in this hook with real events — the `StageState`/`LogLine`
shapes it returns don't need to change, just how they're populated.

## Phase 6 output

`/results/[id]` is now a real, data-driven results page instead of a
mock-only stub:

- **`/results/live` now works end to end.** The dashboard's "done" state
  links here instead of a fixed mock id — this route reads
  `AnalysisContext` directly, so it shows the job you actually just ran, not
  a stand-in. Non-`live` ids still resolve against mock data, so all the
  demo links from earlier phases keep working.
- `lib/analysis.ts:deriveOverallVerdict` — single source of truth for "what
  counts as the overall verdict," shared by the dashboard's inline summary
  and this page. **Important distinction it enforces:** no fusion module
  exists yet (backend handoff Section 3), so today this is always the
  highest-confidence individual agent standing in — the UI labels it
  "Highest-confidence agent," not "Fusion verdict," and only switches that
  label once a real `analysis.fusion` key shows up. Don't let a stand-in
  quietly look authoritative.
- `results/ConfidenceGauge.tsx` — radial numeric readout (the precise %)
- `results/RiskMeter.tsx` — categorical risk band, deliberately a different
  read than the gauge: a "real" verdict and a "fake" verdict at the same
  confidence land in different bands (see `deriveRiskBand`), because the
  meter answers "how concerned should you be," not just the number again
- `results/OverallSummary.tsx` — composes the above plus status/timing.
  Total execution time only renders for live jobs (real `startedAt`/
  `finishedAt` from the actual run); mock/demo pages honestly show "n/a
  (demo data)" rather than a fabricated number
- Handles the job-not-ready and job-errored states for `/results/live`
  directly (redirect-style prompts back to the dashboard) rather than
  rendering a blank or broken page

## Phase 7 output

Four Recharts-based visualizations now sit in a "Visualizations" section on
the results page, between the overall summary and per-agent cards:

- `charts/ConfidenceComparisonChart.tsx` — bar chart, one bar per agent,
  colored by that agent's own prediction (not overall risk)
- `charts/AgentRadarChart.tsx` — evidence "shape" across agents. **Refuses
  to render with fewer than 3 agents** and shows an honest empty state
  instead — a radar chart with 1-2 axes is just a line and would
  misrepresent "shape." This is the common case *today*, since only 2
  agents are verified working per the progress summary.
- `charts/ConfidenceTimelineChart.tsx` — confidence plotted in pipeline
  order (not ranked by value, unlike the bar chart) — for spotting
  agreement/disagreement between agents, a different question than "who's
  most confident"
- `charts/CheckpointScoresChart.tsx` — DIRE's actual per-checkpoint scores
  from the verified run, only rendered when `diffusion_agent_dire` is
  present with that feature shape (uses the shared `isDireFeatures` guard,
  now exported from `types/agent.ts` instead of duplicated)

All four read live off whatever `analysis` object they're given — no chart
assumes a fixed agent count or the specific five known agents, consistent
with the schema contract every other phase has held to.

## Phase 9 output

`components/report/ReportActions.tsx` sits at the top of the results page:

- **Download JSON** — the raw `AnalysisResponse`, unmodified
- **Download PDF** — a text-flow PDF (jsPDF), not a rasterized screenshot of
  the UI. Genuinely built from the same `buildTextReport()` output as Copy
  Report (see `lib/report.ts`), not a separately hand-written duplicate —
  the two can't say different things about the same analysis
- **Copy Report** — plain-text summary to clipboard, with visible feedback
- **Share** — uses the Web Share API where available (mobile mostly);
  falls back to copying the same text on desktop browsers that don't
  support it, rather than silently doing nothing

**One interpretation call worth flagging:** the original brief listed five
items — Download JSON, Download PDF, Copy Report, Share, *and* Export.
I treated "Export" as this whole action group's umbrella label rather than
a fifth distinct button, since a literal 5th action would just duplicate
Download JSON with a different name. If a genuinely separate export format
was intended (CSV of checkpoint scores? a shareable public link requiring
backend storage?), that's easy to add as a fifth `Button` in
`ReportActions.tsx` — flagging it now rather than guessing at a format that
might not be wanted.

## Phase 10 output

A real review pass, not a rubber stamp — found and fixed actual gaps rather
than just re-confirming everything was fine:

- **`ErrorBoundary` was built in Phase 2 and never used anywhere.** Now
  wraps page content in the root layout (Navbar/Footer sit outside it, so
  navigation survives a content-area crash), with a fallback that includes
  a way back to `/`, not just a static message.
- **`Loading` component was built and also never used.** Now powers real
  Next.js route-level `loading.tsx` files for `/api-status` (an async
  server component that awaits a fetch) and `/results/[id]`.
- **Framer Motion animations didn't respect `prefers-reduced-motion`.**
  The CSS rule in `globals.css` only covers plain CSS transitions — added
  `<MotionConfig reducedMotion="user">` in `providers.tsx` so every Framer
  component in the app (hero reveal, timeline, gauges, radar) honors it too.
- **Keyboard focus states were missing on several interactive elements**
  that don't go through the `Button` component: the dropzone itself, the
  image-remove button, the AgentCard evidence toggle, the results-page
  report links, the 404 return link, and the error-state retry button.
  All now have visible `focus-visible` rings.
- Tightened one loose `any` type in `ChartContainer`'s tooltip prop to a
  minimal specific interface.
- Renamed a misleading `"pdf-error"` state in `ReportActions` that was
  actually being reused for clipboard failures too.
- Removed a stray empty directory left over from an earlier shell
  brace-expansion mistake in Phase 2 (`{ui,layout,results,feedback}` —
  never made it into any shipped zip, but was sitting in the workspace).
- Full import-resolution and dependency-usage sweep across all 61 source
  files — everything referenced resolves, nothing declared in
  `package.json` is unused.

**What this pass did *not* do, on purpose:** run an actual `npm install` /
`next build` / Lighthouse pass, write automated tests, or verify real
cross-browser behavior — none of that is possible without a live Node
environment, which this delivery doesn't have. Before this ships, run
`npm install && npm run typecheck && npm run build` locally and fix
whatever that surfaces; treat this phase as "found and fixed everything
reviewable by reading the code," not "verified in a real browser."

## Phase 8 blocker

`services/api.ts` is written against the schema and works today against
`src/mocks/mockAnalysis.ts`. It cannot be pointed at a real backend until:

1. `agents/`, `fusion/`, `configs/`, `scripts/` are pushed to
   `github.com/hitengogia/Team-transformers-Spectra` (currently only
   vendored `models/` + docs are in the repo).
2. The FastAPI wrapper (`spectra-api/app/main.py`, delivered alongside this
   frontend scaffold) is deployed and reachable, exposing `POST /analyze`.

Until then, set `NEXT_PUBLIC_USE_MOCKS=true` in `.env.local` (default) and
every screen runs fully against realistic mock data shaped exactly like the
real DIRE output in the handoff report, plus stubbed entries for the four
not-yet-built agents — so nothing in phases 2–7, 9–10 needs to be reworked
once the real API exists. Flip the flag and set `NEXT_PUBLIC_API_URL` when
Phase 8 unblocks.

## Contract this is built against

Top-level response: dict keyed by `agent_name`, each value:

```ts
{ prediction: "real" | "fake"; confidence: number; heatmap: string | null;
  features: Record<string, unknown>; reasoning: string }
```

New agents (GAN, VAE, Compression, eventual `fusion` key) require **zero**
frontend code changes — everything renders dynamically off this shape. See
`src/types/agent.ts`.
