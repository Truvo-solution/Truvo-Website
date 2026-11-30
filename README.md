# Nexus Lab

Working repository: [Truvo-solution/Truvo-Website](https://github.com/Truvo-solution/Truvo-Website). Pull requests target this repository's `main` branch.

Marketing agency website built with Next.js App Router, React 19 and strict TypeScript. The architecture follows the separation used by [ixartz/Next-js-Boilerplate](https://github.com/ixartz/Next-js-Boilerplate), adapted to this site's requirements.

## Local setup

Requirements: Node.js 24+ and npm.

```sh
npm ci
# Copy .env.example to .env using your shell or editor.
npm run dev
```

Open http://localhost:3000. The production commands are `npm run build` and `npm start`; Next.js writes build output to `.next/`.

## Architecture

The application uses feature-first modules under `src/features`. Each feature owns its domain rules, application controllers, infrastructure adapters and presentation as needed. Shared controls and platform utilities live under `src/shared`; page and site-shell widgets compose feature public APIs.

See [the architecture guide](docs/ARCHITECTURE.md) for the folder map, dependency rules, contact workflow and instructions for adding a feature. Run `npm run check:architecture` to enforce the boundaries. This check is included in `npm run check`, full verification and CI.

The homepage and hero copy remain server-rendered. Animation controllers and 3D scenes live in feature presentation layers. The existing design system is retained.

Contributor workflows are documented in [CONTRIBUTING.md](CONTRIBUTING.md). Repository-specific coding-agent instructions are maintained in [AGENTS.md](AGENTS.md).

## Configuration

Copy `.env.example` to `.env`. Values are validated with Zod; malformed or non-HTTP(S) URLs fail configuration loading.

| Variable                       | Purpose                                                      |
| ------------------------------ | ------------------------------------------------------------ |
| `NEXT_PUBLIC_CONTACT_ENDPOINT` | Optional external form/CRM JSON POST endpoint                |
| `NEXT_PUBLIC_SITE_URL`         | Official site URL for canonical metadata, robots and sitemap |

Public variables are included in browser code. Never place credentials in them. Rebuild after changing them. With no site URL, no canonical or sitemap entry is invented; set the official HTTPS URL before publishing.

## Contact delivery

Without an endpoint, the form explicitly reports preview mode and sends no data. With an endpoint, it submits `name`, `email`, `company`, `service`, `message` and `source` as JSON. The source is `Nexus Lab website`.

The client trims and validates required text, validates email/service values, limits field lengths, prevents duplicate requests, and times out after 15 seconds. A successful HTTP response clears fields; failures preserve input for retry. The provider must allow the deployed origin through CORS and return a successful HTTP status only when it has accepted the enquiry.

Client validation is a usability feature. The external endpoint must independently validate input and enforce rate limits, spam protection and appropriate personal-data handling. Delivery tests mock the provider; no real enquiries are sent during tests.

## Quality commands

| Command                      | Purpose                                         |
| ---------------------------- | ----------------------------------------------- |
| `npm run lint`               | Oxlint correctness checks; warnings fail        |
| `npm run lint:fix`           | Apply safe lint fixes                           |
| `npm run format`             | Format maintained files with Oxfmt              |
| `npm run format:check`       | Check formatting without writing                |
| `npm run check:types`        | Generate Next.js route types and run TypeScript |
| `npm run check:architecture` | Enforce module and layer dependency rules       |
| `npm run check`              | Architecture, lint, formatting and type checks  |
| `npm test`                   | Vitest unit and component/integration tests     |
| `npm run test:watch`         | Watch mode for local tests                      |
| `npm run build`              | Production compilation and prerendering         |
| `npm run test:e2e`           | Playwright against the production build         |
| `npm run verify`             | All checks, tests, build and browser tests      |

Install Chromium once before the full verification:

```sh
npx playwright install chromium
npm run verify
```

Browser tests start their own production server on `127.0.0.1:3100`; that port must be free. They cover desktop and Pixel 7 Chromium viewports, navigation/menu behavior, enquiry preview, filtering, animation smoke checks, metadata, missing pages and static content without JavaScript. CI uses empty public configuration so the enquiry tests exercise preview mode. For the same deterministic local run, leave the public variables empty in `.env` before building. Configured metadata and provider success/failure paths are covered separately by Vitest.

The GitHub Actions workflow runs the same `verify` command on pushes and pull requests. Failed browser traces and screenshots are uploaded as artifacts. A local run does not establish that the remote workflow has run.

No temporary React lint exceptions remain. Generated `.next` output, generated Next type declarations, third-party demo snapshots and the embedded Codrops scene are excluded from linting; business documents, assets and license text are also excluded from formatting. Retained demo implementations are not imported by the live page. Preserve their attribution and license notices.

## Publishing checklist

- Set the official domain, contact endpoint and verified business details.
- Verify the provider's CORS rules, validation and spam protection.
- Publish client testimonials only with approved status and explicit permission; production filters out demo and unapproved entries.
- Review legal/privacy content, analytics requirements, real-device accessibility and performance.
- Follow `DEPLOYMENT.md` for Next.js hosting.

On Windows, an installed Google Chrome can be used instead of downloading Chromium: set PLAYWRIGHT_CHANNEL=chrome in your shell before running verify. The default and CI use Playwright Chromium.
