import {
  bookingSubmissionSchema,
  retryNotificationSchema,
  slotReservationRequestSchema,
  type BookingSubmissionPayload,
  type BookingSubmitResponse,
  type RetryNotificationPayload,
  type SlotReservationResult,
} from '@/features/contact/domain/booking';
import type {
  BookingGateway,
  EnquiryNotificationGateway,
} from '@/features/contact/domain/BookingGateway';

export async function reserveMeetingSlot(
  input: { slotStart: string; slotDuration?: number },
  gateway: BookingGateway,
): Promise<SlotReservationResult> {
  const parsed = slotReservationRequestSchema.parse(input);
  return gateway.reserveSlot(parsed.slotStart, parsed.slotDuration);
}

export async function releaseMeetingSlot(
  reservationUid: string,
  gateway: BookingGateway,
): Promise<void> {
  if (!reservationUid.trim()) return;
  await gateway.releaseReservation(reservationUid.trim());
}

export async function submitBooking(
  payload: BookingSubmissionPayload,
  bookingGateway: BookingGateway,
  notificationGateway: EnquiryNotificationGateway,
): Promise<BookingSubmitResponse> {
  const parsed = bookingSubmissionSchema.parse(payload);
  const booking = await bookingGateway.createBooking(parsed);

  const notification = await notificationGateway.sendProjectEnquiryEmail({
    enquiry: parsed.enquiry,
    booking: {
      uid: booking.uid,
      startUtc: booking.startUtc,
      endUtc: booking.endUtc,
      meetingDateLabel: booking.meetingDateLabel,
      meetingTimeLabel: booking.meetingTimeLabel,
      timeZone: booking.timeZone,
      meetingUrl: booking.meetingUrl,
      hostName: booking.hostName,
      eventTitle: booking.eventTitle,
    },
  });

  return { booking, notification };
}

export async function retryBookingNotification(
  payload: RetryNotificationPayload,
  notificationGateway: EnquiryNotificationGateway,
) {
  const parsed = retryNotificationSchema.parse(payload);
  return notificationGateway.sendProjectEnquiryEmail(parsed);
}
