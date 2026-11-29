# TRUVO Website — Production Implementation Plan

Status: **DRAFT — awaiting approval** (phase 6 of the implementation instructions).
Prepared: 2026-11-28. Nothing in this plan has been implemented yet.

---

## 1. Validated audit findings (phase 1)

Each audit finding was re-checked against the code. Corrections to the original audit are marked **[corrected]**.

| ID   | Finding                                                                                                                                                 | Status                                                                                                                                                                                                                                                                                                                                                                         | Evidence                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| A-01 | Site is branded "Nexus Lab"; zero "TRUVO" references in `src/`                                                                                          | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `grep -r TRUVO src index.html` → no hits; `public/assets/nexus-lab-*`             |
| A-02 | Contact form posts from browser, no spam/rate limit/server validation                                                                                   | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `src/components/ContactForm.tsx`                                                  |
| A-03 | Prod build silently drops leads when `VITE_CONTACT_ENDPOINT` unset                                                                                      | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `ContactForm.tsx` "preview" branch ships to production                            |
| A-04 | `mailto:hello@nexuslab.agency` wrong domain                                                                                                             | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `src/App.tsx:394`                                                                 |
| A-05 | No security headers / CSP                                                                                                                               | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | no `vercel.json`, no `_headers`                                                   |
| A-06 | Google Fonts third-party load                                                                                                                           | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `index.html`                                                                      |
| A-07 | Confidential docs in repo                                                                                                                               | **[corrected]** Lower risk than stated: the 3 trackers (cashflow, expense, project) are **empty templates**; legal files are **unfilled drafts**. No personal or financial data, no secrets found in history (`git grep` over all revisions). Still should leave the website repo.                                                                                             | `Buissnes Suit/` in commit `54e6c4f`                                              |
| A-08 | Legal jurisdiction                                                                                                                                      | **[corrected]** TRUVO is a **Sri Lanka-based, unregistered trading name** (Brand Guidelines, Company Profile). Applicable law is primarily the **Sri Lanka PDPA** (parts commencing 1 Jan 2027 per the Privacy Notice draft), plus GDPR only if EU visitors are targeted. Swiss nFADP / Impressum are **not** directly applicable; a "Legal notice" page is still recommended. | `TRUVO_Privacy_Notice_DRAFT.docx`                                                 |
| A-09 | ~1 MB dead code (codrops, StickyShowcaseSection, MethodFlowScene, ApproachGrowthGraph3D, HeroVisual, ServiceCard)                                       | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | no importers                                                                      |
| A-10 | Up to 5 concurrent WebGL contexts, no context-loss handling                                                                                             | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `HeroNexusScene`, 3× `WorkConceptCanvas`, `ApproachGrowthExperience3D`            |
| A-11 | Header setState + 5× getBoundingClientRect per scroll event                                                                                             | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `Header.tsx`                                                                      |
| A-12 | `useQualityProfile` re-renders all 3D components on every resize                                                                                        | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `src/lib/qualityProfile.ts`                                                       |
| A-13 | `ScrollTrigger.refresh()` on every nav click                                                                                                            | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `scrollToSectionHash`                                                             |
| A-14 | Reviews section renders in prod with zero approved reviews                                                                                              | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | all testimonials `status: 'demo'`                                                 |
| A-15 | Mobile menu: no Escape, no focus trap                                                                                                                   | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `Header.tsx`                                                                      |
| A-16 | 6–10 px text, low-contrast greys                                                                                                                        | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `styles.css`; Lighthouse `font-size`, `color-contrast` failing                    |
| A-17 | Services on site (4) differ from official service pillars (8)                                                                                           | **New**                                                                                                                                                                                                                                                                                                                                                                        | Brand Guidelines lists 8 pillars; process is Discover → Define → Create → Improve |
| A-18 | `vite`/`esbuild` dev vulns; dev server bound to `0.0.0.0`                                                                                               | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `npm audit`, `vite.config.ts`                                                     |
| A-19 | No lint, format, tests, CI                                                                                                                              | Confirmed                                                                                                                                                                                                                                                                                                                                                                      | `package.json`                                                                    |
| A-20 | Brand guide says "do not invent or redraw a symbol"; logo README says files are a "faithful vector recreation… not the original designer's source file" | **New — needs decision**                                                                                                                                                                                                                                                                                                                                                       | `TRUVO_High_Quality_Logo/README.txt`                                              |

## 2. Baseline (phase 2)

Current build: Vite 5.4.21, React 18.3.1, three 0.187, gsap 3.15.1, motion 14.14. Tests: **none exist**.

### Bundle (production, uncompressed / gzip)

| Asset                                  | Size     | gzip     |
| -------------------------------------- | -------- | -------- |
| `index.js`                             | 501.8 kB | 166.6 kB |
| `three.js`                             | 590.0 kB | 149.1 kB |
| `gsap.js`                              | 70.9 kB  | 28.0 kB  |
| `ApproachGrowthExperience3D.js` (lazy) | 21.3 kB  | 8.5 kB   |
| CSS                                    | 63.8 kB  | 12.7 kB  |
| Logos (PNG ×2)                         | 207 kB   | —        |

### Lighthouse 12 (lab, `vite preview` on localhost, Chrome headless, default throttling)

|         | Perf   | A11y | Best Pr. | SEO | FCP   | LCP       | TBT          | CLS   | Speed Index |
| ------- | ------ | ---- | -------- | --- | ----- | --------- | ------------ | ----- | ----------- |
| Mobile  | **34** | 96   | 96       | 100 | 3.6 s | **8.2 s** | **9,050 ms** | 0.019 | 5.4 s       |
| Desktop | **58** | 96   | 100      | 100 | 0.9 s | 1.8 s     | 1,940 ms     | 0.002 | 1.9 s       |

Main-thread JS boot-up: 18.7 s mobile / 4.6 s desktop — dominated by eager Three.js scene construction.
Failing audits include: render-blocking resources, unused JS, unsized images, colour contrast, font size, label/name mismatch, forced reflow.
These are **lab** numbers, not real-user data. The SEO score of 100 is misleading: the content is client-rendered, so crawlers that don't run JS see an empty `#root`.

## 3. Architecture decision (phase 4) — ADR-001

**Decision: Astro 7 (static output) + React islands, deployed with one serverless endpoint for the contact form.**

Compatibility verified on npm 2026-11-28: `astro@7.4.13` (stable since June 2026, Vite 8, requires Node ≥ 22.23 — local Node 24.12 ✔), `@astrojs/react@7.1.9` (supports React 18 and 19), `@astrojs/vercel@11.0.22`, `@astrojs/sitemap@3.7.6`. three/gsap/motion are framework-agnostic and run unchanged inside islands.

Why Astro:

- All marketing copy, legal pages, case studies and blog posts are rendered to static HTML. That fixes SEO and LCP at the source.
- The 3D scenes and animated CTAs stay React and hydrate only where they're used (`client:visible` / `client:idle`), so JS stops blocking first paint.
- Built-in i18n routing, content collections with zod schemas (content becomes data, validated at build time), and Actions/API routes for the form.

Rejected alternatives:

- **Keep Vite SPA + prerender plugin.** Fewer changes, but no i18n routing, content validation or server endpoint, and the hydration cost stays.
- **Next.js.** Heavier runtime for a content site, and there is no logged-in area that would justify it.

Supporting choices (each kept minimal):

| Concern       | Choice                                                                                                                           | Reason                                                                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Content/CMS   | Astro content collections (Markdown/JSON in git, zod-validated). Optional later: Keystatic (git-based admin UI)                  | No paid CMS, no extra infrastructure; content separated from code; editors can be added without migration                                        |
| Form backend  | Astro API route on Vercel Functions, zod validation, Turnstile verification, Resend email                                        | All free tiers                                                                                                                                   |
| Rate limiting | Vercel WAF rate-limit rule **plus** app-level limiter backed by Upstash Redis                                                    | In-memory limits are unreliable on serverless                                                                                                    |
| Spam          | Cloudflare Turnstile + honeypot + min-fill-time                                                                                  | Free; no cookies                                                                                                                                 |
| Booking       | Cal.com embed, lazy-loaded on click (consent-gated because it is third-party)                                                    | Requires TRUVO's Cal.com link                                                                                                                    |
| Analytics     | Vercel Web Analytics (cookieless), loaded only after consent                                                                     | Simplest privacy-conscious option on the same host                                                                                               |
| Errors        | Sentry (`@sentry/astro`), PII scrubbing, client SDK only after consent                                                           | Free tier                                                                                                                                        |
| Uptime        | Better Stack or UptimeRobot free monitor on `/` and `/api/health`                                                                | No code dependency                                                                                                                               |
| Fonts         | Self-hosted woff2 via `@fontsource`                                                                                              | Removes third-party request. Font choice needs approval: the brand guide suggests Space Grotesk + Inter; the current site uses Manrope + DM Sans |
| Tests         | Vitest + Testing Library + jsdom, Playwright (Chromium/Firefox/WebKit + mobile emulation), `@axe-core/playwright`, Lighthouse CI |                                                                                                                                                  |
| Quality       | strict TS, ESLint 10 flat config, Prettier, GitHub Actions                                                                       |                                                                                                                                                  |

**Hosting cost flag:** Vercel's free Hobby plan does not allow commercial use, so a business site needs **Vercel Pro (paid)**. The free alternative is **Cloudflare Pages + Workers**, which allows commercial use and has Turnstile and rate limiting built in. Decision required; nothing will be purchased without approval.

## 4. Target structure

```text
src/
  pages/                 [lang]/index.astro, [lang]/privacy, [lang]/legal, [lang]/terms,
                         [lang]/work/[slug], [lang]/insights/[slug], 404.astro, api/contact.ts, api/health.ts
  layouts/               BaseLayout.astro (head, SEO, consent, skip link)
  features/
    header/  hero/  services/  work/  approach/  reviews/  team/  clients/
    faq/  engagement/  contact/  booking/  footer/  consent/  analytics/  monitoring/
      each: components (.astro / .tsx island), *.module.css, logic.ts, logic.test.ts
  shared/
    ui/                  Cta (ex-BookACallLink), SectionHeading, TiltSurface, Accordion
    three/               rendererPool, sceneLifecycle (visibility, context loss, dispose), qualityProfile
    motion/              gsap setup, reduced-motion guards, scroll helpers
    lib/                 env.ts (validated), seo.ts, i18n.ts, sanitize.ts, rateLimit.ts
    styles/              tokens.css (TRUVO palette), base.css, typography.css
  content/               config.ts (zod schemas), services/, work/, testimonials/, team/, clients/,
                         faq/, engagement/, insights/, legal/  — each entry has `status: approved|draft`
  i18n/                  en.json (de.json, fr.json added when translations are approved)
tests/e2e/               Playwright journeys
docs/                    ADRs, env, deployment/rollback, reports
```

Rule: anything with `status !== 'approved'` is excluded at build time. A section with zero approved entries is not rendered, and its nav link is removed.

## 5. Phased implementation (phase 3)

Work happens on branch `feat/production-rebuild`. `main` stays deployable until cut-over.

| Phase                                        | Scope                                                                                                                                                                                                                                                                                                                                                                                                | Depends on                            | Exit criteria                                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **P0 Foundation**                            | Astro 7 scaffold alongside current app; strict TS, ESLint, Prettier, Vitest, Playwright, axe; GitHub Actions (lint, format, typecheck, test, build, `npm audit`, secret scan, artifact scan); `.gitignore` + build guard against `Buissnes Suit/`                                                                                                                                                    | —                                     | CI green on empty shell                                                                              |
| **P1 Brand & content model**                 | TRUVO tokens/logos/fonts; content collections + schemas; migrate copy into content; 8 official services; Discover→Define→Create→Improve; remove Nexus Lab refs; remove dead code                                                                                                                                                                                                                     | P0, **brand approvals**               | Brand regression test: no "nexus" in `dist/`                                                         |
| **P2 Static sections**                       | Header, hero copy, services, approach, reviews, footer as Astro components; split `styles.css` into tokens + feature modules; type scale min 12 px, contrast AA; mobile menu focus trap + Esc                                                                                                                                                                                                        | P1                                    | Component + axe tests pass; visual parity screenshots                                                |
| **P3 3D & animation**                        | Shared `sceneLifecycle` (IntersectionObserver pause, `visibilitychange`, context-loss/restore, dispose); hero = static poster for LCP, scene hydrates on idle when capable; work cards → 1 canvas with scissor viewports (3 contexts → 1); max 2 live contexts; throttled scroll/resize; no per-click `refresh()`                                                                                    | P2                                    | Lifecycle unit tests; Playwright no-WebGL + reduced-motion journeys; memory test (mount/unmount ×20) |
| **P4 Contact & booking**                     | `/api/contact`: zod schema, size limit (16 kB), sanitisation, honeypot, Turnstile verify, rate limit, idempotency key (duplicate prevention), Resend delivery with timeout/retry, structured errors; client form states; build fails if required prod env missing; Cal.com lazy embed                                                                                                                | P2, **email/domain/service accounts** | API integration tests with mocked Resend/Turnstile/Redis; e2e valid/invalid/failed submit            |
| **P5 SEO, legal, consent, i18n, monitoring** | Per-page meta, OG image, canonical, sitemap, robots (noindex on preview), Organization JSON-LD, 404; Privacy/Terms/Legal pages from drafts (marked as launch blockers until legally reviewed); consent manager (no non-essential scripts before consent; withdrawal); i18n routing EN (+DE/FR infrastructure, unpublished until approved); Vercel Analytics + Sentry gated by consent; `/api/health` | P2, P4                                | SEO tests on built HTML; consent e2e; i18n routing tests                                             |
| **P6 New business sections**                 | Work/case studies, team, client logos, FAQ, engagement/pricing, insights/blog — fully built, but **hidden** until approved content exists                                                                                                                                                                                                                                                            | P1                                    | Tests for approved/hidden/empty states                                                               |
| **P7 Hardening & reports**                   | Lighthouse CI budgets; cross-browser matrix; security header verification on preview deploy; coverage ≥ 80 % (≥ 90 % branch on contact/security/env); final reports, traceability matrix, readiness checklist                                                                                                                                                                                        | all                                   | All gates green; reports in `docs/reports/`                                                          |

Estimated size: this is a multi-day rebuild. I'll work phase by phase, run the full regression suite at each phase end, and report progress between phases.

## 6. Required business information, accounts and approvals (phase 5)

Nothing below exists in the repo or business documents. **No values will be invented.** Each item blocks only the noted phase; development continues with feature flags.

| #    | Needed                                                                                                                                                          | Blocks                                                 |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| R-1  | Production domain (e.g. truvo.lk?)                                                                                                                              | canonical URLs, sitemap, email sender, CSP             |
| R-2  | Public contact email + lead delivery inbox                                                                                                                      | contact form go-live, footer, legal pages              |
| R-3  | Legal operator name ("[Full legal name], trading as TRUVO") + business address                                                                                  | Privacy, Terms, Legal notice                           |
| R-4  | Phone / WhatsApp (optional)                                                                                                                                     | footer, contact                                        |
| R-5  | Social profile URLs                                                                                                                                             | footer, JSON-LD `sameAs`                               |
| R-6  | Logo approval: are the files in `TRUVO_High_Quality_Logo/` the approved TRUVO logo?                                                                             | brand phase (fallback: text wordmark, per brand guide) |
| R-7  | Brand line approval: "STRATEGY. CREATIVE. PERFORMANCE." (marked "proposed")                                                                                     | hero, meta                                             |
| R-8  | Font decision: keep Manrope + DM Sans, or brand-guide Space Grotesk + Inter                                                                                     | brand phase                                            |
| R-9  | Hosting: Vercel Pro (paid) vs Cloudflare Pages (free)                                                                                                           | deploy, rate limiting, headers                         |
| R-10 | Accounts (free tiers): Resend, Cloudflare Turnstile, Upstash, Sentry, Cal.com, uptime monitor                                                                   | P4/P5 go-live                                          |
| R-11 | Languages: task asks EN/DE/FR. For a Sri Lankan market, is that right, or Sinhala/Tamil? Who supplies and approves translations?                                | i18n publishing                                        |
| R-12 | Approved content: case studies, testimonials (with written permission), team bios/photos, client logos (with permission), FAQ answers, engagement/pricing model | P6 sections become visible                             |
| R-13 | Legal review of Privacy/Terms by a Sri Lankan attorney (the drafts say this is required)                                                                        | launch                                                 |
| R-14 | Where to preserve `Buissnes Suit/` before removing it from the repo (e.g. Google Drive)                                                                         | repo clean-up                                          |

## 7. Git history assessment

- `Buissnes Suit/` was added in commit `54e6c4f` (the only commit after the initial Nexus Lab upload). The repo is **private** and has **0 forks**.
- Contents: unfilled legal drafts, empty tracker templates, brand assets. **No secrets, credentials, personal data or financial figures were found** in any revision.
- Recommendation: **do not rewrite history** (the exposure is low and the history is shared). Remove the folder in a normal commit after it is preserved elsewhere, and add a CI check that fails if it reappears.

## 8. Known limits to state up front

- Real-device iOS/Android testing needs physical devices. Without them, results will be labelled "browser emulation".
- Lighthouse targets (mobile ≥ 90) are achievable with a static LCP poster and deferred 3D, but they'll be measured in the lab, not as field data.
- Security headers can only be verified on a real preview deployment, which needs R-9.

## 9. Progress log

### P0 Foundation: complete (2026-11-29), branch `feat/production-rebuild`, not yet committed

| Exit check                                                                                                    | Result                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clean `npm ci` + `npm run check` (format, lint, typecheck, unit tests + coverage gates, build, artifact scan) | ✔ pass, exit 0                                                                                                                                       |
| Unit and component tests                                                                                      | ✔ 54 passed (5 files)                                                                                                                                |
| E2E, local Chrome (`desktop-chromium`, `android-chromium`)                                                    | ✔ 11 passed, 1 skipped by design (keyboard skip-link test is desktop-only)                                                                           |
| E2E Firefox / WebKit / iPad / iPhone                                                                          | ⧗ not run locally (requires a ~500 MB Playwright browser download). Configured to run in CI.                                                         |
| `npm audit` (prod and all)                                                                                    | ✔ 0 vulnerabilities. The old vite/esbuild dev vulns are gone with Vite 8. A minimatch advisory in the lint plugin is fixed via an `overrides` entry. |
| Artifact guard proven                                                                                         | ✔ a planted `.docx` in `dist/` fails the build                                                                                                       |
| CI workflow                                                                                                   | written (`.github/workflows/ci.yml`), **not yet executed on GitHub** (nothing pushed)                                                                |

Behaviour-affecting changes in P0 (all covered by regression tests, see `docs/TESTING.md`):

- `useQualityProfile` no longer re-renders on unchanged resizes (A-12 fixed early).
- Work filter and Approach static-mode state moved out of effects (identical UX).
- Approach mobile `<article>` cards are no longer click targets. The adjacent stage buttons do the same job and are keyboard-accessible.
- Dev server binds to `127.0.0.1` instead of `0.0.0.0` (A-18).

Not changed yet, by design: branding (P1), fonts (P1, decision R-8), bundle size and Lighthouse (P2/P3). JS output is about the same as baseline.

### P1 Brand & content model: implemented (2026-11-29), not yet committed

| Exit check                                                                                                    | Result                                                                                     |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `npm run check` (format, lint, types, 107 unit/component tests, coverage gates, build, artifact + brand scan) | ✔ pass                                                                                     |
| E2E local Chrome (`desktop-chromium`, `android-chromium`, `software-gl-chromium`)                             | ✔ 20 passed, 1 skipped by design                                                           |
| Brand guard                                                                                                   | ✔ the build fails on any "nexus" in `dist/`; a unit test scans `src/` and `public/`        |
| Self-hosted fonts                                                                                             | ✔ no requests to Google Fonts (e2e). Manrope and DM Sans variable fonts (OFL) are bundled. |
| a11y ratchet                                                                                                  | tightened to 36 contrast / 3 label nodes (was 39/4)                                        |

What changed:

- **Brand:** TRUVO lockup made from the supplied infinity mark plus a real-text wordmark (header, footer, CTA avatar, hero fallback). New favicon follows Brand Identity Board item 10. Palette tokens `--truvo-*` use near-black `#080808` and soft neutral `#F4F4F2`. The Nexus Lab logo files, names, copy and `mailto` are removed.
- **Content model:** Astro content collections (`src/content/data/*.json`, zod schemas) with approved-only publishing; see `docs/CONTENT.md`. Services now show the 8 official pillars in the deck's 4 groups. Process wording comes from the Company Profile.
- **A-14 fixed:** the reviews section and the email row are not rendered without approved content. The fabricated demo testimonials are deleted.
- **A-06 fixed:** fonts are self-hosted.
- Testimonial images are https or same-origin only (mixed-content fix). The avatar fallback no longer uses "NL" initials.

Decisions taken under the brand guide's own rules (reversible, please confirm):

- **Logo (R-6):** the Brand Identity Board shows the infinity mark + TRUVO suite as official, so the supplied mark is used. The supplied SVG wordmark is Arial text, so the site sets "TRUVO" in Manrope 800 instead. An outlined wordmark file would replace this.
- **Brand line (R-7):** two candidates conflict, "STRATEGY. CREATIVE. PERFORMANCE." (guide, "proposed") and "Trust In Every Build" (identity board). **Neither is published.** `site.json › brandLine` is `null`.
- **Fonts (R-8):** kept Manrope + DM Sans (self-hosted). The guide's suggested Space Grotesk + Inter is a one-line token change if chosen.

Still blocked: R-1 domain, R-2 email, R-3 legal name/address, R-4 phone, R-5 socials (UI hidden until set), R-14 location for preserving `Buissnes Suit/`.

### P2 Server rendering & accessibility: implemented (2026-11-29), not yet committed

| Exit check                                       | Result                                                                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `npm run check`                                  | ✔ pass, 142 unit/component tests                                                                             |
| E2E local Chrome (desktop, Android, software-GL) | ✔ 33 passed, 6 skipped by design (mobile-only or desktop-only cases)                                         |
| axe serious/critical                             | ✔ **0** at desktop, tablet and mobile, reduced motion and in-view with motion. The baseline file is deleted. |
| Content without JavaScript                       | ✔ all sections, headline, services, form and logo are in the HTML (`rendering.spec.ts`)                      |
| Hydration warnings / console errors              | ✔ none                                                                                                       |

Lighthouse 12, lab, local `astro preview`, default throttling (not field data):

|                                             | Perf      | A11y    | BP      | SEO | FCP   | LCP       | TBT        | CLS   |
| ------------------------------------------- | --------- | ------- | ------- | --- | ----- | --------- | ---------- | ----- |
| Mobile baseline                             | 34        | 96      | 96      | 100 | 3.6 s | 8.2 s     | 9,050 ms   | 0.019 |
| **Mobile P2** (median of 3, identical runs) | **67**    | **100** | **100** | 100 | 1.6 s | 2.7 s     | 2,490 ms   | **0** |
| Desktop baseline                            | 58        | 96      | 100     | 100 | 0.9 s | 1.8 s     | 1,940 ms   | 0.002 |
| **Desktop P2**                              | **71–77** | **100** | **100** | 100 | 0.5 s | 0.6–1.1 s | 540–740 ms | 0     |

Mobile LCP now meets the 2.5 s target only borderline (2.7 s), and TBT is the remaining gap. Both are owned by P3: three.js and scene construction still run on the main thread at idle, and every section island hydrates React.

Audit items closed in P2: **A-11** (rAF-throttled header, no per-scroll re-render), **A-15** (focus trap, Escape, inert background, focus return), **A-16** (contrast and 12 px minimum). Server rendering fixes the SEO/no-JS problem.

Decision for confirmation: **CTA buttons use a slightly deeper orange `#D92A00`** so white labels meet AA (4.9:1). The alternative is near-black labels on exact brand orange `#FA3002` (5.2:1).
