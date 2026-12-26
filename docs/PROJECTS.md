# Firestore projects: setup and publishing

The website reads real published projects through the Next.js server. No sample projects are used as a production fallback. Missing configuration or a failed read shows a temporary-unavailability message; a configured empty database shows an empty catalogue. `/manage/projects` is the maintainer editor and `/projects/<slug>` is a published project page.

## 1. Enable development services

1. Open the [Firebase console](https://console.firebase.google.com/) using the account that owns **truvo-website-dev**. Verify the project ID in Project settings. Do not configure the production project first.
2. Open **Build → Firestore Database → Create database**. Select the **Standard edition**, default database `(default)`, and production/locked mode. Review the location carefully before creating it: choose a location appropriate for your users and data requirements; it cannot be changed in place. Keep the project on **Spark**, with billing unlinked.
3. Open the database's **Rules** tab. Replace its contents with the complete tracked `firebase/firestore.rules` file and click **Publish**. Do this before storing content. Storage and Realtime Database rules remain deny-all; those products are not required.
4. Open **Build → Authentication → Get started → Sign-in method**, enable **Email/Password**, and save. Email link sign-in is not needed. Configure a strong password policy in Authentication settings.
5. In **Authentication → Users**, add an individual maintainer account with a strong password, communicated privately. Copy its UID. Do not put the password or UID list in GitHub secrets or application source. There is no public sign-up UI; a Firebase account alone grants no editing rights.
6. In **Firestore → Data**, create collection `projectMaintainers`. Use that exact UID as the document ID and add a **boolean** field `active` set to `true`. Only a trusted project administrator should manage these records through the console; browser clients cannot grant themselves access. Set `active` to `false` to revoke future reads/writes. Already-displayed data stays visible until the editor closes.
7. Review **Authentication → Settings → Authorized domains**. Add only the actual development hostname where needed. Keep production domains in the production project. Authorized domains do not replace Firestore authorization rules.
8. Set the development web app values and matching server selectors in ignored `.env.local` as described in [FIREBASE.md](FIREBASE.md). Restart `npm run dev`, visit `/manage/projects`, and sign in. Sessions use Firebase in-memory persistence; reloading or closing the tab clears the session.

If your account cannot see this project, ask its owner for appropriate access or sign into the correct Google account. Do not create a replacement database in an unrelated project. The currently connected Firebase account could not access either Truvo project during implementation; no live database, Auth setting, allowlist or rules deployment was performed.

Firebase's official guides explain [enabling password sign-in](https://firebase.google.com/docs/auth/web/password-auth) and [deploying Firestore rules](https://firebase.google.com/docs/firestore/security/get-started). Console IAM administrators bypass rules, so publish normal content through the editor rather than editing project documents directly.

## 2. Create and publish a project

1. Select **New project**. Its UUID v4 is generated once; updates retain it. Enter a title, a unique lowercase hyphenated URL slug, category and non-negative integer display order. Lower order appears first; ID breaks ties deterministically.
2. Save a draft whenever the required identity fields are complete. Drafts may have an empty description and no images. Remove unfinished image rows before saving a draft; a supplied URL must still be valid.
3. Add a description and one to six images before publishing. Every published image requires meaningful alternative text. Use existing `/path` site assets or public HTTPS image URLs without embedded credentials, fragments or whitespace. Upload assets through your chosen image host; this implementation does not provision Firebase Storage or upload files. Ensure image URLs are public and permission to publish is confirmed.
4. Click **Publish project**. A success message appears only after the Firestore transaction commits. Firestore independently enforces field types, limits and publication requirements even when a caller bypasses the UI. Maximums: title 120 characters, description 2,000, URL 1,024, alternative text 250, slug 80 and display order 999,999. Categories are Brand, Creative and Digital.
5. Use **View published project** after a successful save to open a fresh `/projects/<slug>` page, or **View website** to open the homepage. Verify the image alternative text and category filters. **Save as draft / hide** removes a published project from new public requests while retaining its content. Changing a slug changes its URL without changing its ID; there is no automatic redirect from the old slug.

A `projectSlugs/<slug>` reservation is saved atomically with the project. Concurrent duplicate slugs are rejected. A revision number prevents silently overwriting another maintainer's edit. On a conflict, copy your unsaved changes, reload the catalogue, select the current project and reapply them. On a network or permission failure, fields remain available for correction/retry. Use the lifecycle controls below for archival and permanent removal.

Do not put private information in published project fields. Published documents are publicly readable in full through Firebase; the Next.js selector additionally strips workflow fields before rendering. Unknown fields, malformed content, mismatched IDs and conflicting slugs are excluded by the server, including documents written by privileged tools that bypass security rules. Repair malformed documents as drafts through a trusted administrator before returning to the editor.

## 3. Refresh and hosting behavior

Every new public page request reads current published records from Firestore on both Cloudflare and Node.js. There is no cross-request project cache, so a successful hide, archive or deletion takes effect on the next request started after the commit (subject to network/backend availability). React memoization deduplicates reads only within a single request. Open tabs and in-flight requests can still contain data fetched before the change; reload them. No static homepage snapshot, persistent ISR/R2 or stale-content outage fallback is used. This favors publication privacy over cached read savings; monitor Spark read quotas.

The server makes anonymous HTTPS Firestore REST queries constrained to `status == published`, ordered by document ID and paged in batches of 100. It uses no service-account credentials and remains subject to the deployed Firestore rules. Reads have an eight-second deadline and bounded response sizes. The editor uses the modular browser SDK and Firebase Auth; only authenticated allowlisted maintainers can list drafts or commit content. Slug reservations and maintainer records are not public. Application handlers do not log project payloads or authentication credentials.

The catalogue supports at most **500 projects** and six images per project. Exceeding the bound produces an actionable editor error and a public unavailable state; plan pagination and a separate archive policy before reaching that scale. Images load directly from their public source (no paid image transformation binding). Watch image size, licensing and external-host availability. Firestore rules cannot cap a collection's total document count; monitor usage and enforce the supported catalogue size operationally.

Spark quotas can stop reads/writes; fresh publication checks consume reads and do not guarantee availability or a monetary budget alert. Follow [Firebase usage monitoring](FIREBASE.md) and verify quotas in both projects. No paid database, storage or billing configuration is required by these files.

## 4. Production checklist

Repeat development steps in **truvo-website-production**, with separate maintainer accounts/UIDs, allowlist and rules deployment. Verify the project ID before each console action. Use the protected GitHub `production` environment for the production web configuration and matching runtime selectors; see [GITHUB-SECRETS.md](GITHUB-SECRETS.md). These settings already cover this feature: do not add Admin JSON, a service-account key or maintainer passwords to the Worker. Keep development values local.

Before launch, confirm denied anonymous drafts/writes, denied signed-in non-maintainer writes, valid maintainer publication, concurrent slug rejection, the deployed query/index behavior, immediate exclusion on new requests after hide/archive/delete, and the real production domain. The public query uses a normal status index and document-ID ordering; keep automatic indexing enabled for status. The emulator does not validate production indexes or quotas, so a development-project smoke check remains required.

## 5. Local and CI checks

Install **Node.js 24+**, **Java 21+**, locked npm dependencies and Playwright Chromium (or approved installed Chrome on Windows). Keep ports **8080** (Firestore), **3100** (Next.js browser tests) and **3101** (Worker smoke test) free.

```sh
npm ci
npx playwright install chromium
npm test
npm run test:firestore
npm run build
npm run test:e2e
npm run verify
```

`test:firestore` exercises deployed-rule semantics and real SDK transactions against a loopback demo project; `test:e2e` seeds only that disposable emulator and checks the production Next.js server. The runner downloads the official pinned Firestore emulator JAR once into ignored `.firebase-emulators/` and verifies SHA-256 before execution. Neither command needs live credentials or writes to a live Firebase project. GitHub CI installs Java and runs these checks as part of `verify`. Emulator results do not prove live account setup, indexes, quotas or deployment success.

## 6. Hide, archive, restore and permanently delete

Deploy the updated `firebase/firestore.rules` separately to development and production before using lifecycle actions. Deploy the matching application build too; an old Worker can retain the previous publication cache behavior. Review the rules and validate in development first. No live rules or content were changed by implementation.

- **Draft / hide:** use **Save as draft / hide** to retain all content and the slug while hiding it publicly.
- **Archive:** use **Archive project** to retain content in an archived state. Anonymous document reads, archived queries, homepage rendering and detail URLs exclude it. Archival retains its slug reservation.
- **Restore:** select the archived project and use **Save as draft / hide**, then review its content and publish. Direct archived-to-published writes are denied by the adapter and rules.
- **Permanent deletion:** archive and save first. Type the exact slug in **Permanent deletion** and click **Permanently delete project**. Both the document and its slug reservation are removed in one transaction. Stale revisions and changed slug values prevent deletion; failures retain the selected fields and confirmation for retry. No bulk delete is provided.
- **URLs:** hidden, archived and removed detail URLs return 404 on new successful public reads. An unavailable database produces the existing noindex/unavailable page rather than pretending content was deleted. There are no automatic redirects. A released slug can be assigned to a different project later, at which point that URL belongs to the new project.
- **Media:** only this project's image references are removed. Existing media are external HTTPS URLs or shared repository assets, with no owned upload/delete API or complete cross-content reference registry. Physical files are retained, including unreferenced files; deleting an external URL would not prove ownership or absence of other uses. Future physical cleanup must introduce an owned asset registry, check all content references atomically and use an authenticated provider adapter. No image host credentials or paid storage product is added.

### Rule regression review

The emulator suite verifies denied anonymous draft/archived reads and unconstrained queries, denied outsider writes and allowlist escalation, strict schemas on create and update (including oversized/missing/type-mismatched fields), immutable ID and revision checks, archived-to-published denial, archive restoration, denied partial deletes, atomic authorized deletion, stale-delete rejection and shared-image reference preservation. The public adapter tests reject cached publication snapshots after a status change. Browser tests check archived detail URLs return 404. These are local emulator/browser results, not deployed-rule enforcement.

The model contains no per-user private profile, timestamps, counters or subcollections. Such attack categories are outside this schema; unmatched paths remain denied. Rules do not constrain privileged console/IAM access. Review the complete policy before deploying it to either project. Atomic relationship validation uses Firebase's [post-write rule checks](https://firebase.google.com/docs/firestore/security/rules-conditions).

## 7. Control the entire homepage project section

Deploy the matching application and updated `firebase/firestore.rules` to the intended environment first. This is a one-time feature deployment; subsequent visibility changes need no code deployment.

1. Sign in to `/manage/projects` as an allowlisted maintainer.
2. In **Homepage project section**, click **Show project section** or **Hide project section**. A confirmation appears only after Firebase accepts the transaction. Pending changes prevent duplicate clicks; failed writes preserve the accepted setting and allow retry.
3. Reload the public website. The section appears only when the saved setting is enabled **and** at least one valid published project exists. Disabled or empty sections leave no placeholder or reserved scroll runway. Their primary/mobile/footer Work links disappear; blog navigation follows the same decision. Other sections retain their own layout and animations.
4. If another maintainer changes the setting, a stale update is rejected. Click **Reload section setting** and review its current value before retrying.

The fixed document is `siteSettings/projects`, with exactly `enabled` (boolean) and `revision` (positive integer). It contains no credentials or private information. Maintainers can initialize it through the editor; a missing document defaults to disabled and revision zero in memory. If an administrator initializes it through the console, use `enabled: true` or `false` as a real boolean and `revision: 1` as an integer. Browser clients cannot delete it or change unrelated settings. Keep development and production documents separate.

**Fallback policy:** missing configuration, a missing/invalid setting, permission errors, timeouts, Firebase outages, or failed published-content reads hide the entire section and its associated navigation on new page requests. There is no stale/default-visible content fallback and no empty error panel. Other homepage content remains available. The setting read and subsequent content read each have an eight-second deadline; failed requests may therefore delay rendering before the hidden fallback is returned. A disabled setting skips content reads. Every enabled request consumes both setting and catalogue reads: monitor Spark quotas as described in FIREBASE.md.

Open browser tabs and prefetched client navigation do not update in real time. Use a full reload after changing visibility. Header, footer and project markup use one server snapshot on the homepage, avoiding mismatched navigation or client hydration. ScrollTrigger refreshes when the section is added/removed. The homepage switch does **not** unpublish individual projects or block their existing published detail URLs; use the lifecycle controls for that.

Tests cover missing/disabled/invalid/outage/empty policies, public boolean decoding, maintainer-only validated writes, revision conflicts, hidden/restored navigation, desktop/mobile layout and animation behavior. These local tests do not verify a live settings document or deployed rules. Review the rules before deployment; the fixed public setting is intentionally readable, while writes require the maintainer allowlist.
