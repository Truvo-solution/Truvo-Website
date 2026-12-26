# Feature-first architecture

Organize by product capability first, then by responsibility. A feature owns its content, models, rules, interaction state, provider integration and UI. Layers exist where there is a real responsibility; do not create empty services or repositories for static content.

```text
src/
  app/                         Next.js routes, metadata and root layout
  widgets/
    homepage/                  Server composition of feature public APIs
    site-shell/                Site header, footer and navigation behavior
  features/
    about/
    approach/
    contact/
      domain/                  Validation, contracts and delivery port
      application/             Submit use case and form state controller
      infrastructure/          HTTP provider adapter
      presentation/components/ Container, form view and contact section
      index.ts                 Public section export
    hero/
    reviews/
    services/
    work/
  shared/
    config/                    Validated public environment and site config
    hooks/                     Browser subscriptions and rendering capabilities
    lib/                       Pure helpers, browser navigation and Three.js tools
    styles/                    Existing site design system
    ui/                        Reusable controls, typography and attributed effects
```

## Dependency direction

```mermaid
flowchart TD
  Routes[Next.js routes] --> Widgets[Page and shell widgets]
  Widgets --> Public[Feature public API]
  Public --> Presentation[Feature presentation and composition]
  Presentation --> Application[Application use cases and controllers]
  Presentation --> Infrastructure[Provider adapters]
  Application --> Domain[Domain models, policies and ports]
  Infrastructure --> Domain
  Presentation --> Shared[Shared UI and platform utilities]
```

- Domain code is independent of React, Next.js, HTTP, DOM APIs and environment variables. Zod is allowed for validation.
- Application code owns use cases and state transitions. It depends on domain contracts rather than concrete provider adapters. React controller hooks are client entry points within the application layer; pure use cases remain framework-independent.
- Infrastructure implements ports and owns network details. It does not import application controllers or presentation.
- Presentation contains JSX, visual configuration, animation controllers and WebGL rendering. Animation state belongs here because it describes the view, not business policy.
- A feature must not import another feature. Compose capabilities through widgets using public `index.ts` exports.
- Shared code must not depend on features, widgets or routes. A reusable control receives data or callbacks; a feature-specific card stays with its feature.
- Next.js routes and widgets import feature public APIs. Feature internals use direct imports to avoid public-barrel cycles.

## Concrete examples

The contact container composes the HTTP gateway with `useContactForm`. The controller manages validation feedback, pending state, duplicate prevention, success and failure. The submit use case validates and normalizes input before invoking the `ContactGateway` port. The adapter owns JSON serialization and the 15-second timeout. `ContactFormView` renders state and forwards user actions; it neither reads environment configuration nor calls `fetch`.

Project schemas, publication policy, filtering and read/edit ports live in the work domain. Application use cases validate saves and select published public DTOs. The server presentation container composes the anonymous Firestore REST adapter; it passes only eligible content into the interactive view. `/manage/projects` composes the authenticated browser SDK editor. `useWorkFilter` owns category state and `useWorkSection` owns animation state.

Review publication rules require an explicit production/development policy. A server container reads the local source, invokes the application selector, and passes only eligible testimonials to the client view. Unapproved/demo content is not handed to the production client view.

Approach process copy lives in the domain, while animation timing and stage placement live in presentation. Shared WebGL capability detection uses a conservative server snapshot and enables rendering only after browser support is confirmed.

The homepage template contains server-rendered composition and cross-section visual coordination. It does not implement enquiry delivery, work filtering or testimonial approval rules.

## Automated enforcement

Run `npm run check:architecture`. It resolves TypeScript imports, re-exports and dynamic imports and checks the dependency rules above. It rejects unresolved application imports, cross-feature dependencies, domain access to browser/environment APIs, and imports of concrete infrastructure from application code. Tests verify representative allowed and forbidden dependencies.

The command is part of `npm run check` and therefore `npm run verify` and CI. Tests are excluded from production-layer rules so integration tests can compose multiple layers. Retained Codrops snapshots are excluded because they are third-party reference material rather than active application modules.

## Adding a feature

1. Add its models and pure rules to `features/<name>/domain` if it has business rules.
2. Add application use cases/controllers for state transitions or workflows.
3. Define a domain port before adding an infrastructure implementation for external services.
4. Keep components, visual configuration, animations and scenes in presentation.
5. Export the supported entry points from the feature's `index.ts` and compose them in a widget.
6. Add rule/use-case tests and user-facing regression tests, then run `npm run verify`.

The application preserves branding and styles while adding explicitly configured integrations. Contact delivery and project publication require separate live-service setup; local verification does not create external accounts.

## Secure booking and enquiry intake

The active contact section uses Cal.com booking notes and metadata as the enquiry record. Presentation handlers in `features/contact/presentation/bookingApi.server.ts` compose validated use cases and provider adapters. The infrastructure request boundary applies same-origin mutation checks, streamed body limits, opaque-IP rate counters in shared Redis, server-verified Turnstile challenges and signed optional-notification retries. Production fails closed if protections are missing; the bounded in-memory development fallback is not a deployment option. Security/delivery secrets are read only through `shared/config/contactSecurityEnv.ts` on the server.

The notification adapter optionally calls an authenticated server-configured receiver after the booking succeeds. It no longer reads a public notification URL. No extra receiver means `recorded` in Cal.com, not invented inbox delivery. The browser keeps enquiry fields on failure and obtains a fresh challenge for retries. A notification retry receipt binds the exact validated enquiry and booking for one hour, preventing arbitrary payload injection. The `/privacy` route owns policy metadata and is linked before submission. No enquiry fields, raw IPs, tokens or upstream responses are written to application logs.

## Firebase runtime boundaries

Platform-level Firebase initialization lives in `shared/lib/firebase/browser.client.ts` and `admin.server.ts`, with public validation in `shared/config/firebase.ts` and server validation in `firebase.server.ts`. Browser settings are read centrally through `shared/config/env.ts`. Initializers are lazy named singletons and perform no data operations. Never re-export browser and Admin helpers through one barrel. Admin imports require a `.server.ts` file and `server-only` marker; the architecture check enforces direct boundaries and Next.js protects transitive client imports.

Feature-specific Firebase providers belong in their feature's infrastructure and implement domain ports. The work feature uses Firestore REST for rule-governed anonymous published reads and the browser SDK for maintainer transactions. Firestore rules allow bounded published queries and authenticated allowlisted editing, validate publication fields and enforce atomic slug reservations and monotonic revisions. Other collections and Storage/Realtime Database remain denied. Admin authorization remains an IAM concern because Admin SDKs bypass rules. Production and development use separate projects and runtime identities. The zero-budget setup and cloud acceptance checks are documented in `docs/FIREBASE.md` and `docs/PROJECTS.md`.

## Cloudflare build/deployment boundary

`open-next.config.ts` adapts the existing Next.js build for Workers without changing feature/module ownership. `wrangler.json` declares only assets/self-reference and disables request observability/source map upload. There are no cache/storage product bindings. Production configuration validation and GitHub protection checks live in `scripts/production-config.mjs` and `check-production-environment.mjs`; deployment transfers only an explicit runtime binding allowlist through a restricted runner-temporary file. Application code never reads the deployment token.

Private credentials are absent from PR and production build steps. The Node.js Firebase Admin helper remains unused by the Worker; future privileged Firebase operations require a Worker-compatible infrastructure provider. See `docs/GITHUB-SECRETS.md` for configuration, access boundaries and remaining cloud acceptance checks.

## Project cache and test boundaries

The homepage and project detail routes are dynamic Server Components. The REST provider bounds pagination, content size and timeout, then validates again without a cross-request publication cache, so hide/archive/delete affects new public requests. Both Cloudflare and Node hosting use fresh reads; React cache deduplicates only within a request. No draft/error cache, R2/ISR or Admin SDK is required. Public DTOs omit workflow state. The manager uses in-memory Auth persistence, stable UUIDs, transactional slug reservations and optimistic revision checks; failures retain fields. Permanent deletion requires a persisted archived record and exact slug confirmation in the application use case; the provider checks current revision/status/slug before atomically removing the project and its slug. Rules independently require archived state and the atomic pair. External/shared media files are retained because this feature owns only references, not a verified asset store.

`test:firestore` runs rules and real SDK transactions against an isolated loopback `demo-` project. `test:e2e` seeds that emulator with published, draft and malformed fixtures and exercises the production Next.js server. Fixtures never enter production application modules. The public emulator adapter explicitly requires development selectors, a demo project ID and a loopback host; the Admin helper still rejects emulator variables. Java 21+ and the checksum-verified pinned emulator are test-only dependencies.

## Homepage project visibility

The work feature owns the fixed siteSettings/projects boolean setting and revision schema, reader/editor ports and visibility use case. The server container reads that setting before fetching eligible projects; missing, disabled, invalid, empty or unavailable sources yield an invisible section. The homepage widget awaits one visibility snapshot, passes only the resulting boolean to header/footer/marketing effects and passes eligible public DTOs to the work section. The site-shell never imports the work feature. The blog route composes the same feature public API and passes its boolean to the shell; the route is dynamic so it cannot freeze navigation at build time.

Browser SDK settings writes are maintainer-only transactions with optimistic revisions. Public REST reads decode Firestore booleans, use no cross-request cache and honor the existing eight-second deadlines. Navigation filtering is derived from the server snapshot, never browser-only settings reads, preserving hydration consistency. MarketingEffects refreshes ScrollTrigger in a cancellable animation frame when visibility changes; project animation cleanup runs when its section unmounts. Project detail publication remains independent of homepage visibility.

## Content authorization boundaries

Content administrators are the existing active UID records in projectMaintainers, managed only by trusted Firebase/IAM administrators. The work feature owns the content-access error/verification port and its Worker-compatible JOSE/Auth REST/Firestore provider. GET /api/content/access invokes the provider before returning a cache-disabled boolean result; it never returns token/account/allowlist contents. The manager requires this independent server check before entering the editor. Firestore rules remain authoritative for every direct SDK write, including requests bypassing the UI. Server public reads remain anonymous, published-only and schema-validated.

The verifier accepts only signed RS256 Firebase ID tokens for the configured project and default tenant, checks session times/provider, checks the current Auth account and revocation boundary, then reads the active UID allowlist using that user's token. Only public Google signing keys are cached; authorization decisions and user data are not cached. Errors and responses exclude credentials and personal data. The unused Node Admin initializer is credential initialization, never user authorization; future privileged operations must independently authorize each request. Storage remains deny-all under the URL-only, zero-budget policy.

# Error monitoring boundary

Only `src/shared/lib/monitoring` imports Sentry SDKs. Browser initialization runs in `instrumentation-client.ts`; Next.js request reporting runs in `instrumentation.ts`. Route/root React boundaries provide safe retry screens. Feature infrastructure reports unexpected failures through the shared facade; domain policies remain provider-independent. The sanitizer rebuilds a minimal event and drops arbitrary request/user/error content. The maintainer test route composes the existing independent server authorization before sending a fixed test failure. Source-map preparation and credential-isolated uploads belong to deployment scripts. See [MONITORING.md](MONITORING.md) for evaluation, privacy, mapping limits and live acceptance.
