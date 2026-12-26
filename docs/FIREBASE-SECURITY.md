# Firebase content authorization

## Scope and authority

The default Firebase Auth tenant is supported. Content administrators are individual authenticated users whose UID has `projectMaintainers/<uid>` with boolean `active: true`. This retains the existing maintainer schema; it is not a new client-editable role field. Only trusted Firebase/IAM administrators bootstrap/revoke allowlist entries. Anonymous users, Firebase anonymous-provider sessions, other tenants, arbitrary signed-in accounts and client-supplied `admin` flags do not grant editing rights.

Public project queries expose only published documents. Drafts/archives and slug reservations are private. The one deliberately public configuration document, `siteSettings/projects`, contains only the section's boolean and revision, never private content. All other collection paths remain denied. Published documents must never contain private information: Firestore reads whole documents, and privileged console/Admin writes bypass rules. The Next.js selector additionally rejects malformed/extra-field published records before rendering.

## Server and direct-client enforcement

The editor obtains a Firebase ID token after password sign-in and sends it only in the same-origin `Authorization` header to `GET /api/content/access`. The server:

1. Rejects absent, oversized or malformed bearer credentials.
2. Uses pinned `jose` to verify the RS256 signature against Google's fixed Firebase signing-key endpoint, plus exact project audience, issuer, expiration, issue/authentication times, UID and default-tenant/provider constraints. It never trusts unsigned decoded claims, caller identity headers or token-selected key URLs.
3. Calls Firebase Auth's account lookup with the verified token and rejects disabled, missing/mismatched or revoked sessions using `validSince`.
4. Reads the same UID's current allowlist document with that user's token. Only boolean `active: true` succeeds. This also remains subject to Firestore rules.

The result is only an authorization boolean. Missing/invalid credentials return 401, a missing/inactive allowlist entry returns 403, and dependency/configuration outages fail closed with 503. Responses use `private, no-store` and vary by Authorization. Token/account/profile/credential errors are not logged or returned. Only public signing keys are cached, with key rotation/cooldown managed by JOSE; account and role decisions are checked again for every server authorization operation.

The preflight is an additional server entry check, not a replacement for Firestore rules. Browser SDK requests bypassing the editor still require the active UID role and all schema/transaction rules. Revoke content access by setting `active: false` first, then disabling/revoking the Auth account if needed. A Firebase Auth token already issued can remain accepted by direct Firebase rules until expiry unless the allowlist is revoked; do not rely solely on disabling Auth for immediate content revocation. Requests already in flight may complete under their earlier authorization.

There are no privileged server project-write endpoints in this application. The server initializer in `shared/lib/firebase/admin.server.ts` only initializes Node ADC and grants no application-level user authorization. Admin SDK operations bypass rules: any future user-triggered privileged operation must call an authorization guard for each request and enforce IAM/input validation independently. Never treat access to server credentials as proof of a user's role. The current Worker does not use Admin/ADC.

## URL-only images and blocked uploads

The requested zero-budget policy remains in effect. There is no upload integration. The explicit refusal boundary at POST /api/content/uploads returns 403 before reading file bodies or initializing a storage provider. `firebase/storage.rules` denies every read and write for every user, object path, MIME type and size. **No uploaded file is accepted**, including otherwise-valid images; this is intentionally stronger than a type/size allowlist. Do not enable a bucket, link billing or replace these rules with authenticated-user access.

Project images are bounded validated URL/alt references, with at most six entries. JavaScript URLs, embedded credentials, unsafe local paths and malformed values are rejected. Images load directly in the browser using unoptimized image rendering and a no-referrer policy; the server never retrieves user-configured image URLs, so it cannot promise remote MIME/byte-size verification. External image hosts are outside Firebase Storage rules; trusted administrators must select public, licensed, suitably sized images. File-byte validation and uploaded-image support are deliberately absent under this policy, not silently simulated by checking a filename or Content-Type header.

## Rules audit and regression tests

The rules validate the complete schema on both create/update, bound every application string/list, preserve UUID/revision integrity, deny role self-assignment, reject anonymous/cross-tenant role use, and enforce atomic slug reservation/rename/deletion. Slug documents accept bounded UUID project IDs only and cannot be listed. Only archived projects can be permanently deleted, together with their reservation.

See [FIREBASE-AUTHORIZATION-AUDIT.json](FIREBASE-AUTHORIZATION-AUDIT.json) for the scoped audit. Emulator tests cover anonymous/outsider create-update-delete attempts, draft/archive reads and queries, settings authorization, role escalation, invalid/missing/oversized updates, atomic relationships and revocation. Server tests use real locally generated RSA signatures for cryptographic rejection/acceptance and mocked Auth/Firestore responses for current-account checks. They do not use production keys, real ID tokens or live user data.

```sh
npm test -- --maxWorkers=2
npm run test:firestore
npm run verify
```

The two-worker option reduces local DOM-suite resource contention without changing assertions or timeouts. `verify` retains the standard quality gate. Browser checks cover rejected server access and upload-boundary refusal for each tested MIME type. Storage rule source remains deny-all; live rule compilation/deployment and bucket/IAM checks are separate. The connected rules validation tool could not compile Storage rules because it has no active authorized Truvo project. Do not describe these local checks as a live security audit or cloud enforcement.

## Rollout and live checks

1. Review the tracked Firestore/Storage rules and the scoped audit. Preserve stronger existing policies when merging into another live ruleset.
2. Deploy Firestore rules to `truvo-website-dev`, then the matching application. Keep Storage disabled; if a bucket already exists, verify deny-all rules and audit Cloud IAM/ACL/token access separately. Storage rules do not govern other Google Cloud access paths or external hosts.
3. Confirm the development web config and server selectors refer to the same project. Existing public Firebase variables suffice; no Admin JSON or extra private Worker secret is required. Ensure Auth REST API restrictions permit the server lookup; retain API restrictions and the data rules.
4. Sign in with an approved administrator and exercise drafts, publication and settings. Confirm a non-administrator and forged/expired/foreign token are rejected, and allowlist revocation prevents further writes. Review account-disable/session-revocation behavior separately as described above.
5. Review proxy/Worker/APM settings: exclude Authorization, request bodies, account lookup responses, credentials and personal data from logs and replay capture. No application handler logs these values.
6. Repeat the reviewed rollout and acceptance checks in `truvo-website-production` with separate roles/configuration. No live rules, accounts, IAM, billing or project content were modified by this implementation.

References: [Firebase token verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens), [Auth account lookup and revocation boundary](https://firebase.google.com/docs/reference/rest/auth/), [Firestore rule conditions](https://firebase.google.com/docs/firestore/security/rules-conditions), [JOSE remote signing keys](https://github.com/panva/jose/blob/main/docs/jwks/remote/functions/createRemoteJWKSet.md).
