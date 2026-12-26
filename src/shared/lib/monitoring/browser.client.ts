'use client';
import { init, captureException, globalHandlersIntegration } from '@sentry/browser';
import { getMonitoringConfig } from '@/shared/config/monitoring';
import { sanitizeMonitoringEvent, type FailureCode } from './privacy';
let initialized = false;
let sent = 0;
let windowStart = Date.now();
export function initializeBrowserMonitoring() {
  if (initialized) return;
  const config = getMonitoringConfig();
  if (!config) return;
  initialized = true;
  init({
    dsn: config.dsn,
    release: config.release,
    environment: config.environment,
    defaultIntegrations: false,
    integrations: [globalHandlersIntegration({ onerror: true, onunhandledrejection: true })],
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
      frameContextLines: 0,
      genAI: { inputs: false, outputs: false },
      graphQL: { document: false, variables: false },
      mcp: { inputs: false, outputs: false },
    },
    beforeSend(event) {
      if (Date.now() - windowStart > 60000) {
        windowStart = Date.now();
        sent = 0;
      }
      if (sent++ >= 10) return null;
      return sanitizeMonitoringEvent(event, config);
    },
  });
}
export function reportClientFailure(code: FailureCode, error: unknown): void {
  try {
    initializeBrowserMonitoring();
    if (initialized) captureException(error, { tags: { operation: code } });
  } catch {
    /* Monitoring must not break the application or log unsanitized errors. */
  }
}
