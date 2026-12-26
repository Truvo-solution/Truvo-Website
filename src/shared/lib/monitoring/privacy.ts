import type { Event, ErrorEvent, StackFrame } from '@sentry/core';
import type { MonitoringConfig } from '@/shared/config/monitoring';
export const failureCodes = [
  'browser.unhandled',
  'app.render',
  'app.global-render',
  'app.server-request',
  'contact.delivery',
  'content.catalogue',
  'content.authorization',
  'monitoring.controlled-test',
] as const;
export type FailureCode = (typeof failureCodes)[number];
function safeFilename(value: unknown, config: MonitoringConfig): string | undefined {
  if (typeof value !== 'string') return undefined;
  if (/^(?:file:\/\/\/)?worker\.js$/.test(value) || value === 'app:///worker.js')
    return 'app:///worker.js';
  const normalized = value.replaceAll('\\', '/');
  const server = normalized.match(
    /(?:^|\/)\.next\/server\/(chunks\/(?:ssr\/)?[A-Za-z0-9_[\].-]{1,180}\.js)$/,
  );
  if (server) return `app:///.next/server/${server[1]}`;
  try {
    const url = new URL(value);
    if (
      url.origin !== config.siteOrigin ||
      url.username ||
      url.password ||
      !/^\/_next\/static\/chunks\/[A-Za-z0-9_-]{8,80}\.js$/.test(url.pathname)
    )
      return undefined;
    return url.origin + url.pathname;
  } catch {
    return undefined;
  }
}
function safeFrame(frame: StackFrame, config: MonitoringConfig): StackFrame | undefined {
  const filename = safeFilename(frame.filename, config);
  if (!filename) return undefined;
  return {
    filename,
    in_app: true,
    ...(Number.isInteger(frame.lineno) && frame.lineno! > 0 ? { lineno: frame.lineno } : {}),
    ...(Number.isInteger(frame.colno) && frame.colno! >= 0 ? { colno: frame.colno } : {}),
  };
}
/** Rebuild, never redact in place: arbitrary messages, requests, headers, user data and contexts are discarded. */
export function sanitizeMonitoringEvent(
  event: Event,
  config: MonitoringConfig,
  code?: FailureCode,
): ErrorEvent | null {
  if (event.type) return null;
  const operation =
    code ||
    (failureCodes.includes(event.tags?.operation as FailureCode)
      ? (event.tags?.operation as FailureCode)
      : 'browser.unhandled');
  const critical = [
    'app.global-render',
    'app.server-request',
    'contact.delivery',
    'monitoring.controlled-test',
  ].includes(operation);
  const values = (event.exception?.values || []).slice(-1).map((value) => ({
    type: ['Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError'].includes(
      value.type || '',
    )
      ? value.type
      : 'Error',
    value: operation,
    stacktrace: {
      frames: (value.stacktrace?.frames || []).slice(-25).flatMap((frame) => {
        const safe = safeFrame(frame, config);
        return safe ? [safe] : [];
      }),
    },
    mechanism: {
      type: operation === 'browser.unhandled' ? 'onerror' : 'generic',
      handled: operation !== 'browser.unhandled',
    },
  }));
  const images = (event.debug_meta?.images || []).flatMap((entry) => {
    const image = entry as { code_file?: string; debug_id?: string };
    const filename = safeFilename(image.code_file, config);
    return filename && /^[a-f0-9-]{36}$/.test(image.debug_id || '')
      ? [
          {
            type: 'sourcemap' as const,
            code_file: filename,
            debug_id: image.debug_id!,
          },
        ]
      : [];
  });
  return {
    type: undefined,
    ...(event.event_id && /^[a-f0-9]{32}$/.test(event.event_id)
      ? { event_id: event.event_id }
      : {}),
    platform: 'javascript',
    timestamp:
      typeof event.timestamp === 'number' && Number.isFinite(event.timestamp)
        ? event.timestamp
        : Date.now() / 1000,
    release: config.release,
    environment: config.environment,
    level: critical ? 'fatal' : 'error',
    message: operation,
    exception: { values },
    tags: { operation, critical: String(critical) },
    user: { ip_address: '0.0.0.0' },
    ...(images.length ? { debug_meta: { images } } : {}),
  };
}
