# Nexus Lab

Working repository: [Truvo-solution/Truvo-Website](https://github.com/Truvo-solution/Truvo-Website). Pull requests target this repository's `main` branch.

Marketing agency website built with Next.js App Router, React 19 and strict TypeScript. The architecture follows the separation used by [ixartz/Next-js-Boilerplate](https://github.com/ixartz/Next-js-Boilerplate), adapted to this site's requirements.

## Local setup

Use Node.js 24+ and npm. Java 21+ is required for the isolated Firestore and browser verification suites. From the repository root:

```sh
npm ci
```

Copy the tracked configuration template using your shell:

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

```sh
# macOS / Linux
cp .env.example .env
```

Keep the values empty for local development without live integrations, then run:

```sh
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The site renders without provider credentials; live availability and booking require the server configuration below. Never commit local `.env` files.

To run a production build locally:

```sh
npm run build
npm start
```

The scripts run `next dev`, `next build` and `next start`. Build output is `.next/`. Deployment requires a Next.js server or compatible managed runtime, including support for `src/app/api/booking` routes. Follow [DEPLOYMENT.md](DEPLOYMENT.md) for production configuration and hosting.

## Architecture

The application uses feature-first modules under `src/features`. Each feature owns its domain rules, application controllers, infrastructure adapters and presentation as needed. Shared controls and platform utilities live under `src/shared`; page and site-shell widgets compose feature public APIs.

See [the architecture guide](docs/ARCHITECTURE.md) for the folder map, dependency rules, contact workflow and instructions for adding a feature. Run `npm run check:architecture` to enforce the boundaries. This check is included in `npm run check`, full verification and CI.

The homepage and hero copy remain server-rendered. Animation controllers and 3D scenes live in feature presentation layers. The existing design system is retained.

Contributor workflows are documented in [CONTRIBUTING.md](CONTRIBUTING.md). Repository-specific coding-agent instructions are maintained in [AGENTS.md](AGENTS.md).

## Configuration

Error monitoring uses Sentry errors only, with strict privacy filtering. Follow [monitoring setup](docs/MONITORING.md) to create the free account, configure protected GitHub secrets, upload private source maps and verify alerts before launch. Local reporting is optional; production deployment requires it. Crashlytics Web preview was evaluated and excluded because it requires Firebase billing and lacks production guarantees.

Use [.env.example](.env.example) as the inventory. Public values are validated in `src/shared/config/env.ts`; Cal.com settings in `src/shared/config/serverEnv.ts`; delivery and abuse-protection settings in `src/shared/config/contactSecurityEnv.ts`. Keep all secret values in untracked local environment files or the host's secret manager.

| Variable                         | Requirement / purpose                                                                                                                                                               |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`           | Required in production: official HTTPS origin for metadata, origin checks and challenge hostname verification.                                                                      |
| `CALCOM_API_KEY`                 | Required for live bookings. Server-only credential for the intended Cal.com account.                                                                                                |
| `CALCOM_EVENT_TYPE_ID`           | Set the intended positive integer event ID for production.                                                                                                                          |
| `CALCOM_USERNAME`                | Optional event discovery username when no event ID is supplied.                                                                                                                     |
| `CALCOM_EVENT_SLUG`              | Optional discovery slug; default `15min`.                                                                                                                                           |
| `CALCOM_TIME_ZONE`               | Optional valid IANA time zone; default `Asia/Colombo`.                                                                                                                              |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Required in production: public Cloudflare Turnstile widget key for the site domain.                                                                                                 |
| `TURNSTILE_SECRET_KEY`           | Required in production: matching server-only Turnstile secret.                                                                                                                      |
| `CONTACT_REDIS_REST_URL`         | Required in production: credential-free HTTPS Upstash-compatible Redis REST endpoint.                                                                                               |
| `CONTACT_REDIS_REST_TOKEN`       | Required in production: server-only Redis bearer token.                                                                                                                             |
| `CONTACT_SECURITY_SECRET`        | Required in production: random secret of at least 32 characters, shared across instances, for rate-limit fingerprints and signed retry receipts.                                    |
| `CONTACT_CLIENT_IP_HEADER`       | Optional: client-IP header overwritten by the trusted reverse proxy. Unset/invalid addresses use a shared conservative rate bucket. Never trust a client-supplied forwarded header. |
| `CONTACT_DELIVERY_URL`           | Optional extra inbox/CRM notification endpoint, in addition to Cal.com. Credential-free HTTPS only.                                                                                 |
| `CONTACT_DELIVERY_TOKEN`         | Required when enabling the optional production notification endpoint: server-only bearer token.                                                                                     |
| `CONTACT_RECIPIENT`              | Required when enabling the optional production notification endpoint: verified business inbox.                                                                                      |
| `NEXT_PUBLIC_CONTACT_ENDPOINT`   | Retained standalone-form setting; not used by the homepage Cal.com flow. Do not use this legacy direct-browser adapter for production intake.                                       |
| `NEXT_PUBLIC_BOOKING_URL`        | Retained optional value; currently unused by the homepage.                                                                                                                          |

`NEXT_PUBLIC_*` values are public and compiled into browser code: set them before `npm run build` and rebuild after changes. Keep the official site URL available to the server at runtime too. Never put passwords, API keys or token-bearing URLs in public values. Server-only setting changes require a runtime restart/redeployment.

## Firestore project content

Projects are loaded through the Next.js server from Firestore; only validated published content is passed to public pages. Maintain content at `/manage/projects` using Firebase Email/Password and the administrator-managed per-project UID allowlist. Sign-in also requires the server content-access check; direct writes remain protected by Firestore rules. Uploads stay completely blocked; images are URL references. See [docs/FIREBASE-SECURITY.md](docs/FIREBASE-SECURITY.md). Every new public request checks current publication state and the Firestore setting at siteSettings/projects. Maintainers can show/hide the entire homepage project section from the editor. Disabled, empty or unavailable sections and their navigation links are omitted. Maintainers can hide, archive, restore and explicitly confirm permanent deletion; external/shared image files are retained. There is no hardcoded production fallback or Firebase Admin credential requirement for this feature.

Follow [docs/PROJECTS.md](docs/PROJECTS.md) to enable Firestore and Authentication, deploy rules, authorize maintainers and publish your first project in development before repeating in production. Keep ports 8080, 3100 and 3101 free for `npm run verify`; `npm run test:firestore` runs rule/transaction checks locally.

## Contact and booking delivery

The homepage submits the project brief with a Cal.com booking through the same-origin `/api/booking/*` routes. The brief is included in `bookingFieldsResponses.notes`; service/company details are included in booking metadata. Cal.com is the enquiry record. Configure the intended event, connected Google Calendar/Google Meet, and host notification email/workflow in Cal.com. The website reports confirmation only after Cal.com returns an accepted booking with a reference and Google Meet URL; it does not claim that an email reached an inbox.

The server validates fields, limits JSON bodies to 16 KiB, checks mutation origins, rejects bot-trap fields, validates Turnstile tokens and rate-limits requests using shared Redis counters. Production intake fails closed when protections are unavailable or missing. Local development uses bounded in-memory limits and permits an absent challenge secret; production has no such bypass. Details and proxy configuration are in [DEPLOYMENT.md](DEPLOYMENT.md).

Failed submissions keep the user's fields and allow retry. Duplicate clicks are blocked while sending. After a booking succeeds, the optional authenticated notification gateway can forward the enquiry to an additional inbox/CRM. Failed notification retries require a one-hour signed receipt bound to the accepted enquiry and booking; they never create another booking. With Cal.com alone, the UI says the enquiry is saved in Cal.com and does not invent separate notification delivery.

Users can open the [privacy policy](src/app/privacy/page.tsx) in a separate tab before submission. Confirm business identity, the privacy contact address, actual provider retention settings and the intended Cal.com host inbox before public launch. Application request handlers do not log enquiry contents, email addresses, raw IPs, tokens, secrets or upstream response bodies; configure hosting/APM tools to follow the same rule.

Automated tests mock provider responses. They establish acceptance/rejection behavior, not live delivery. Real bookings, Cal.com host notifications and the intended recipient must be checked separately with an authorized controlled enquiry.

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

Browser tests start their own production server on `127.0.0.1:3100`; that port must be free. They cover desktop and Pixel 7 Chromium viewports, navigation/menu behavior, enquiry preview, filtering, animation smoke checks, metadata, missing pages and static content without JavaScript. CI uses empty public configuration so the enquiry tests exercise preview mode. For the same deterministic local run, leave all public integration values empty and omit live Cal.com credentials in the test environment before building. Environment overrides such as `.env.local` must not reintroduce production values. Configured metadata and provider success/failure paths are covered separately by Vitest.

The GitHub Actions workflow runs the same `verify` command on pushes and pull requests. Failed browser traces and screenshots are uploaded as artifacts. A local run does not establish that the remote workflow has run.

No temporary React lint exceptions remain. Generated `.next` output, generated Next type declarations, third-party demo snapshots and the embedded Codrops scene are excluded from linting; business documents, assets and license text are also excluded from formatting. Retained demo implementations are not imported by the live page. Preserve their attribution and license notices.

## Publishing checklist

- Set the official domain, Cal.com event and host notifications, production abuse-protection settings and verified business details.
- Verify booking acceptance, intended host notifications and abuse controls; review the privacy policy and retention settings.
- Publish client testimonials only with approved status and explicit permission; production filters out demo and unapproved entries.
- Review legal/privacy content, analytics requirements, real-device accessibility and performance.
- Follow `DEPLOYMENT.md` for Next.js hosting.

On Windows, an installed Google Chrome can be used instead of downloading Chromium: set PLAYWRIGHT_CHANNEL=chrome in your shell before running verify. The default and CI use Playwright Chromium.

The CI job is named `verify` and uses the same `npm run verify` gate as local development. It runs on every pull request and supports merge queues. To make failures block merging into `main`, an administrator must apply the required-check protection described in [CONTRIBUTING.md](CONTRIBUTING.md#required-pull-request-checks-and-branch-protection); workflow YAML alone does not protect the branch. Text files use LF via `.gitattributes` so formatting checks agree across operating systems.

## Firebase foundation

Firebase has separate, lazy browser and server initializers with explicit development/production project checks. Follow [docs/FIREBASE.md](docs/FIREBASE.md) to create two Spark projects, register web apps and configure the environment. Leave Firebase settings empty until you need it; the contact flow remains independent, while the public project area requires Firestore and shows unavailable until configured. The current Firebase budget is zero: do not link Cloud Billing or enable Blaze-only products. Usage monitoring must be verified in each live project; monetary budget alerts are not configured on Spark.

## GitHub production configuration and Cloudflare

The chosen hosting target is Cloudflare Workers Free with the OpenNext adapter. Follow [docs/GITHUB-SECRETS.md](docs/GITHUB-SECRETS.md) for the administrator's production-environment setup, exact GitHub variable/secret names and manual deployment steps. Keep only development settings locally. Production deployment is restricted to protected `main`, with a separate workflow and encrypted runtime bindings. No paid Cloudflare bindings are configured; free-tier CPU/request limits must still be measured against the live workload.

`npm run build:cloudflare` compiles the Worker, `npm run check:cloudflare` performs a local dry-run, and `npm run preview:cloudflare` previews it. `npm run verify` includes the Worker build/dry-run/runtime smoke checks after the existing application checks. The GitHub workflow performs a separate production build with production public settings; private runtime credentials are supplied only during deployment.
