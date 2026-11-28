# Testing

## Commands

| Command                                                                                       | What it runs                                                                                 |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `npm test`                                                                                    | Vitest unit and component tests (jsdom; `// @vitest-environment node` for Node-only modules) |
| `npm run test:coverage`                                                                       | The same, with V8 coverage and the gates below                                               |
| `npm run test:e2e`                                                                            | Playwright against `astro preview` (run `npm run build` first)                               |
| `PW_CHANNEL=chrome npm run test:e2e -- --project=desktop-chromium --project=android-chromium` | Local run using the installed Google Chrome, with no browser download                        |
| `npm run check`                                                                               | Everything CI's quality job runs                                                             |

Playwright projects: `desktop-chromium`, `software-gl-chromium` (Chrome forced onto SwiftShader; runs `software-gl.spec.ts` only), `desktop-firefox`, `desktop-webkit`, `tablet-webkit` (iPad), `iphone-webkit` (iPhone 15), `android-chromium` (Pixel 7). These are **browser emulation**, not physical-device results.

**WebGL coverage note:** GitHub's Linux runners have no GPU. Their browsers report software renderers (SwiftShader / llvmpipe), so since the fix below the site deliberately shows its static fallback there. **CI therefore verifies the fallback path. The live WebGL scenes are only exercised by local runs on real GPUs** (`PW_CHANNEL=chrome npm run test:e2e`). P3 adds dedicated scene-lifecycle tests.

## Test helpers

- `tests/setup/vitest.setup.ts`: jest-dom matchers, controllable `matchMedia` (`setMediaQueries`, `resetMediaQueries`), IntersectionObserver/ResizeObserver stubs, and `getContext` returning `null` (jsdom has no WebGL, so components take their fallback path).
- `tests/e2e/support/fixtures.ts`: `pageErrors` fixture, `disableWebGL(page)`, `blockThirdParty(page)`.

## Quality ratchets (temporary, each with an owner phase)

These are measured baselines that **may only get stricter**. None of them hides a failure. Each one is listed here so it can't be forgotten.

| Ratchet                                                     | Current                                                                                                                                                                                  | Target / phase                                                                                                                     |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Coverage gates                                              | Per-module gates for tested modules (`src/lib/utils.ts`, `src/lib/qualityProfile.ts`, `scripts/lib/**`). Overall statements are 8.5 %, because the 3D/section modules have no tests yet. | Global ≥ 80 % (≥ 90 % branches for contact/security/env) switched on in P7. Each phase adds per-module gates as modules get tests. |
| axe serious/critical                                        | `tests/e2e/a11y-baseline.json`: `color-contrast` ≤ 36 nodes, `label-content-name-mismatch` ≤ 3 nodes (audit A-16; was 39/4 in P0)                                                        | Empty in P2. Then any serious/critical violation fails.                                                                            |
| Playwright `expect` timeout                                 | 15 s, because the legacy client-only app hydrates slowly under parallel CPU load (baseline TBT 9 s)                                                                                      | Back to the 5 s default in P2 (server-rendered content)                                                                            |
| TS `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` | off                                                                                                                                                                                      | on after P3 (see `ARCHITECTURE.md`)                                                                                                |

## Regression tests added in P0

| Audit / change                                                                                                                       | Test                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| A-12: `useQualityProfile` re-rendered every 3D component on every resize                                                             | `src/lib/qualityProfile.test.ts` › "does not re-render on resize when the profile is unchanged". Failed before the fix (2 renders vs 1).      |
| Work filter: active-card reset moved from an effect into the click handler                                                           | `src/components/WorkSection.test.tsx`                                                                                                         |
| Approach static mode: moved from setState-in-effect to a render-time adjustment                                                      | `src/components/ApproachSection.test.tsx`                                                                                                     |
| Approach mobile cards: click-only `<article>` removed (keyboard users already have the stage buttons)                                | `ApproachSection.test.tsx` › "uses keyboard-operable stage pills…"                                                                            |
| Confidential files and secrets must never ship                                                                                       | `scripts/lib/scan-dist.test.mjs`, plus `verify-dist` runs after every `npm run build`                                                         |
| CI run 46177778245 at `7cb3f44`: with software WebGL the 3D scenes froze the main thread for over 15 s, so the page was unresponsive | `qualityProfile.test.ts` › "software renderers fall back to static visuals" (7 cases, failed before the fix); `tests/e2e/software-gl.spec.ts` |
