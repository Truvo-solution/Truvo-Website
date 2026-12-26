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

`npm run test:monitoring` verifies browser error reporting and private source-map lookup against an isolated loopback fixture with intercepted telemetry. It is included in `npm run verify`; no provider account or monitoring credentials are needed. See [monitoring setup and acceptance](docs/MONITORING.md) for the separate live pre-launch checks.

```sh
npx playwright install chromium
npm run verify
```

The command enforces architecture boundaries and runs lint, formatting, TypeScript, Vitest, a production build and Playwright. The browser suite starts a server on port 3100 and expects empty public contact/site configuration for preview-mode scenarios. Provider and configured-metadata paths are tested separately. Tests must not send real enquiries.

The animation smoke test allows up to 30 seconds for the hero's first rendered frame (or supported fallback), with a 90-second budget for the full test. This accommodates slower WebGL initialization on headless CI runners. Other assertions keep their default timeouts, and retries remain disabled.

Vitest uses two workers so concurrent jsdom environments do not oversubscribe developer machines or CI runners and cause interaction timeouts. This preserves the same tests, assertions and timeout limits locally and in CI.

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

## Required pull-request checks and branch protection

Every pull request runs the `verify` job in `.github/workflows/ci.yml`, including draft and documentation-only pull requests. The workflow also handles merge queues (`merge_group`) and pushes to `main` and `codex/**`. It uses read-only repository permissions, Node.js 24, locked installs and empty integration credentials. Do not rename `verify` without updating required branch checks.

Run the same gate locally with `npm run verify`. It includes architecture boundaries, lint, formatting, TypeScript, Vitest, a production build and desktop/mobile Playwright tests. Critical coverage includes project filtering and restoration, contact validation, duplicate prevention, input retention on failure, and the integrated booking/enquiry flow with notification retry. Provider responses are mocked; automated checks never prove live delivery.

`.gitattributes` keeps text checkouts on LF so Windows and CI use the same formatter output. Run `npm run format` once for an existing CRLF checkout before verification. This changes line endings locally; review the diff before committing.

GitHub does not enforce merge blocking from workflow YAML alone. A repository administrator must configure protection for `main` to require the GitHub Actions `verify` check, require the branch to be up to date and require a pull request. Include administrators in enforcement and disallow force pushes and branch deletion. See [GitHub required status checks](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).

The reviewed baseline is `.github/main-branch-protection.json`. It binds `verify` to the GitHub Actions app and requires a pull request without imposing an additional review count. On a repository without existing protection, an administrator can apply it from the repository root:

```sh
gh api --method PUT repos/Truvo-solution/Truvo-Website/branches/main/protection --input .github/main-branch-protection.json
```

This PUT replaces the listed protection settings. If protection or rulesets already exist, merge these requirements with the existing policy instead of replacing stronger controls. Confirm the `verify` check exists on a recent workflow run before applying protection. Do not add a deployment job or expose production secrets to the PR workflow.

Verify the resulting server-side settings:

```sh
gh api repos/Truvo-solution/Truvo-Website/branches/main/protection
gh api repos/Truvo-solution/Truvo-Website/rulesets
```

Finally, use a test PR with a failing check to confirm merging is blocked, then fix it and confirm the required `verify` result succeeds. A checked-in JSON file is configuration to apply, not proof that branch protection is active. Only an administrator can complete this step if the current account lacks permission.

Production publishing uses the separate manual Cloudflare workflow documented in `docs/GITHUB-SECRETS.md`. Its reusable `verify` prerequisite remains free of production credentials and now includes the Worker adapter build/dry-run. The production job requires a pre-existing environment restricted to protected `main` with `verify` required. Do not place production secrets in repository-wide settings or local files. Preserve any stronger environment protections and require live acceptance checks before declaring deployment successful.

## Firestore project verification

Install Java 21+ for `npm run test:firestore` and the emulator-backed `npm run test:e2e`. Both are included in `npm run verify`; keep ports 8080, 3100 and 3101 free. The pinned emulator downloads into an ignored cache and is checksum-verified. No live credentials or database are needed for these tests. Follow [docs/PROJECTS.md](docs/PROJECTS.md) for actual service and maintainer setup.
