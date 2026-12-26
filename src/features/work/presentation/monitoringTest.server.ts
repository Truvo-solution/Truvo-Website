import 'server-only';
import { createContentAdministratorVerifier } from '../infrastructure/firebaseAuthorization.server';
import { ContentAccessError } from '../domain/contentAccess';
import { getMonitoringConfig } from '@/shared/config/monitoring';
import { reportServerFailure } from '@/shared/lib/monitoring/report.server';
function controlledFailure(): never {
  throw new Error('Controlled monitoring verification');
}
export async function sendControlledMonitoringTest(request: Request): Promise<Response> {
  const headers = { 'Cache-Control': 'private, no-store', Vary: 'Authorization' };
  try {
    await createContentAdministratorVerifier().authorize(request.headers.get('authorization'));
    const config = getMonitoringConfig();
    if (!config) return Response.json({ accepted: false }, { status: 503, headers });
    if (request.headers.get('origin') !== config.siteOrigin)
      return Response.json({ accepted: false }, { status: 403, headers });
    let failure: unknown;
    try {
      controlledFailure();
    } catch (error) {
      failure = error;
    }
    const receipt = await reportServerFailure('monitoring.controlled-test', failure, true);
    return Response.json(
      receipt ? { accepted: receipt.accepted, eventId: receipt.eventId } : { accepted: false },
      { status: receipt?.accepted ? 202 : 503, headers },
    );
  } catch (failure) {
    const code = failure instanceof ContentAccessError ? failure.code : 'unavailable';
    return Response.json(
      { accepted: false },
      { status: code === 'unauthenticated' ? 401 : code === 'forbidden' ? 403 : 503, headers },
    );
  }
}
