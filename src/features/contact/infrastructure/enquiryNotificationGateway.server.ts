import { getContactSecurityEnv } from '@/shared/config/contactSecurityEnv';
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
      const config = getContactSecurityEnv();
      const endpoint = endpointOverride ?? config.CONTACT_DELIVERY_URL;
      if (!endpoint) {
        return {
          status: 'recorded',
        };
      }

      if (
        process.env.NODE_ENV === 'production' &&
        (!config.CONTACT_DELIVERY_TOKEN ||
          !config.CONTACT_RECIPIENT ||
          !endpoint.startsWith('https://'))
      ) {
        return {
          status: 'failed',
          message:
            'Your enquiry is saved in Cal.com, but the optional inbox notification is unavailable.',
        };
      }
      const html = buildTruvoEnquiryEmailHtml(payload);
      const { enquiry, booking } = payload;

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(config.CONTACT_DELIVERY_TOKEN
              ? { Authorization: 'Bearer ' + config.CONTACT_DELIVERY_TOKEN }
              : {}),
          },
          body: JSON.stringify({
            recipient: config.CONTACT_RECIPIENT,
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
          redirect: 'error',
          cache: 'no-store',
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
