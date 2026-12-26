import 'server-only';
import { createRemoteJWKSet, jwtVerify, errors, type JWTVerifyGetKey } from 'jose';
import { getFirebaseServerConfig } from '@/shared/config/firebase.server';
import { getFirebasePublicConfig } from '@/shared/config/firebase';
import { ContentAccessError, type ContentAdministratorVerifier } from '../domain/contentAccess';
import { readFirebaseJson } from './firestoreProjects.server';
const googleKeys = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
  ),
  { timeoutDuration: 8000, cooldownDuration: 30000, cacheMaxAge: 600000 },
);
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new ContentAccessError('unavailable');
  return value as Record<string, unknown>;
}
export function createContentAdministratorVerifier(
  options: { resolveKey?: JWTVerifyGetKey; fetcher?: typeof fetch } = {},
): ContentAdministratorVerifier {
  return {
    async authorize(authorization) {
      if (
        !authorization ||
        authorization.length > 8192 ||
        !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(authorization)
      )
        throw new ContentAccessError('unauthenticated');
      const token = authorization.slice(7);
      const fetcher = options.fetcher || fetch;
      try {
        // Live credentials only. Emulator overrides and client-supplied identities are never accepted.
        const { projectId } = getFirebaseServerConfig();
        const { options: browser } = getFirebasePublicConfig();
        let verified;
        try {
          verified = await jwtVerify(token, options.resolveKey || googleKeys, {
            algorithms: ['RS256'],
            issuer: `https://securetoken.google.com/${projectId}`,
            audience: projectId,
            requiredClaims: ['exp', 'iat', 'auth_time', 'sub'],
            maxTokenAge: 3600,
          });
        } catch (failure) {
          if (
            failure instanceof errors.JWTExpired ||
            failure instanceof errors.JWTClaimValidationFailed ||
            failure instanceof errors.JWSSignatureVerificationFailed ||
            failure instanceof errors.JWSInvalid ||
            failure instanceof errors.JWTInvalid ||
            failure instanceof errors.JOSEAlgNotAllowed ||
            failure instanceof errors.JWKSNoMatchingKey
          )
            throw new ContentAccessError('unauthenticated');
          throw new ContentAccessError('unavailable');
        }
        const { payload } = verified;
        const uid = payload.sub;
        const authTime = payload.auth_time;
        const identity =
          payload.firebase &&
          typeof payload.firebase === 'object' &&
          !Array.isArray(payload.firebase)
            ? (payload.firebase as Record<string, unknown>)
            : undefined;
        const provider = identity?.sign_in_provider;
        if (
          payload.aud !== projectId ||
          identity?.tenant !== undefined ||
          typeof uid !== 'string' ||
          !/^[A-Za-z0-9_-]{1,128}$/.test(uid) ||
          typeof authTime !== 'number' ||
          !Number.isInteger(authTime) ||
          authTime < 0 ||
          authTime > Math.floor(Date.now() / 1000) ||
          typeof payload.iat !== 'number' ||
          authTime > payload.iat ||
          typeof provider !== 'string' ||
          provider === 'anonymous'
        )
          throw new ContentAccessError('unauthenticated');
        const signal = AbortSignal.timeout(8000);
        const accountResponse = await fetcher(
          `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(browser.apiKey)}`,
          {
            method: 'POST',
            cache: 'no-store',
            redirect: 'error',
            signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken: token }),
          },
        );
        if (!accountResponse.ok)
          throw new ContentAccessError(
            accountResponse.status === 400 || accountResponse.status === 401
              ? 'unauthenticated'
              : 'unavailable',
          );
        const accountData = record(await readFirebaseJson(accountResponse, 65536));
        if (!Array.isArray(accountData.users) || accountData.users.length !== 1)
          throw new ContentAccessError('unauthenticated');
        const account = record(accountData.users[0]);
        if (
          account.localId !== uid ||
          (account.disabled !== undefined && account.disabled !== false) ||
          typeof account.validSince !== 'string' ||
          !/^\d{1,13}$/.test(account.validSince) ||
          authTime < Number(account.validSince)
        )
          throw new ContentAccessError('unauthenticated');
        // This request uses the verified user's token, so Firestore rules still apply.
        const acl = await fetcher(
          `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/projectMaintainers/${uid}`,
          {
            cache: 'no-store',
            redirect: 'error',
            signal,
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (acl.status === 403 || acl.status === 404) throw new ContentAccessError('forbidden');
        if (!acl.ok) throw new ContentAccessError('unavailable');
        const aclData = record(await readFirebaseJson(acl, 8192));
        const active = record(record(aclData.fields).active);
        if (active.booleanValue !== true) throw new ContentAccessError('forbidden');
        return { uid };
      } catch (failure) {
        if (failure instanceof ContentAccessError) throw failure;
        throw new ContentAccessError('unavailable');
      }
    },
  };
}
