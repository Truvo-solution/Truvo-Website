# Repository instructions

## Scope and context

The working repository is `https://github.com/Truvo-solution/Truvo-Website`; target pull requests at its `main` branch. Do not use the original Nexus Lab source repository as the PR destination.

These instructions apply to this repository. Nexus Lab is a Next.js App Router marketing site using React 19, strict TypeScript and feature-first modules. Read `README.md`, `docs/ARCHITECTURE.md` and `CONTRIBUTING.md` before changing architecture or development workflows.

Prefer maintainable, secure changes with clear ownership and meaningful tests. Identify requirements, edge cases, dependencies and risks before implementing a change. Preserve the existing branding and user-facing behavior unless the task asks to change them.

## Architecture

- Keep route entry points and metadata in `src/app`.
- Compose feature public APIs in `src/widgets`. Import a feature through its `index.ts` from routes/widgets.
- Keep each capability under `src/features/<feature>`. Features must not import other features or widgets.
- Put pure models, validation and policies in `domain`. Domain code must not depend on React, Next.js, HTTP, browser APIs or environment variables; Zod is allowed.
- Put use cases and state controllers in `application`. Depend on domain ports rather than concrete infrastructure. Keep pure use cases independent of React.
- Put provider implementations and transport details in `infrastructure`.
- Put JSX, animation controllers, visual configuration and WebGL scenes in `presentation`. Animation state is a presentation concern, not a domain rule.
- Put reusable controls and platform utilities in `src/shared`. Shared code must not import features, widgets or routes. Keep feature-specific cards and models inside their feature.
- Add layers only when they have a real responsibility. Avoid empty abstractions and public-barrel import cycles.
- Enforce these rules with `npm run check:architecture`; do not bypass the check to accommodate a new dependency.

## Runtime and integrations

- Use Node.js 24+ and install locked dependencies with `npm ci`.
- Keep Server Components as the default. Add client boundaries for interactive behavior and browser APIs.
- Keep heavyweight scenes lazy-loaded where appropriate. Preserve cleanup of observers, listeners, timers, animation loops and GPU resources.
- Preserve reduced-motion support, readable WebGL fallbacks and stable server/client hydration snapshots.
- Read public environment values through `src/shared/config/env.ts`. Never put credentials into `NEXT_PUBLIC_*` variables.
- Contact delivery uses the injected `ContactGateway` port. Preserve validation, duplicate prevention, timeout handling, input retention on failure and honest preview feedback.
- Production testimonials require approved status and explicit publication permission. Evaluate the publication policy before passing data to client presentation.
- Do not claim a live enquiry was delivered based only on mocked-provider tests.

## Verification

For application, architecture, dependency or build changes, run:

```sh
npm run verify
```

This runs architecture boundaries, lint, formatting, TypeScript, unit/integration tests, the production build and desktop/mobile Playwright tests. Install Chromium once with `npx playwright install chromium`. Tests require preview-mode contact configuration, Java 21+ and free ports 8080, 3100 and 3101. Firestore rules and browser project fixtures run against an isolated loopback demo emulator, never a live project. On Windows, installed Chrome can be selected with `$env:PLAYWRIGHT_CHANNEL = 'chrome'` in PowerShell.

For documentation-only changes, run formatting checks and check that paths and commands match the repository. Add meaningful tests for changed rules, workflows and regressions. Do not weaken assertions, disable checks or add lint exceptions just to obtain a passing result.

Record the commands actually run and their outcomes. Distinguish local checks from remote CI, and desktop/mobile browser emulation from physical-device testing. Keep fixes scoped and avoid unrelated churn.

## Documentation and Git

- Update the README for setup/command changes, `DEPLOYMENT.md` for hosting/configuration changes, and `docs/ARCHITECTURE.md` for module/dependency changes.
- Update this file when contributor or agent workflows change. Keep detailed design explanations in the architecture guide.
- Preserve third-party attribution, license notices and retained reference assets. They are excluded from selected checks intentionally; do not treat them as maintained application source.
- Never commit `.env` files, secrets, dependency directories, `.next`, compiler caches, browser reports or test output. `.env.example` is the tracked configuration template.
- Use a descriptive `codex/` branch by default and Conventional Commit messages. Preserve existing user work and avoid force pushes.
- PR descriptions should explain the problem, resulting behavior, validation and remaining integration requirements. Do not describe local verification as remote CI success.

CI keeps the `verify` job name stable as the required GitHub Actions check and runs on every pull request and merge-group event. Branch protection is server-side configuration; follow `CONTRIBUTING.md` and `.github/main-branch-protection.json` to apply or inspect it. Never describe a checked-in protection template as active enforcement. Keep integration credentials absent from CI and preserve the LF checkout policy in `.gitattributes`.

Production enquiry intake requires shared Redis rate limits and server-verified Turnstile tokens. Do not add production bypass flags, log request bodies/provider responses, restore direct public-endpoint delivery for the homepage, or accept notification retries without a payload-bound receipt. Tests mock all external delivery and must not create real bookings. Review `DEPLOYMENT.md` for trusted proxy headers and the remaining live-provider acceptance checks.

Firebase browser SDK imports require an explicit client boundary. Firebase Admin imports require a `.server.ts` module with the `server-only` marker. Keep separate projects and runtime identities, never put Admin credentials in `NEXT_PUBLIC_*`, and preserve deny-all rules until feature-specific authorization is reviewed. The current Firebase budget is zero: do not link billing, enable Blaze-only services or claim cloud alerts are configured from checked-in files. Follow `docs/FIREBASE.md` for setup and live verification.

Cloudflare production deployment is manual and main-only through `.github/workflows/deploy-cloudflare.yml`. Keep `production` environment protection checks before the environment-bound job, and expose private runtime secrets only to the final deployment step. Never put them into build env, artifacts, Wrangler vars or local production files. Preserve the zero-budget plan: do not add paid Cloudflare bindings or claim Firebase Admin/ADC compatibility on Workers without a tested adapter. `npm run verify` must include the Worker build/dry-run/runtime smoke checks; do not disable checks to accommodate local Application Control failures.

# Monitoring workflow

Vitest concurrency is bounded to two workers for consistent local/CI resource use. Preserve test assertions and timeout limits when diagnosing resource contention.

Keep Sentry SDK imports inside `src/shared/lib/monitoring`. Preserve allowlist event reconstruction, generic error screens and authenticated same-origin monitoring tests. Never report form values, arbitrary error messages, request/provider bodies, credentials or user identifiers. Source-map tokens belong only to the final protected deployment step, never build/runtime env. Keep generated maps private and deploy the exact debug-ID-injected bytes. Follow `docs/MONITORING.md`; do not claim live reports, source-map resolution or alerts based on mocked tests. Crashlytics Web preview requires Blaze and is excluded under the current zero-budget policy.
