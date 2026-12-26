# Deployment

Deploy this Next.js App Router application on Node.js 24+ or a compatible managed runtime supporting Route Handlers. It builds into `.next/` and serves through `npm start`; static `dist/` uploads cannot run the booking backend. `next.config.ts` does not enable static export or standalone output.

## Required production settings

Use [.env.example](.env.example) and the [README variable table](README.md#configuration). Set public values before building, and supply server values to the running server/functions. Public values are frozen into browser code and require a rebuild when changed. Keep every secret in the host's secret manager and never print it in deployment logs.

1. Set `NEXT_PUBLIC_SITE_URL` to the official HTTPS origin, for example `https://example.com`. Attach that domain to the host and configure DNS/TLS separately. The same value drives metadata, mutation-origin checks and Turnstile hostname verification; use a separate correctly configured origin for preview deployments.
2. Configure the intended Cal.com account and event with `CALCOM_API_KEY` and `CALCOM_EVENT_TYPE_ID`. The key stays server-only. Optional discovery settings are `CALCOM_USERNAME` and `CALCOM_EVENT_SLUG` (default `15min`); `CALCOM_TIME_ZONE` defaults to `Asia/Colombo`.
3. Connect Google Calendar/Google Meet and set Google Meet as the event location. Enable the event's host booking notification or a Cal.com workflow sending to the designated business inbox. Confirm that this is the actual business account, not a retained source-brand placeholder. Cal.com holds the enquiry brief in booking notes and structured details in metadata. Additional required event questions must be compatible with the fields the application sends.
4. Create a Cloudflare Turnstile widget restricted to the production hostname. Set its public `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and matching server-only `TURNSTILE_SECRET_KEY`. The widget uses action `contact`. Allow `https://challenges.cloudflare.com` in any hosting CSP for the script, frame and verification integration. Missing/invalid/expired tokens cannot submit. Verification tokens are also atomically replay-limited in shared Redis.
5. Configure an Upstash-compatible Redis REST service supporting `EVAL`, `INCR`, `EXPIRE` and `TTL`. Set the credential-free HTTPS `CONTACT_REDIS_REST_URL` and server-only `CONTACT_REDIS_REST_TOKEN`. Generate a random `CONTACT_SECURITY_SECRET` of at least 32 characters in your secret manager and share it across all application instances. It keys opaque rate fingerprints and signed notification retry receipts. Rotating it invalidates existing receipts and resets fingerprint namespaces.
6. Set `CONTACT_CLIENT_IP_HEADER` only when the ingress proxy overwrites that header with the real single client IP and prevents direct origin access. For a self-hosted reverse proxy, overwrite a header such as `X-Real-IP` and block direct access to the Node port. Never copy an incoming client-provided forwarded value. Without a configured trusted header, requests share a restrictive bucket; forwarded lists/invalid addresses also fall back to that bucket.

Production routes fail closed with a safe 503 response when rate protection or required security configuration is unavailable. An unconfigured deployment can render the page but cannot accept live enquiries. Configure the services before launch. Local development uses bounded process-local counters when Redis is absent and permits a missing challenge secret; this fallback is disabled in production.

See [Cal.com booking API](https://cal.com/docs/api-reference/v2/bookings/create-a-booking), [Cal.com notification workflows](https://cal.com/features/workflows), [Turnstile server verification](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) and [Redis REST API](https://upstash.com/docs/redis/features/restapi).

## Optional extra inbox or CRM delivery

Cal.com is the selected enquiry backend. For an additional notification receiver, set all of `CONTACT_DELIVERY_URL` (credential-free HTTPS), `CONTACT_DELIVERY_TOKEN` (server-only bearer token) and `CONTACT_RECIPIENT` (the verified business inbox). The website sends a JSON POST with bearer authentication after a successful booking. Redirects are rejected, and the request times out after 15 seconds. The receiver must validate/sanitize fields, enforce its own limits and return a successful HTTP status only after accepting the message for delivery. An accepted HTTP response is not proof of inbox delivery.

The payload contains `recipient`, `subject`, `source`, `name`, `email`, `contactNumber`, `company`, `websiteUrl`, `service`, `estimatedBudget`, `message`, `meetingDate`, `meetingTime`, `timeZone`, `bookingUid`, `googleMeetUrl` and escaped `html`. Its source is `TRUVO Integrated Booking Flow`. Recipient and credentials come from server configuration, never the request.

If no extra receiver is configured, the UI reports that the enquiry is saved in Cal.com. On receiver failure the confirmed booking remains visible, with a retry option. Retries require the server's signed receipt for the exact payload, expire after one hour and never create another booking. The receiver should use `bookingUid` for deduplication because an accepted request whose response is lost can be retried. Old `NEXT_PUBLIC_CONTACT_ENDPOINT` and `NEXT_PUBLIC_BOOKING_URL` settings do not configure this flow. The retained standalone contact adapter is not the production intake path.

## Request limits and monitoring

- All booking API routes share a per-network limit of 90 requests per ten minutes. Submission and notification retry share an additional limit of five per ten minutes. Fixed windows begin on the first request; responses use 429 and `Retry-After` when exhausted. A verified challenge can be used only once in a ten-minute counter window. Redis Lua updates are atomic across instances.
- Mutation requests require the configured same origin in production. Intake accepts JSON only, rejects compressed bodies, enforces an actual streamed 16 KiB body limit and a ten-second body-read deadline. Availability queries are capped at 62 days. Schemas independently validate field lengths, email/service values and time zones on the server.
- Also configure body limits, timeouts and bot/rate controls at the hosting edge so unwanted traffic is rejected before invoking application functions. Restrict outbound access to the required provider services.
- Do not record request bodies, query strings containing personal data, email addresses, raw network addresses, bearer headers, challenge tokens, signed receipts, booking links or upstream response bodies in monitoring. Application handlers intentionally return generic errors and do not log these values. Review proxy, host and APM defaults and disable body/header/session-replay capture for forms and `/api/booking/*`.
- Redis rate keys contain only keyed opaque fingerprints and counts, not enquiry fields or raw IPs, and expire after ten minutes. Provider records have separate retention rules: set and review the business retention/deletion process in Cal.com, calendar and any extra delivery service. The application does not implement a background delivery queue.

## Verification and build

Use an isolated test environment with live integration credentials absent and public integration variables empty. Check local `.env` overrides and inherited shell variables. Automated provider calls are mocked.

```sh
npm ci
npx playwright install chromium
# Install Java 21+ before running the isolated Firestore suites.
npm run verify
```

On Windows, installed Chrome can be selected with `$env:PLAYWRIGHT_CHANNEL = 'chrome'` instead of downloading Chromium. Playwright starts a server on `127.0.0.1:3100`; keep that port, 8080 (Firestore emulator) and 3101 (Worker smoke test) free. A passing run is local browser emulation and mocked-provider coverage, not proof of remote CI, physical-device behavior or inbox delivery. Set production variables and build again for deployment.

## Vercel

1. Import `Truvo-solution/Truvo-Website` from the repository root and use `main` as the production branch.
2. Select the Next.js preset and a supported Node.js runtime satisfying Node.js 24+. Set install to `npm ci` and build to `npm run build`; keep framework-managed output settings.
3. Add the required settings above to Production, with isolated preview settings. Configure the trusted client-IP header according to the platform's documented ingress guarantees.
4. Deploy, attach the official domain, verify DNS/TLS, then complete the acceptance checks below. Public variable changes require redeployment with a new build.

See [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build).

## Self-hosted Node.js or another managed host

A managed platform must support this Next.js version and its server Route Handlers. A Node.js release checkout needs the production configuration before building:

```sh
npm ci
npm run build
npm start -- --hostname 127.0.0.1 --port 3000
```

The default `npm start` port is also 3000. Route handlers declare a 90-second maximum duration for managed runtimes; confirm your hosting plan and reverse-proxy timeout support this budget. Browser submission requests time out after 90 seconds (notification retries after 30 seconds) and preserve input on failure. Keep the production build, `public/`, package/configuration files, required source configuration and installed dependencies together; `.next/` alone is not a complete deployment package. Keep build tooling available before `npm run build`.

Use a process supervisor with restart-on-failure and an HTTPS reverse proxy forwarding pages, `/_next/*` and `/api/booking/*`. Preserve methods and bodies, disable caching on booking routes, overwrite the trusted client-IP header and restrict direct origin access. Allow outbound HTTPS to Cal.com, Turnstile, Redis and the optional receiver. Server-only variable changes require runtime restart/redeployment. Managed Firestore and Firebase Authentication are required for project content/editor access; no local database is required outside isolated tests. Redis is required for shared contact abuse controls.

See [Next.js deployment](https://nextjs.org/docs/app/getting-started/deploying) and [environment variables](https://nextjs.org/docs/app/guides/environment-variables).

## Production acceptance checks

- Confirm the actual business identity and privacy contact in `src/shared/config/AppConfig.ts`. Review `/privacy`, the provider list and the business retention process before launch. The form opens the policy in a separate tab before submission.
- Check the official HTTPS domain, canonical metadata, `/robots.txt`, `/sitemap.xml`, assets, `/blog`, `/privacy` and 404 responses.
- With approval for a controlled live booking, verify the intended event, project brief in Cal.com booking notes/metadata, a valid Google Meet URL and the designated host notification inbox/workflow. Do not infer email delivery from a booking or HTTP success alone.
- Exercise invalid input, bot rejection, body limits, 429 responses, service outages and retry with retained input in a staging environment. Verify that untrusted forwarded headers do not bypass rate controls.
- Check that failed optional notifications preserve the confirmed booking and signed retry works without another booking. For a booking request that times out after reaching Cal.com, inspect Cal.com/email before resubmitting: the upstream outcome may be uncertain. The application does not promise exactly-once booking across network failures.
- Inspect monitoring configuration and staging logs to confirm personal information and credentials are excluded. Check desktop/mobile layouts, keyboard operation and reduced motion. Review testimonial permissions and legal/business details before public release.

## Firebase project content

Follow [docs/FIREBASE.md](docs/FIREBASE.md) for the two-project Spark setup, browser/server variables, least-privilege access and rules deployment. Follow [docs/PROJECTS.md](docs/PROJECTS.md) to enable the default Standard Firestore database and Email/Password Authentication, authorize maintainers and manage projects. Configure preview deployments with development project settings and production with its own project/identity; never promote a browser bundle built for a different project. The current zero-budget requirement means billing remains unlinked and no paid Firebase products or monetary budget alerts are provisioned. Confirm console usage/quota views after project creation. Existing Next.js hosting remains unchanged; this foundation does not deploy Firebase Hosting or App Hosting.

## Selected host: Cloudflare Workers Free

Use [docs/GITHUB-SECRETS.md](docs/GITHUB-SECRETS.md) for the complete production workflow and GitHub secret setup. This is a Worker deployment through OpenNext, not a static Pages build. `wrangler.json` configures only static assets and the Worker self-reference; no R2, KV, D1 or paid Images resources are created. OpenNext uses its default dummy cache, so do not introduce persistent ISR/revalidation requirements without reviewing cache storage and costs.

Production configuration belongs in the protected GitHub `production` environment, then reaches encrypted Worker runtime bindings during deployment. Keep development config in local ignored files. The workflow does not grant Firebase Admin access; the existing ADC helper remains Node.js-only pending a verified Worker-compatible provider for any future privileged Firebase feature. Published projects use rule-governed anonymous REST reads and authenticated browser editing, requiring no Admin credential. The public catalogue rechecks Firestore on every request so hidden/archived/deleted records cannot survive in a public content cache; see `docs/PROJECTS.md` for refresh and outage behavior. Review free-tier request/CPU limits and provider quotas before launch. No live deployment is performed by adding these files.

## Homepage project section setting

Deploy the updated Firestore rules and matching application before exposing the new control. Sign in at /manage/projects, then use Show project section or Hide project section. The fixed document siteSettings/projects contains only enabled (boolean) and revision (integer). Missing/invalid settings and Firebase read failures hide the section and its navigation; an enabled setting still requires at least one eligible published project. There are no new environment variables, private credentials or paid bindings. Each fresh request checks settings and content, so monitor Spark read quotas. See docs/PROJECTS.md for initialization, fallback policy and verification.

## Firebase authorization acceptance

Review [docs/FIREBASE-SECURITY.md](docs/FIREBASE-SECURITY.md) and deploy the updated Firestore rules before the matching application. No private Firebase credential is added to Workers. Existing public Firebase values and matching server selectors are required for the signed content-access preflight. Permit outbound HTTPS to www.googleapis.com (fixed Google public signing keys), identitytoolkit.googleapis.com (current account/revocation verification) and firestore.googleapis.com (the user's allowlist and rule-governed content reads). Ensure Firebase API restrictions allow the required Auth REST operation from this server; a browser-referrer-only key restriction can block it. Use API restrictions, never removing data authorization as a workaround.

Verify authorized and unauthorized accounts in development, immediate allowlist revocation, disabled-account server rejection, project/environment isolation, protected drafts and no sensitive monitoring payloads before production. Repeat with a controlled production administrator after deployment. Storage stays disabled/deny-all; the upload refusal boundary accepts no content. No billing upgrade or managed file upload is part of this change.

# Monitoring prerequisite

Complete [Sentry setup and launch acceptance](docs/MONITORING.md) before production deployment. Add `NEXT_PUBLIC_MONITORING_DSN`, `SENTRY_ORG` and `SENTRY_PROJECT` as production environment variables, and `SENTRY_AUTH_TOKEN` as a protected environment secret. Release and environment are generated by the workflow. The final deployment step uploads private maps and deploys the exact injected Worker; failed uploads stop deployment. Browser source maps are removed from public assets. Worker maps currently resolve generated OpenNext JavaScript; verify live stack usefulness before launch. Alerts require manual Sentry dashboard setup and confirmed email delivery.
