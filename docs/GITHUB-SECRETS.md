# GitHub production secrets and Cloudflare Workers setup

## What is prepared and what is not active

The repository has a manual `.github/workflows/deploy-cloudflare.yml` workflow for Cloudflare Workers using the OpenNext adapter. It runs the full reusable quality gate, checks production environment protection, builds with public configuration only, then uploads code and encrypted Worker runtime secrets together. It never deploys from a PR or feature branch.

No GitHub environment, production secret, Cloudflare token or live deployment has been created by these files. The currently authenticated GitHub account has write access but not administrator access. A repository administrator must complete the environment and branch protection steps below. The workflow refuses to continue if those protections are absent.

Only development configuration belongs in local `.env.local`. Production values must be entered in the GitHub **production environment**, not repository-wide secrets. The old ignored production reference file is removed; obtain the production Firebase web settings from the Firebase console when adding them to GitHub. `.env.example` contains names, safe defaults and project IDs only.

## 1. Create the protected GitHub environment

1. Open [repository settings](https://github.com/Truvo-solution/Truvo-Website/settings), then **Environments → New environment**.
2. Name it exactly **production** and choose **Configure environment**.
3. Under **Deployment branches and tags**, choose **Selected branches and tags**. Add exactly one rule: **Branch → main**. Do not add tags, wildcards, development branches or PR merge refs.
4. If the team has another maintainer, configure required reviewers for production approval. Restrict administrator bypass according to the team's policy. Reviewers are recommended but the workflow does not invent a reviewer identity.
5. Protect `main` under **Rules → Rulesets** or branch protection settings. Require pull requests and the GitHub Actions **verify** check, require the branch to be up to date and apply enforcement to administrators. See the existing baseline `.github/main-branch-protection.json` and `CONTRIBUTING.md`. Preserve any stronger existing policy.
6. Save the environment and branch rules before trying to run deployment. Do not rely on GitHub automatically creating an unprotected environment from workflow YAML.

If these settings are unavailable, ask the repository owner/administrator to create them. Write access alone does not provide permission to administer environments. Do not downgrade to repository-wide secrets as a workaround.

## 2. Prepare the free Cloudflare target and deployment token

This application has API routes. Use **Cloudflare Workers**, not a static Pages upload. The repository keeps its Next.js build and uses the supported OpenNext adapter. No R2, KV, D1, paid Images or Firebase App Hosting resources are configured.

1. Sign in to the Cloudflare dashboard and confirm the account uses **Workers Free**. Do not enable a paid plan.
2. Under **Workers & Pages**, create a Worker named **truvo-website** with the default starter. This lets you confirm the account's actual `workers.dev` address before configuring the site origin. The production workflow will later replace that starter with this application.
3. Record the account ID from the account/Worker dashboard and the real HTTPS Worker URL. A custom domain can be connected later, but its origin must be set consistently in the build and runtime configuration.
4. Open **Account API tokens → Create Token**. Use the **Edit Cloudflare Workers** template and scope it to this one Cloudflare account. Use only Worker script deployment permissions and account metadata reads needed by Wrangler. Do not use a Global API Key or grant unused R2/KV/zone-edit permissions for a `workers.dev` deployment. Set an appropriate expiry and rotation process.
5. Save the generated API token directly as the GitHub environment secret `CLOUDFLARE_API_TOKEN`. Do not put it in a local `.env`, source file, screenshot or chat. Set the account ID as the environment variable `CLOUDFLARE_ACCOUNT_ID`.

Cloudflare's published Workers Free limits include 100,000 requests/day and 10 ms CPU/request. Network waits are separate from CPU time. The deployed Next.js/API workload still needs measurement against these limits; this setup does not guarantee that every workload fits the free tier, and does not enable paid upgrades. Review [current limits](https://developers.cloudflare.com/workers/platform/limits/).

## 3. Add GitHub environment variables

In **Settings → Environments → production → Environment variables**, choose **Add environment variable** for each required entry:

| Name                               | Value / where to obtain it                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------- |
| `CLOUDFLARE_ACCOUNT_ID`            | Your Cloudflare account ID.                                                                       |
| `NEXT_PUBLIC_SITE_URL`             | The actual HTTPS origin of the Worker or connected domain; no path, credentials or query string.  |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`   | Public key for a Turnstile widget restricted to that production hostname, using action `contact`. |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `truvo-website-production.firebaseapp.com` from the production web app config.                    |
| `NEXT_PUBLIC_FIREBASE_APP_ID`      | Production Firebase web `appId`, from **Project settings → General → Your apps**.                 |
| `CALCOM_EVENT_TYPE_ID`             | The intended production Cal.com event's positive integer ID.                                      |

The workflow already pins these values; do not add duplicate overrides:

```dotenv
NEXT_PUBLIC_FIREBASE_ENVIRONMENT=production
NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID=truvo-website-dev
NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID=truvo-website-production
NEXT_PUBLIC_FIREBASE_PROJECT_ID=truvo-website-production
FIREBASE_ENVIRONMENT=production
FIREBASE_PROJECT_ID=truvo-website-production
```

Optional environment variables:

| Name                | Default / use                                                             |
| ------------------- | ------------------------------------------------------------------------- |
| `CALCOM_USERNAME`   | Optional account username for event discovery.                            |
| `CALCOM_EVENT_SLUG` | Defaults to `15min`.                                                      |
| `CALCOM_TIME_ZONE`  | Defaults to `Asia/Colombo`.                                               |
| `CONTACT_RECIPIENT` | Required only for an optional additional inbox/CRM notification receiver. |

The deployment sets `CONTACT_CLIENT_IP_HEADER=CF-Connecting-IP`, using Cloudflare's ingress-provided visitor IP. It does not accept an arbitrary client-selected forwarding header. Retain Cloudflare ingress guarantees if introducing another proxy or Worker in front of this application.

## 4. Add GitHub environment secrets

On the same **production** environment page, choose **Add environment secret**. Enter these names exactly and paste each value directly into GitHub:

| Secret name                    | Source                                                                                                                  |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`         | The scoped deployment token created above. Used only to deploy; never sent as a Worker runtime binding.                 |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | The `apiKey` from the **production** Firebase web app config. Public by design, but stored centrally here as requested. |
| `CALCOM_API_KEY`               | Server-side key for the intended Cal.com account/event.                                                                 |
| `TURNSTILE_SECRET_KEY`         | Private secret matching the production Turnstile widget.                                                                |
| `CONTACT_REDIS_REST_URL`       | Credential-free HTTPS URL of the Upstash-compatible shared rate-limit service.                                          |
| `CONTACT_REDIS_REST_TOKEN`     | Private Redis REST bearer token.                                                                                        |
| `CONTACT_SECURITY_SECRET`      | A cryptographically random secret of at least 32 characters; generate/save it through your password or secret manager.  |

The contact security settings are required so deployment cannot publish an enquiry form without its production protections. Use the providers' available free offerings only if their quotas and account terms meet your zero-budget requirement; no provider account is provisioned by this workflow.

If enabling an extra notification receiver, also add **both** `CONTACT_DELIVERY_URL` and `CONTACT_DELIVERY_TOKEN` as environment secrets and `CONTACT_RECIPIENT` as an environment variable. Leave all three unset when Cal.com alone holds the enquiry record and sends its configured host notifications.

No service-account JSON or Firebase private key is requested. Firebase web configuration is not an Admin credential and will be visible in the browser bundle. Server secrets do not use a `NEXT_PUBLIC_` prefix. GitHub masks configured secrets in logs, but do not add diagnostic `echo`, environment dumps or artifact uploads containing secret payloads.

## 5. Runtime secret handling

The build step receives public configuration only; Cal.com, Redis, Turnstile private credentials and the Cloudflare deployment token are available only to the final deployment step. `scripts/deploy-cloudflare.mjs` explicitly selects allowed runtime bindings, writes them to a restricted temporary file in the runner's temporary directory, invokes Wrangler with `--secrets-file`, and removes the file in a `finally` block. Code and runtime secrets are uploaded together. The Cloudflare deployment token and GitHub token are never placed in the Worker payload.

Production settings remain centrally managed through the GitHub environment. The running Worker also needs encrypted runtime bindings, so the workflow provisions those automatically. They cannot exist only inside the build process. Do not upload the secret file as an artifact or include it in `.open-next/` or source control. Built-in Worker request logs/traces and source map uploads are disabled in `wrangler.json`; review any account-level monitoring separately to avoid recording personal data.

The existing Firebase Admin helper is for Node.js with ADC. This workflow does not provide Google ADC or claim that Firebase Admin/gRPC works on Workers. No current feature calls that helper in the Worker. Before adding privileged Firebase operations on Cloudflare, implement and test a Worker-compatible credential/transport adapter with least-privilege permissions; do not paste a service-account private key into public config. Firebase browser configuration and the current Cal.com HTTP integration do not require an Admin private key.

Firebase projects remain on Spark with billing unlinked, as previously requested. This Cloudflare deployment does not change Firebase IAM, deploy Firebase rules or configure billing alerts.

## 6. Review, merge and run deployment

1. Review the code/workflow changes, run `npm run verify` and merge through a passing PR to protected `main`. This gate now includes the OpenNext build, Wrangler dry-run and local Worker runtime smoke checks in addition to the existing application/browser checks.
2. Open **Actions → Deploy production to Cloudflare → Run workflow**. Choose **main**. Deployments are manual; merging does not automatically publish production.
3. Complete any configured environment approval. If protection or a required value is missing, the job stops with names of the missing settings, without printing their values.
4. After deployment, test the homepage, `/privacy`, static assets, metadata and an authorized controlled Cal.com enquiry. Verify the actual Cal.com record and intended host notification inbox separately; HTTP acceptance does not prove email delivery.
5. Review Worker CPU/error/request metrics and free-plan usage. Check that contact failures retain input, rate limits work, and monitoring excludes personal data. Do not enable a paid plan automatically to hide resource-limit failures.

The workflow must be committed and merged into the default branch before it appears in the Actions run menu. Repository files and local tests are not proof that environment protection, secrets or a deployment are active on GitHub/Cloudflare.

## Local commands and diagnostics

```sh
npm run verify
npm run build:cloudflare
npm run check:cloudflare
npm run test:cloudflare
npm run preview:cloudflare
```

These commands use development configuration locally; they do not deploy. `npm run deploy:cloudflare` is restricted to the reviewed main-branch GitHub manual workflow. Generated `.open-next/`, `.wrangler/` and `.dev.vars*` files are ignored.

The current Windows Application Control policy blocks the formatter's native binding, so local `npm run verify` cannot complete its formatting stage. Do not disable that policy or weaken the checks. Use an approved environment/CI runner for the remaining checks, and distinguish those results from checks actually run here. Cloudflare Worker compilation and dry-run passed locally. The local workerd preview could not start on this Windows machine (`spawn UNKNOWN`); the runtime smoke check must pass on the approved CI runner before publishing.

References: [GitHub environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments), [Cloudflare GitHub deployment](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/), [atomic Worker secret upload](https://developers.cloudflare.com/workers/configuration/secrets/), [OpenNext setup](https://opennext.js.org/cloudflare/get-started), [Cloudflare Next.js deployment paths](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/), [Cloudflare visitor IP headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/).

## Firestore project publishing

Enable the default Standard Firestore database and Email/Password Authentication separately in each project, deploy the tracked rules, and authorize individual UIDs as described in [PROJECTS.md](PROJECTS.md). The project reader uses anonymous rule-governed REST; the editor uses the browser SDK and per-environment maintainer allowlist. No Firebase Admin key, maintainer password or additional Worker secret is needed. Existing public Firebase values and matching server selectors are sufficient. Validate publishing in development before production.

# Sentry monitoring

Create the free account and configure alerts using [MONITORING.md](MONITORING.md). Under the GitHub `production` environment add variables `NEXT_PUBLIC_MONITORING_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, and secret `SENTRY_AUTH_TOKEN` with source-map upload scope `org:ci`. Do not add the token to local production files or build variables. The workflow creates the commit-based release and production environment labels. Its final deployment step alone can access the token, and the running Worker never receives it. A missing configuration or upload failure prevents deployment; cloud alert configuration and live acceptance remain separate manual steps.
