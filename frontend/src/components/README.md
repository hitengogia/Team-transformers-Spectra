# components/

Phase 2 target structure:

- `ui/` — shadcn/ui primitives (Button, Card, Badge, etc.), generated via CLI, not hand-rolled.
- `layout/` — Navbar, Sidebar, Footer, ThemeToggle.
- `upload/` — Upload dropzone, preview, metadata display.
- `analysis/` — Timeline, Logs panel, status badges, elapsed timer, queue animation.
- `results/` — AgentCard, FeatureCard, Heatmap, VerdictBadge, ConfidenceBar (the signature spectrum element — see docs/DESIGN.md).
- `charts/` — Confidence bar chart, radar chart, checkpoint score chart (Recharts wrappers).
- `report/` — Download/Share/Export controls.
- `feedback/` — Skeletons, Loading, ErrorBoundary.

Every component in `results/` and `charts/` must render correctly for an
arbitrary agent count (0 to N) — see src/types/agent.ts. Don't hardcode the
five known agent names anywhere in JSX; iterate `Object.entries(analysis)`.
