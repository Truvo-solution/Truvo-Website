# Firebase setup: separate environments, zero-budget Spark plan

## Current state

The repository provides browser and server initialization, environment checks, project-specific Firestore access rules and deny-all rules for unused products. No live Firebase project, database, IAM grant, usage alert or billing budget has been created or deployed by these files. Firebase is optional: the existing site continues to build without Firebase variables, and the public project area shows an unavailable state until configured. Firebase SDKs initialize only when needed. Cal.com remains the enquiry backend.

The requested Firebase budget is zero. Keep both projects on Spark with no Cloud Billing account linked. Firebase's monetary budget-alert workflow is for Blaze; do not enable billing just to create an alert. Spark has product quotas and availability limits, so monitor usage and expect operations to stop when a quota is exhausted. A budget alert is not a spending cap.

## Create the two projects step by step

1. Open the [Firebase console](https://console.firebase.google.com/) and sign in with the Google account that should administer the business projects. Protect that account with two-step verification.
2. Choose **Create a project** (or **Add project**). Use a clear development name such as `Truvo Website Dev`.
3. Review the generated project ID before creating it. Choose an available development ID, for example `truvo-website-dev-<unique-suffix>`. Record the actual ID; it is not the display name and is not a secret.
4. Leave Google Analytics disabled for this initial setup unless a reviewed analytics requirement exists. Complete project creation without linking a billing account or selecting Blaze.
5. In the project overview, confirm the plan is **Spark**. If an organization or existing project forces linked billing, stop and resolve that before continuing with a zero-budget setup.
6. Choose the web icon **</>** to register a web app. Use `Truvo Website Dev Web` as its nickname. Leave the optional Firebase Hosting setup unchecked; this repository runs its existing Next.js server and needs no hosting migration.
7. Complete registration and select the npm/configuration view. Record the web config's `apiKey`, `authDomain`, `projectId` and `appId`. The SDK is already installed in this repository; do not paste another initialization snippet into a component.
8. Repeat steps 2–7 for a second project, `Truvo Website Production`, with a different globally available project ID and web app nickname. Keep it on Spark too. Two web apps inside one project do not isolate the data.
9. In **Project settings → General**, verify and record each actual project ID and web app configuration. Keep the two sets separate. Register only actual deployment domains when enabling Auth later; do not mix production and local authorized domains.
10. In **Project settings → Users and permissions**, limit project access to the people who need it. Use read-only viewing for observers and narrowly scoped service roles for feature operators. Keep production administration restricted. Do not give a shared runtime identity Owner, Editor or Firebase Admin.

You do not need to enable products just to register the apps. **Project management now requires Firestore and Email/Password Authentication**: follow [PROJECTS.md](PROJECTS.md) for the exact development-first setup, maintainer allowlist and publication workflow. The initialization layer starts none of them automatically. If a future feature needs Firestore, choose a Spark-supported Standard/default database, review the location before creation and start in **production/locked mode**, never test mode. Deploy the tracked Firestore rules before storing project data; unused collections remain denied.

For this zero-budget plan, do not enable Cloud Storage, Cloud Functions, Firebase App Hosting or any workflow that requires upgrading to Blaze. Cloud Storage for Firebase requires Blaze as of February 3, 2026. Reconsider paid services only after a separate budget decision.

## Configure this Next.js application

Copy `.env.example` to an untracked `.env` if you do not already have one. Keep the existing contact settings. Enter development configuration locally:

```dotenv
NEXT_PUBLIC_FIREBASE_ENVIRONMENT=development
NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID=your-actual-development-project-id
NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID=your-actual-production-project-id
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-actual-development-project-id
NEXT_PUBLIC_FIREBASE_API_KEY=your-development-web-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-development-auth-domain
NEXT_PUBLIC_FIREBASE_APP_ID=your-development-web-app-id
FIREBASE_ENVIRONMENT=development
FIREBASE_PROJECT_ID=your-actual-development-project-id
```

These are illustrative placeholders, not a working configuration. Copy the actual values from the matching web app. Firebase web configuration identifies a project and is public; it does not authorize data access. Never paste service-account JSON, access tokens or private keys into `NEXT_PUBLIC_*` values. All public values are read through `src/shared/config/env.ts` and are compiled into the browser bundle at build time.

| Variable                                      | Purpose                                                                                                                           |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_FIREBASE_ENVIRONMENT`            | Explicit `development` or `production` selection; never inferred from `NODE_ENV` because preview builds also use production mode. |
| `NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID` | Pinned development project ID; must differ from the production ID.                                                                |
| `NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID`  | Pinned production project ID.                                                                                                     |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID`             | Active project's ID; must match the selected pinned ID.                                                                           |
| `NEXT_PUBLIC_FIREBASE_API_KEY`                | Public web API key from the active app's config; not a server credential.                                                         |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`            | Active app's auth domain from its web config.                                                                                     |
| `NEXT_PUBLIC_FIREBASE_APP_ID`                 | Active app's web application ID.                                                                                                  |
| `FIREBASE_ENVIRONMENT`                        | Server-only environment selector; must match the browser selector.                                                                |
| `FIREBASE_PROJECT_ID`                         | Explicit server target project; must match the active browser project.                                                            |

On preview deployments use the development values. On production, use `production`, the production active ID, production web configuration and matching server selectors. This project feature needs no privileged runtime identity. Keep both pinned IDs unchanged across deployments. Rebuild after changing public values; restart the server after server configuration changes. Local `NODE_ENV=development` cannot select the production project, and Vercel preview/production selectors are checked on the server. On other hosts, set deployment-scoped values carefully and isolate runtime identities through IAM.

The configuration helpers run when Firebase is requested, so unrelated marketing pages remain available without Firebase setup. Diagnostics name missing/invalid variables and remediation without echoing supplied values. A mismatched environment, reused project ID, conflicting `GOOGLE_CLOUD_PROJECT` or unsupported emulator variables fail before initialization. The public read adapter alone supports the isolated loopback demo emulator used by automated tests; live project IDs and production selectors cannot use that override. Registering the web app and validating config do not verify live IAM permissions.

## Browser and server integrations

The work feature uses the browser SDK for authenticated maintainer edits and anonymous Firestore REST from the Next.js server for published content. It does not call the Admin helper or require ADC on Cloudflare. Setup and schema details are in [PROJECTS.md](PROJECTS.md). The Node Admin guidance below applies only to future privileged consumers.

- Browser effects/events call `getFirebaseBrowserApp()` from `src/shared/lib/firebase/browser.client.ts`. It uses the modular web SDK and reuses a named app. It does not initialize during SSR, import, analytics or page rendering automatically. Do not initialize Firebase repeatedly in components.
- Node.js server infrastructure calls `getFirebaseAdminApp()` from `src/shared/lib/firebase/admin.server.ts`. It has the `server-only` marker and uses Application Default Credentials (ADC); it never reads private keys from public configuration. Use the Node.js runtime for consumers, not Edge.
- The optional `verifyFirebaseAdminCredentials()` preflight resolves a token without reading/writing application data. Its success confirms credential availability, not access to Firestore/Auth/other products. Do not expose the token or preflight as a public diagnostic endpoint.
- There is deliberately no shared barrel exporting both browser and Admin helpers. Architecture checks reject unsafe SDK imports; Next.js also enforces transitive `server-only` client boundaries.

For local server development, install the [Google Cloud CLI](https://cloud.google.com/sdk/docs/install) and configure ADC outside this repository. Prefer an approved development identity or service-account impersonation. `gcloud auth application-default login` stores credentials outside the repository, but a personal administrator account is broad: never reuse it for production or treat it as least-privilege runtime access.

For production, create a dedicated runtime service account in the production project, initially without product roles. Create a separate identity in development. Prefer the platform's attached service account or workload identity federation; grant only the exact permissions needed by an approved feature and only in its environment. Avoid downloaded service-account keys. `GOOGLE_APPLICATION_CREDENTIALS`, if used for an external identity configuration, must point outside the repository to a protected runtime-mounted file. No credential file is needed just to register the projects or use the browser initializer.

Admin SDKs bypass Firebase Security Rules. Rules do not constrain an administrator's credentials. Runtime IAM, feature authorization and input validation must enforce server access. The work feature uses rule-governed access as described in PROJECTS.md; it does not use privileged Admin credentials.

## Rules and deployment

`firebase.json` points to the project-specific Firestore rules and deny-all Storage/Realtime Database rules. They are safe baselines, not deployed enforcement. Keep unused products disabled; do not enable Storage or other paid products just to deploy every rule file.

After enabling Firestore for the work feature, an authorized administrator can deploy only its rules to an explicitly chosen project. The following uses the verified CLI version and never relies on an implicit default project:

```sh
npx --yes firebase-tools@15.38.1 login
npx --yes firebase-tools@15.38.1 deploy --only firestore:rules --project YOUR_ACTUAL_DEVELOPMENT_PROJECT_ID
```

Review the development result before deploying to production. Preserve any stronger existing feature rules; do not overwrite an existing live project's policy blindly. Replacing rules can stop existing clients or change access; review the complete policy before deployment. Rule changes that allow feature access require feature-specific emulator tests; no live authorization tests are run against production.

The ignore file excludes environment files, common service-account keys, local Firebase CLI state and ADC files. This is defense in depth, not secret detection: never create key files in the workspace. Do not log SDK config, raw credential errors, tokens or user records.

## Usage monitoring and the zero-budget decision

After creating **each** project:

1. Confirm the console still displays **Spark** and no Cloud Billing account is linked. Do not grant billing-management rights to runtime service accounts or ordinary feature developers.
2. Review the Firebase console's **Usage and billing** view and the usage tab of every enabled product. Record the project's quota/usage visibility before launch. New projects with no enabled products may have no usage charts yet.
3. Review available quota warnings/alerts for each selected product and assign someone to monitor them. Do not assume that account creation automatically installs custom email alerts. No notification recipient has been supplied for this setup.
4. Keep unnecessary products disabled and browser rules locked. If no-cost quota is exhausted, fix usage or wait for its reset; do not enable billing automatically.
5. Record the operational status as `Spark / billing unlinked / monetary budget alerts not applicable`, rather than claiming a budget alert was configured. Cloud Billing alerts-only budgets require Blaze-linked billing and do not pause services. They are intentionally not provisioned under the zero-budget instruction.

If you later authorize Blaze, first supply a nonzero budget/currency and notification recipient, review spend controls and permissions, then configure per-project budgets and verify email delivery. Do not rely on an alerts-only budget as a hard stop. No project monitoring or cloud alert configuration is active merely because this guide is checked in.

## Verification

```sh
npm run verify
npm audit
```

Tests cover environment mismatches, shared-project rejection, preview isolation, browser/Admin boundaries, SDK singleton reuse and sanitized credential diagnostics without calling live Firebase services. The full gate also covers the existing site. Live project creation, IAM grants, rules deployment and usage/billing settings require authenticated project access and are separate acceptance checks.

The Firebase SDK currently pins an older transitive gRPC version. `package.json` overrides only `@firebase/firestore`'s `@grpc/grpc-js` to the patched compatible `1.14.7`; the Admin dependency already uses that version. Re-evaluate the scoped override when upgrading Firebase, and remove it once upstream resolves to a patched dependency. Do not run `npm audit fix --force` or downgrade Firebase as a workaround.

References: [Firebase environment isolation](https://firebase.google.com/docs/projects/dev-workflows/general-best-practices), [web setup](https://firebase.google.com/docs/web/setup), [Admin ADC setup](https://firebase.google.com/docs/admin/setup), [Spark pricing](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), [budget alerts](https://firebase.google.com/docs/projects/billing/budget-alerts), [Storage billing requirements](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024), [Admin bypass of Firestore rules](https://firebase.google.com/docs/firestore/security/rules-conditions).

## Confirmed project mapping

The project IDs supplied for this repository are:

| Deployment                    | Firebase project ID        |
| ----------------------------- | -------------------------- |
| Local development and preview | `truvo-website-dev`        |
| Production                    | `truvo-website-production` |

The tracked `.env.example` pins these IDs and defaults to development, with web app keys left blank. Local `.env.local` holds the supplied development web app settings. The local production reference file has been removed. Configure production web settings directly in the protected GitHub `production` environment using [docs/GITHUB-SECRETS.md](GITHUB-SECRETS.md). Retrieve them from the production Firebase web app settings; keep only development configuration locally.

ADC is needed only for future privileged Node consumers; it is not needed for project publishing. Per-project maintainer authorization and rules deployment remain separate setup steps. The web app settings and project IDs do not establish server authorization, deployed rules, billing-plan status or live usage/alert configuration.
