import type {
  AvailabilityQuery,
  AvailabilityResult,
  BookingSubmissionPayload,
  ConfirmedBooking,
  NotificationStatus,
  RetryNotificationPayload,
  SlotReservationResult,
} from './booking';

export class BookingDomainError extends Error {
  readonly code:
    | 'CALCOM_NOT_CONFIGURED'
    | 'GOOGLE_MEET_NOT_CONFIGURED'
    | 'SLOT_UNAVAILABLE'
    | 'RESERVATION_EXPIRED'
    | 'UPSTREAM_ERROR'
    | 'VALIDATION_ERROR';
  readonly statusCode: number;

  constructor(code: BookingDomainError['code'], message: string, statusCode = 400) {
    super(message);
    this.name = 'BookingDomainError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface BookingGateway {
  getAvailability(query: AvailabilityQuery): Promise<AvailabilityResult>;
  reserveSlot(slotStart: string, slotDuration: number): Promise<SlotReservationResult>;
  releaseReservation(reservationUid: string): Promise<void>;
  createBooking(payload: BookingSubmissionPayload): Promise<ConfirmedBooking>;
}

export interface EnquiryNotificationGateway {
  sendProjectEnquiryEmail(payload: RetryNotificationPayload): Promise<{
    status: NotificationStatus;
    message?: string;
  }>;
}
