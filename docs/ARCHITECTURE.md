# Architecture

## ADR-001 — Astro 7 with React islands

- **Status:** Accepted 2026-11-28 (plan approval). Implemented incrementally from P0.
- **Context, options and rationale:** see `docs/IMPLEMENTATION_PLAN.md` §3.
- **Decision:** Astro 7 static output. Interactive and 3D parts stay React and hydrate as islands. One serverless endpoint (P4) handles the contact form.

### Migration state

| Phase        | Rendering                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0           | `src/pages/index.astro` mounts the legacy `App` as **one** `client:only="react"` island. Behaviour is unchanged from the Vite SPA.                                                                                                                                                                                                                                                                                                                                                                              |
| P2 (current) | Every section is **server-rendered to HTML**. Static parts are `.astro` (hero copy, capability strip, CTA band, contact). Interactive sections reuse the existing React components as islands: Header `client:load`; hero 3D and hero CTA `client:idle`; Services, Work, Approach, About, Reviews, Footer, contact form and CTA buttons `client:visible` (600 px early). Page-level scroll choreography and in-page anchor handling live in `src/features/page/choreography.ts`. The hero entrance is CSS-only. |
| P3           | 3D scenes hydrate on idle/visible with static fallbacks and a shared lifecycle.                                                                                                                                                                                                                                                                                                                                                                                                                                 |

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

## Rendering rules (P2)

- **Hydration safety:** hooks that read the browser must use `useSyncExternalStore` with a server snapshot (`useMediaQuery`, `useQualityProfile`). The server snapshot reports _no WebGL_, so the HTML contains the static fallback and the 3D scene mounts after hydration.
- **No functions across the island boundary:** islands only receive serializable props. In-page links work without callbacks through the delegated handler in `choreography.ts`, which also moves focus to the target section.
- **Styles:** `src/styles/index.css` imports 16 files in the original cascade order. The split was verified byte-identical to the former `styles.css`. Accessible colour tokens are `--truvo-orange-strong` (`#D92A00`, CTA fills behind white text, 4.9:1) and `--truvo-orange-ink` (`#C42400`, orange text on light surfaces, 5.3:1). Brand `#FA3002` stays for accents and large type on dark surfaces (5.2:1). The minimum font size is 12 px.
