import type { Instrumentation } from 'next';
import { reportServerFailure } from './shared/lib/monitoring/report.server';
export const onRequestError: Instrumentation.onRequestError = async (error) => {
  await reportServerFailure('app.server-request', error);
};
