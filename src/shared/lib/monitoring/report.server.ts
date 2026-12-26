import 'server-only';
import { defaultStackParser } from '@sentry/browser';
import { createEnvelope, serializeEnvelope } from '@sentry/core';
import { getMonitoringConfig } from '@/shared/config/monitoring';
import { sanitizeMonitoringEvent, type FailureCode } from './privacy';
const lastSent = new Map<FailureCode, number>();
export async function reportServerFailure(
  code: FailureCode,
  error: unknown,
  controlled = false,
): Promise<{ eventId: string; accepted: boolean } | undefined> {
  try {
    const config = getMonitoringConfig();
    if (!config) return undefined;
    const now = Date.now();
    if (!controlled && now - (lastSent.get(code) || 0) < 60000) return undefined;
    lastSent.set(code, now);
    const eventId = crypto.randomUUID().replaceAll('-', '');
    const stack = error instanceof Error ? error.stack : undefined;
    const debugIds =
      (
        globalThis as typeof globalThis & {
          _sentryDebugIds?: Record<string, string>;
        }
      )._sentryDebugIds || {};
    const images = Object.entries(debugIds).flatMap(([trace, debug_id]) => {
      const filename = defaultStackParser(trace).at(-1)?.filename;
      return filename ? [{ type: 'sourcemap' as const, code_file: filename, debug_id }] : [];
    });
    const event = sanitizeMonitoringEvent(
      {
        debug_meta: { images },
        event_id: eventId,
        exception: {
          values: [
            {
              type: 'Error',
              stacktrace: { frames: stack ? defaultStackParser(stack) : [] },
            },
          ],
        },
      },
      config,
      code,
    );
    if (!event) return undefined;
    const dsn = new URL(config.dsn);
    const envelope = serializeEnvelope(
      createEnvelope(
        {
          event_id: eventId,
          dsn: config.dsn,
          sent_at: new Date().toISOString(),
        },
        [[{ type: 'event' }, event]],
      ),
    );
    const response = await fetch(
      `${dsn.origin}/api${dsn.pathname}/envelope/?sentry_key=${dsn.username}&sentry_version=7`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-sentry-envelope' },
        body: envelope as BodyInit,
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(2500),
      },
    );
    return { eventId, accepted: response.ok };
  } catch {
    return undefined;
  }
}
