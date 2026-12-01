import { AppConfig } from '@/shared/config/AppConfig';
import { getServerBookingEnv } from '@/shared/config/serverEnv';
import {
  buildTruvoEnquiryEmailHtml,
  type RetryNotificationPayload,
} from '@/features/contact/domain/booking';
import type { EnquiryNotificationGateway } from '@/features/contact/domain/BookingGateway';
import { CONTACT_TIMEOUT_MS } from './httpContactGateway';

export function createEnquiryNotificationGateway(
  endpointOverride?: string,
): EnquiryNotificationGateway {
  return {
    async sendProjectEnquiryEmail(payload: RetryNotificationPayload) {
      const endpoint = endpointOverride ?? getServerBookingEnv().NEXT_PUBLIC_CONTACT_ENDPOINT;
      if (!endpoint) {
        return {
          status: 'preview',
        };
      }

      const html = buildTruvoEnquiryEmailHtml(payload);
      const { enquiry, booking } = payload;

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipient: AppConfig.email,
            subject: `TRUVO Project Enquiry & Booking — ${enquiry.fullName} (${booking.meetingDateLabel})`,
            source: 'TRUVO Integrated Booking Flow',
            name: enquiry.fullName,
            email: enquiry.email,
            contactNumber: enquiry.contactNumber,
            company: enquiry.companyName,
            websiteUrl: enquiry.websiteUrl,
            service: enquiry.serviceInterestedIn,
            estimatedBudget: enquiry.estimatedBudget,
            message: enquiry.projectDetails,
            meetingDate: booking.meetingDateLabel,
            meetingTime: booking.meetingTimeLabel,
            timeZone: booking.timeZone,
            bookingUid: booking.uid,
            googleMeetUrl: booking.meetingUrl,
            html,
          }),
          signal: AbortSignal.timeout(CONTACT_TIMEOUT_MS),
        });

        if (!response.ok) {
          return {
            status: 'failed',
            message:
              'Your meeting is booked, but we could not notify the TRUVO inbox automatically. You can retry the notification safely without creating another booking.',
          };
        }

        return { status: 'sent' };
      } catch {
        return {
          status: 'failed',
          message:
            'Your meeting is booked, but the TRUVO inbox notification timed out. You can retry safely without creating a duplicate booking.',
        };
      }
    },
  };
}
