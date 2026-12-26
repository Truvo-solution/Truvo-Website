import 'server-only';
import { reportServerFailure } from '@/shared/lib/monitoring/report.server';
import { ContentAccessError } from '../domain/contentAccess';
import { createContentAdministratorVerifier } from '../infrastructure/firebaseAuthorization.server';
export async function checkContentAdministratorRequest(request: Request): Promise<Response> {
  const headers = {
    'Cache-Control': 'private, no-store',
    Vary: 'Authorization',
    'X-Content-Type-Options': 'nosniff',
  };
  try {
    await createContentAdministratorVerifier().authorize(request.headers.get('authorization'));
    return Response.json({ authorized: true }, { headers });
  } catch (failure) {
    const code = failure instanceof ContentAccessError ? failure.code : 'unavailable';
    if (code === 'unavailable') await reportServerFailure('content.authorization', failure);
    const status = code === 'unauthenticated' ? 401 : code === 'forbidden' ? 403 : 503;
    return Response.json(
      {
        authorized: false,
        error:
          status === 503
            ? 'Content authorization is unavailable. Please try again later.'
            : 'Content administrator access is required.',
      },
      { status, headers },
    );
  }
}

// Deny before reading multipart bodies, checking types/sizes or initializing any storage provider.
export function rejectContentUploadRequest(): Response {
  return Response.json(
    { error: 'Content uploads are disabled. Use image URL references.' },
    { status: 403, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } },
  );
}
