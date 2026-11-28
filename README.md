# TRUVO website

Marketing website for TRUVO, built with **Astro 7** and **React islands**, plus Three.js, GSAP and Motion for the 3D and animation layer.

> Status: production rebuild in progress (branch `feat/production-rebuild`). The public pages still carry the legacy "Nexus Lab" branding until phase P1. See `docs/IMPLEMENTATION_PLAN.md`.

## Requirements

- Node.js ≥ 22.23.4 (`.nvmrc` pins 24)
- npm 11

## Commands

```bash
npm ci                 # reproducible install from package-lock.json
npm run dev            # http://127.0.0.1:4321 (localhost only)
npm run build          # static build to dist/ + artifact scan (scripts/verify-dist.mjs)
npm run preview        # serve dist/
npm run check          # format, lint, types, unit tests + coverage, build (same as CI)
npm run test:e2e       # Playwright (build first)
```

## Documentation

- `docs/IMPLEMENTATION_PLAN.md`: audit validation, baseline, phases, open business inputs
- `docs/ARCHITECTURE.md`: ADR-001, toolchain, conventions
- `docs/TESTING.md`: test layout, helpers, quality ratchets
- `DEPLOYMENT.md`: deployment notes (rewritten in P5 with hosting decision R-9)

## Confidential material

Business documents (contracts, trackers, proposals) must not live in this repository. `.gitignore` blocks Office files, and every build fails if such files or secrets reach `dist/`. The existing `Buissnes Suit/` folder is removed once it has been preserved elsewhere (plan item R-14).
