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

This runs architecture boundaries, lint, formatting, TypeScript, unit/integration tests, the production build and desktop/mobile Playwright tests. Install Chromium once with `npx playwright install chromium`. Tests require preview-mode public configuration and a free port 3100. On Windows, installed Chrome can be selected with `$env:PLAYWRIGHT_CHANNEL = 'chrome'` in PowerShell.

For documentation-only changes, run formatting checks and check that paths and commands match the repository. Add meaningful tests for changed rules, workflows and regressions. Do not weaken assertions, disable checks or add lint exceptions just to obtain a passing result.

Record the commands actually run and their outcomes. Distinguish local checks from remote CI, and desktop/mobile browser emulation from physical-device testing. Keep fixes scoped and avoid unrelated churn.

## Documentation and Git

- Update the README for setup/command changes, `DEPLOYMENT.md` for hosting/configuration changes, and `docs/ARCHITECTURE.md` for module/dependency changes.
- Update this file when contributor or agent workflows change. Keep detailed design explanations in the architecture guide.
- Preserve third-party attribution, license notices and retained reference assets. They are excluded from selected checks intentionally; do not treat them as maintained application source.
- Never commit `.env` files, secrets, dependency directories, `.next`, compiler caches, browser reports or test output. `.env.example` is the tracked configuration template.
- Use a descriptive `codex/` branch by default and Conventional Commit messages. Preserve existing user work and avoid force pushes.
- PR descriptions should explain the problem, resulting behavior, validation and remaining integration requirements. Do not describe local verification as remote CI success.
