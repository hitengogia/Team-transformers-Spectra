# Spectra Frontend

Explainable multi-agent deepfake investigation UI. Built against the backend
contract in `docs/ROADMAP.md`. Phases 1–7, 9–10 are complete; Phase 8 (real
API wiring) is blocked on the backend repo — see `docs/ROADMAP.md`.

## Stack

Next.js 14 (App Router) · TypeScript (strict) · Tailwind CSS · Framer Motion
· shadcn/ui · React Query · Axios · Recharts · React Dropzone · Lucide

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. `NEXT_PUBLIC_USE_MOCKS=true` by default, so the
full flow works with zero backend running.

## Project structure

```
src/
  app/            Routes (App Router) — one folder per required page
  components/     Phase 2+, see components/README.md
  hooks/          Phase 2+, see hooks/README.md
  context/        Phase 2+, see context/README.md
  lib/            api.ts (backend client), utils.ts
  types/          agent.ts, api.ts — the schema contract, source of truth
  mocks/          Realistic mock data (from the actual verified DIRE run)
docs/
  DESIGN.md       Design tokens — colors, type, layout concept, signature element
  ROADMAP.md      10-phase build plan and current status
```

## Design system

See `docs/DESIGN.md` before touching any visual code in Phase 2+. Don't
introduce new colors/fonts ad hoc — extend that file first.

## Backend integration status

No live backend yet. See `docs/ROADMAP.md` → "Phase 8 blocker" for exactly
what's missing and how to flip from mocks to the real API once it exists.
The companion FastAPI wrapper for `PipelineManager` is delivered alongside
this frontend (`spectra-api/`).
