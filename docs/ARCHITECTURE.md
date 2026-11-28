# Architecture

## ADR-001 — Astro 7 with React islands

- **Status:** Accepted 2026-11-28 (plan approval). Implemented incrementally from P0.
- **Context, options and rationale:** see `docs/IMPLEMENTATION_PLAN.md` §3.
- **Decision:** Astro 7 static output. Interactive and 3D parts stay React and hydrate as islands. One serverless endpoint (P4) handles the contact form.

### Migration state

| Phase        | Rendering                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| P0 (current) | `src/pages/index.astro` mounts the legacy `App` as **one** `client:only="react"` island. Behaviour is unchanged from the Vite SPA. |
| P2           | Sections become `.astro` components (server-rendered HTML). Only interactive parts stay islands.                                   |
| P3           | 3D scenes hydrate on idle/visible with static fallbacks and a shared lifecycle.                                                    |

## Toolchain (verified 2026-11-28/29)

| Tool       | Version                  | Notes                                                                                                          |
| ---------- | ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Node       | ≥ 22.23.4 (`.nvmrc`: 24) | required by Astro 7                                                                                            |
| Astro      | 7.4.x                    | Vite 8 / Rolldown                                                                                              |
| React      | 18.3                     | `@astrojs/react` 7 supports 18 and 19. The React 19 upgrade is deferred until the islands are refactored (P3). |
| TypeScript | 6.0.x                    | `typescript-eslint` supports `<6.1`, `@astrojs/check` supports `^6`                                            |
| ESLint     | 10 (flat config)         | `eslint-plugin-jsx-a11y-x` replaces `eslint-plugin-jsx-a11y`, which does not support ESLint 10                 |
| Vitest     | 5.1                      | jsdom 31                                                                                                       |
| Playwright | 1.65                     | Chromium, Firefox, WebKit + mobile emulation                                                                   |

## Conventions

- **Imports:** use the `@/` alias for anything outside the current folder. `../` imports are a lint error. Same-folder `./` imports are fine.
- **Types:** `import type` / inline `type` specifiers are enforced (`consistent-type-imports`).
- **Strictness:** `astro/tsconfigs/strictest`, except `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`, which are temporarily off. Turning them on today produces 361 errors, almost all in `BezierAnchorType`, `marker-text` and the 3D scenes, which P2–P3 rewrite. They are switched on when those modules are rebuilt. Do not add `!` assertions just to silence them.
- **React hooks:** the React Compiler rules (`react-hooks` v7 `recommended`) are errors. No setState in effect bodies, no ref reads/writes during render.
- **Formatting:** Prettier (single quotes, trailing commas, width 100). Line endings are LF (`.gitattributes`).
- **Tests sit next to the code** (`*.test.ts(x)`); e2e lives in `tests/e2e/`.
- **Feature-first layout** (target, introduced from P1/P2): `src/features/<feature>/`, `src/shared/{ui,three,motion,lib,styles}`, `src/content/`. See plan §4.

## Removed in P0 (confirmed dead code, no importers)

`src/components/codrops/**` (≈ 1 MB including an 860 KB inline HTML string and vendored GSAP/Lenis copies), `src/licenses/codrops/**`, `StickyShowcaseSection.tsx` (empty), `MethodFlowScene.tsx`, `ApproachGrowthGraph3D.tsx`, `HeroVisual.tsx`, `ServiceCard.tsx`, `components.json` (shadcn config without Tailwind), `FRONTEND_SKILL_NOTES.md`, the Vite entry files (`index.html`, `main.tsx`, `vite.config.ts`, `tsconfig.app/node.json`), and the direct `vite` / `@vitejs/plugin-react` dependencies (Astro provides them).
