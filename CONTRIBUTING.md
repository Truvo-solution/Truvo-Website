# Contributing

Read [the architecture guide](docs/ARCHITECTURE.md) and [repository agent instructions](AGENTS.md) before changing module boundaries. The project uses Node.js 24+, npm and feature-first modules.

## Development workflow

1. Start from the latest `main` and create a descriptive branch, for example `codex/improve-contact-validation`.
2. Run `npm ci`, copy `.env.example` to `.env`, and start development with `npm run dev`.
3. Keep changes in the owning feature. Compose features through public exports and use shared UI for controls that have no feature dependency.
4. Add meaningful tests for changes to rules, state transitions, provider contracts or user-visible behavior.
5. Update relevant setup, deployment, architecture and agent documentation.
6. Run `npm run format` followed by `npm run verify` before requesting review.

## Verification

```sh
npx playwright install chromium
npm run verify
```

The command enforces architecture boundaries and runs lint, formatting, TypeScript, Vitest, a production build and Playwright. The browser suite starts a server on port 3100 and expects empty public contact/site configuration for preview-mode scenarios. Provider and configured-metadata paths are tested separately. Tests must not send real enquiries.

The animation smoke test allows up to 30 seconds for the hero's first rendered frame (or supported fallback), with a 90-second budget for the full test. This accommodates slower WebGL initialization on headless CI runners. Other assertions keep their default timeouts, and retries remain disabled.

On Windows, installed Chrome is an alternative to the downloaded Chromium browser:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'chrome'
npm run verify
```

For documentation-only updates, `npm run format:check` is sufficient after checking links, paths and commands. CI runs the full verification suite on pull requests and on `main`/`codex/**` pushes. Remote CI results must be checked separately from local test results.

## Commits and pull requests

Use Conventional Commits, such as `refactor: separate contact application and presentation`. Include a concrete summary, relevant validation and any integration requirements in the PR. Keep credentials and generated output out of Git. Do not force-push shared branches without an explicit need and coordination.

Contributors without upstream write access should push their branch to a fork and open a pull request targeting `Truvo-solution/Truvo-Website:main`.

## Review focus

- Feature ownership, public APIs and dependency direction.
- Server/client boundaries, hydration and browser resource cleanup.
- Accessible controls, responsive behavior, reduced motion and WebGL fallback.
- Input validation, failure states and clear provider responsibilities.
- Accurate documentation and reproducible local/CI checks.
