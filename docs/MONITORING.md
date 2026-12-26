# Error monitoring

## Decision and cost

Use Sentry SaaS for errors only. Firebase announced [Crashlytics Web public preview](https://firebase.blog/posts/2026/11/crashlytics-web-public-preview). Its [setup requires Blaze](https://firebase.google.com/docs/crashlytics/web/get-started), and the [preview has no SLA or deprecation policy and can introduce incompatible changes](https://firebase.google.com/docs/crashlytics/web/get-deobfuscated-reports). This does not fit this project's zero-budget Firebase configuration. Do not enable billing for monitoring.

[Sentry Developer](https://sentry.io/pricing/) offers a free, single-user allowance with 5,000 errors per month, 30-day retention and email alerts. Confirm the current allowance during signup and keep paid upgrades disabled. Quotas, blockers and network failures can prevent reports; monitoring is best effort. No session replay, performance tracing, application logs or analytics are enabled. No Sentry account, live reporting, alert recipient or live acceptance test has been configured by the repository changes.

## Account and GitHub setup

1. Create a Sentry account and choose the free Developer plan. Create a JavaScript project for Truvo. Select the data region appropriate for the business. Skip the generated SDK installer: this repository already contains the integration.
2. Under project settings, **Client Keys (DSN)**, copy the public DSN. Find the organization and project slugs in their settings. The DSN is public configuration; an organization auth token is private.
3. Enable the project's **Prevent Storing of IP Addresses** setting and review server-side data scrubbing. Confirm the privacy policy describes this processor and its retention. Do this before enabling production reporting.
4. In GitHub, open this repository → Settings → Environments → `production`. Follow [GITHUB-SECRETS.md](GITHUB-SECRETS.md) for main-only protection and the existing deployment variables.
5. Add environment **variables** `NEXT_PUBLIC_MONITORING_DSN`, `SENTRY_ORG` and `SENTRY_PROJECT` using the values from Sentry. Keep `NEXT_PUBLIC_SITE_URL` set to the real production HTTPS origin. The workflow supplies `NEXT_PUBLIC_MONITORING_ENVIRONMENT=production` and `NEXT_PUBLIC_MONITORING_RELEASE=truvo@<full commit SHA>` automatically.
6. Create a Sentry organization auth token with the documented [source-map upload permission, `org:ci`](https://docs.sentry.io/api/permissions/). Store it as the GitHub production environment **secret** `SENTRY_AUTH_TOKEN`. Never paste it into chat, local production files or a `NEXT_PUBLIC_*` variable. Rotate it if exposed.
7. Configure the email alerts below, then run the manual main-branch production workflow. Missing monitoring configuration, missing upload credentials or failed map uploads stop deployment. The token is available only to the final deployment step and is excluded from the Worker environment.

Development monitoring is optional. Leave all three public monitoring variables empty to disable it. For a separate development Sentry project, add its public DSN, `NEXT_PUBLIC_MONITORING_ENVIRONMENT=development`, a non-sensitive release such as `truvo@local`, and the local `NEXT_PUBLIC_SITE_URL` to `.env.local`. Do not put a production upload token there. All three monitoring fields and a site origin are required when enabling reporting. Rebuild after changing public values.

## Data and error handling

`src/shared/lib/monitoring` is the only SDK integration boundary. The browser installs unhandled error and rejection handlers. React route/root boundaries provide generic retry screens. Next.js request errors, unexpected booking delivery failures, catalogue failures and unavailable authorization infrastructure report fixed operation codes. Expected validation failures and ordinary unauthorized requests are excluded.

Reports are rebuilt from an allowlist: operation, error type, compiled frame location, release, environment, timestamp, event ID and source-map debug IDs. Arbitrary error messages, stack function names, request URLs, query strings, headers, cookies, forms, provider responses, user identifiers, breadcrumbs, local variables and source context are discarded. Browser frames must match the configured site origin and compiled chunk paths. IP metadata uses a zero-address sentinel; the provider's IP-storage prevention must also be enabled. Sentry still receives network connections and uploaded source code: review its data-processing terms and access permissions.

The browser limits reports to ten per minute per page. Server reports are deduplicated to one per operation per minute per running instance; this is not a global quota. A monitoring failure never substitutes success for a failed business operation or logs the original error. The protected maintainer test bypasses server deduplication so a deliberate test can be repeated.

## Source maps and deployment

With monitoring enabled, the Cloudflare build prepares private artifacts under ignored `.monitoring/`, injects debug IDs and removes browser `.map` files from public assets. The final deployment uploads private maps using the [Sentry CLI](https://docs.sentry.io/platforms/javascript/sourcemaps/uploading/cli/) before publishing the exact injected Worker. A SHA-256 manifest prevents uploading maps for different Worker bytes. Never publish `.monitoring/` as static assets or commit generated maps.

Browser maps resolve compiled code back to application source. OpenNext currently discards intermediate Worker mappings; the final Worker map resolves to generated adapter JavaScript rather than guaranteeing original TypeScript for every server frame. Verify the usefulness of the actual production frames during acceptance. An alternative Node host needs its own deployment/map pipeline; the Cloudflare pipeline is the supported production path here.

## Alerts and launch verification

In the Sentry dashboard, create an issue email alert scoped to this project, environment `production`, tag `critical:true`, level `fatal`. Trigger on new issues and regressions, and select a confirmed business/maintainer email as the action. Also configure an error-volume alert if the free plan permits it. Use the dashboard's test action and confirm receipt. No email address has been supplied yet; checked-in configuration does not configure a cloud alert.

The alert should include the issue link, operation, release and environment. The responder checks deployment health, the affected booking/content/auth provider, and the relevant release. Roll back a faulty release through the normal deployment workflow. Do not request enquiry contents or credentials in monitoring comments. For a delivery alert, verify the provider independently before retrying to avoid duplicate bookings.

Before launch:

1. Sign in as an authorized maintainer at `/manage/projects` on the deployed site. Use **Send monitoring test**. This uses authenticated, same-origin `POST /api/content/monitoring-test`; no public crash route is exposed.
2. A success receipt means ingestion returned HTTP success. It does **not** prove dashboard processing, readable maps or email delivery. Open that event ID in Sentry and check the exact commit release, production environment, operation and mapped stack.
3. Confirm a browser error from a controlled non-production test is reported and mapped. Review the event JSON for the exclusions listed above; do not insert real personal information to test filtering.
4. Confirm the critical test email reaches the intended recipient. Record release, event ID, mapped frame, alert receipt and reviewer in the release checklist. Resolve the test issue afterward.
5. Keep launch acceptance pending if any step fails. Mocked tests verify transport and privacy behavior but never establish live reporting or live alert delivery.

Run `npm test -- --maxWorkers=2` for privacy, envelopes, retry screens and authorization regressions. Run `npm run test:monitoring` for real browser SDK handling of unhandled errors and rejected promises, privacy filtering, debug IDs and minified source-map resolution. That fixture intercepts all external traffic locally and never sends a real Sentry event. On Windows set `$env:PLAYWRIGHT_CHANNEL = 'chrome'` to use installed Chrome. The check is included in `npm run verify` and CI.

## Implementation verification record

Local `npm run verify` passed architecture boundaries, lint, formatting, TypeScript, 190 unit/integration tests, the intercepted browser monitoring check, 20 isolated Firestore security tests, the Next.js build, 32 desktop/mobile Chrome emulation tests, the OpenNext build and Wrangler deployment dry run. The final Worker runtime smoke check failed to start: a direct `workerd.exe --version` check confirmed Windows Application Control blocks the executable. The full command therefore did not pass. Run the unchanged gate on an approved Linux/CI runner before release; no remote CI success or physical-device testing is claimed.

A separate `npm run build:cloudflare` with synthetic public staging monitoring configuration passed private source-map preparation and the exact prepared Worker deployment dry run. The monitored bundle was approximately 2.53 MiB compressed, below the 3 MiB Free limit, with zero public `.map` assets. `npm audit --omit=dev` reported zero vulnerabilities. Source-map upload to Sentry, live event processing and email alert delivery remain unverified because no account or upload credential exists yet.
