import { z, ZodError } from 'zod';
import { reportServerFailure } from '@/shared/lib/monitoring/report.server';
import { getAvailability } from '@/features/contact/application/getAvailability';
import {
  releaseMeetingSlot,
  reserveMeetingSlot,
  retryBookingNotification,
  submitBooking,
} from '@/features/contact/application/submitBooking';
import {
  BOOKING_TIME_ZONE,
  bookingSubmissionSchema,
  retryNotificationSchema,
} from '@/features/contact/domain/booking';
import { BookingDomainError } from '@/features/contact/domain/BookingGateway';
import { createCalComBookingGateway } from '@/features/contact/infrastructure/calComBookingGateway.server';
import { createEnquiryNotificationGateway } from '@/features/contact/infrastructure/enquiryNotificationGateway.server';
import {
  ContactRequestError,
  guardContactRequest,
  issueNotificationReceipt,
  readContactJson,
  verifyContactChallenge,
  verifyNotificationReceipt,
} from '@/features/contact/infrastructure/contactSecurity.server';

const securityFields = z.object({
  challengeToken: z.string().max(2048).default(''),
  website: z.string().max(200).default(''),
});
function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
  });
}
async function errorResponse(error: unknown): Promise<Response> {
  if (
    !(error instanceof ZodError) &&
    !(error instanceof ContactRequestError && error.status < 500) &&
    !(error instanceof BookingDomainError && error.statusCode < 500)
  )
    await reportServerFailure('contact.delivery', error);
  // Never serialize exceptions, provider responses, submitted fields or validation input.
  if (error instanceof ContactRequestError)
    return json(
      { code: 'REQUEST_REJECTED', message: error.message },
      error.status,
      error.retryAfter ? { 'Retry-After': String(error.retryAfter) } : {},
    );
  if (error instanceof BookingDomainError)
    return json({ code: error.code, message: error.message }, error.statusCode);
  if (error instanceof ZodError)
    return json(
      { code: 'VALIDATION_ERROR', message: 'Please check your booking details and field lengths.' },
      400,
    );
  return json(
    {
      code: 'UPSTREAM_ERROR',
      message: 'We could not process your request. Please try again or contact us.',
    },
    503,
  );
}

export async function handleGetAvailability(request: Request): Promise<Response> {
  try {
    await guardContactRequest(request);
    const url = new URL(request.url);
    const start = url.searchParams.get('start') ?? '';
    const end = url.searchParams.get('end') ?? '';
    const span = Date.parse(end) - Date.parse(start);
    if (!Number.isFinite(span) || span < 0 || span > 62 * 86400000)
      throw new ContactRequestError(400, 'Choose a date range of at most 62 days.');
    const result = await getAvailability(
      { start, end, timeZone: url.searchParams.get('timeZone') ?? BOOKING_TIME_ZONE },
      createCalComBookingGateway(),
    );
    return json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
export async function handleReserveSlot(request: Request): Promise<Response> {
  try {
    await guardContactRequest(request);
    const body = z
      .object({ slotStart: z.string(), slotDuration: z.number().optional() })
      .parse(await readContactJson(request));
    return json(await reserveMeetingSlot(body, createCalComBookingGateway()));
  } catch (error) {
    return errorResponse(error);
  }
}
export async function handleReleaseReservation(request: Request): Promise<Response> {
  try {
    await guardContactRequest(request);
    const uid = z
      .string()
      .trim()
      .min(1)
      .max(200)
      .parse(new URL(request.url).searchParams.get('uid'));
    await releaseMeetingSlot(uid, createCalComBookingGateway());
    return json({ released: true });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function handleSubmitBooking(request: Request): Promise<Response> {
  try {
    await guardContactRequest(request, true);
    const body = await readContactJson(request);
    const parsed = bookingSubmissionSchema.parse(body);
    const security = securityFields.parse(body);
    await verifyContactChallenge(security.challengeToken, security.website);
    const result = await submitBooking(
      parsed,
      createCalComBookingGateway(),
      createEnquiryNotificationGateway(),
    );
    const notificationPayload = retryNotificationSchema.parse({
      enquiry: parsed.enquiry,
      booking: result.booking,
    });
    return json(
      { ...result, notificationReceipt: issueNotificationReceipt(notificationPayload) },
      201,
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export async function handleRetryNotification(request: Request): Promise<Response> {
  try {
    await guardContactRequest(request, true);
    const body = await readContactJson(request);
    const payload = retryNotificationSchema.parse(body);
    const { notificationReceipt } = z
      .object({ notificationReceipt: z.string().max(100) })
      .parse(body);
    verifyNotificationReceipt(payload, notificationReceipt);
    const notification = await retryBookingNotification(
      payload,
      createEnquiryNotificationGateway(),
    );
    return json({ notification });
  } catch (error) {
    return errorResponse(error);
  }
}
