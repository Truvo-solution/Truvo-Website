import { ZodError } from 'zod';
import { getAvailability } from '@/features/contact/application/getAvailability';
import {
  releaseMeetingSlot,
  reserveMeetingSlot,
  retryBookingNotification,
  submitBooking,
} from '@/features/contact/application/submitBooking';
import { BOOKING_TIME_ZONE } from '@/features/contact/domain/booking';
import { BookingDomainError } from '@/features/contact/domain/BookingGateway';
import { createCalComBookingGateway } from '@/features/contact/infrastructure/calComBookingGateway.server';
import { createEnquiryNotificationGateway } from '@/features/contact/infrastructure/enquiryNotificationGateway.server';

function errorResponse(error: unknown): Response {
  if (error instanceof BookingDomainError) {
    return Response.json(
      { code: error.code, message: error.message },
      { status: error.statusCode },
    );
  }
  if (error instanceof ZodError) {
    return Response.json(
      {
        code: 'VALIDATION_ERROR',
        message: error.issues[0]?.message ?? 'Please check your booking details.',
      },
      { status: 400 },
    );
  }
  return Response.json(
    {
      code: 'UPSTREAM_ERROR',
      message: 'Something went wrong while processing your booking request. Please try again.',
    },
    { status: 500 },
  );
}

export async function handleGetAvailability(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const start = url.searchParams.get('start') ?? '';
    const end = url.searchParams.get('end') ?? '';
    const timeZone = url.searchParams.get('timeZone') ?? BOOKING_TIME_ZONE;

    const result = await getAvailability({ start, end, timeZone }, createCalComBookingGateway());
    return Response.json(result, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleReserveSlot(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as { slotStart?: string; slotDuration?: number };
    const result = await reserveMeetingSlot(
      {
        slotStart: body.slotStart ?? '',
        slotDuration: body.slotDuration,
      },
      createCalComBookingGateway(),
    );
    return Response.json(result, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleReleaseReservation(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const uid = url.searchParams.get('uid') ?? '';
    await releaseMeetingSlot(uid, createCalComBookingGateway());
    return Response.json({ released: true }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleSubmitBooking(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Parameters<typeof submitBooking>[0];
    const result = await submitBooking(
      body,
      createCalComBookingGateway(),
      createEnquiryNotificationGateway(),
    );
    return Response.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleRetryNotification(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Parameters<typeof retryBookingNotification>[0];
    const notification = await retryBookingNotification(body, createEnquiryNotificationGateway());
    return Response.json({ notification }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
