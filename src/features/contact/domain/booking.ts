import { z } from 'zod';

export const BOOKING_TIME_ZONE = 'Asia/Colombo';
export const BOOKING_DURATION_MINUTES = 15;
export const BOOKING_PLATFORM = 'Google Meet';

export const bookingServices = [
  'Digital Marketing',
  'Social Media Management',
  'Branding & Creative',
  'SEO',
  'Website Development',
  'Paid Advertising',
  'Content Production',
  'Marketing Strategy',
  'Other',
] as const;

export const lkrBudgetPresets = [
  'Under LKR 150,000',
  'LKR 150,000 – LKR 350,000',
  'LKR 350,000 – LKR 750,000',
  'LKR 750,000 – LKR 1,500,000',
  'LKR 1,500,000+',
  'Custom',
] as const;

export const emailStepSchema = z.object({
  email: z.email('Please enter a valid email address.').max(254),
});

const optionalWebsiteUrl = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? '' : value),
  z
    .string()
    .trim()
    .max(300)
    .refine(
      (value) => {
        if (!value) return true;
        try {
          const normalized = /^https?:\/\//i.test(value) ? value : `https://${value}`;
          const parsed = new URL(normalized);
          return parsed.protocol === 'http:' || parsed.protocol === 'https:';
        } catch {
          return false;
        }
      },
      { message: 'Please enter a valid website URL.' },
    ),
);

const timeZoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .refine((value) => {
    try {
      new Intl.DateTimeFormat('en', { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }, 'Invalid time zone.');
export const projectEnquirySchema = z.object({
  fullName: z.string().trim().min(1, 'Please enter your full name.').max(120),
  email: z.email('Please enter a valid email address.').max(254),
  companyName: z.string().trim().max(160).default(''),
  websiteUrl: optionalWebsiteUrl.default(''),
  serviceInterestedIn: z.enum(bookingServices, {
    error: 'Please select a service.',
  }),
  estimatedBudget: z.string().trim().max(120).default(''),
  projectDetails: z.string().trim().min(1, 'Please tell us about your project.').max(5000),
  contactNumber: z.string().trim().max(40).default(''),
});

export const selectedSlotSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid meeting date.'),
  startUtc: z.string().datetime({ offset: true, message: 'Invalid slot start timestamp.' }),
  endUtc: z.string().datetime({ offset: true }).optional(),
  reservationUid: z.string().trim().min(1).max(200).optional(),
  reservationUntil: z.string().datetime({ offset: true }).optional(),
});

export const bookingSubmissionSchema = z.object({
  enquiry: projectEnquirySchema,
  slot: selectedSlotSchema,
  timeZone: timeZoneSchema.default(BOOKING_TIME_ZONE),
});

export const availabilityQuerySchema = z.object({
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid start date.'),
  end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid end date.'),
  timeZone: timeZoneSchema.default(BOOKING_TIME_ZONE),
});

export const slotReservationRequestSchema = z.object({
  slotStart: z.string().datetime({ offset: true, message: 'Invalid slot start timestamp.' }),
  slotDuration: z.number().int().positive().max(240).default(BOOKING_DURATION_MINUTES),
});

export const retryNotificationSchema = z.object({
  enquiry: projectEnquirySchema,
  booking: z.object({
    uid: z.string().trim().min(1).max(200),
    startUtc: z.string().datetime({ offset: true }),
    endUtc: z.string().datetime({ offset: true }).optional(),
    meetingDateLabel: z.string().trim().min(1).max(200),
    meetingTimeLabel: z.string().trim().min(1).max(200),
    timeZone: timeZoneSchema,
    meetingUrl: z
      .string()
      .max(300)
      .refine((value) => isGoogleMeetUrl(value), 'Invalid meeting URL.'),
    hostName: z.string().trim().min(1).max(200),
    eventTitle: z.string().trim().min(1).max(200),
  }),
});

export type BookingService = (typeof bookingServices)[number];
export type ProjectEnquiryFields = z.infer<typeof projectEnquirySchema>;
export type SelectedMeetingSlot = z.infer<typeof selectedSlotSchema>;
export type BookingSubmissionPayload = z.infer<typeof bookingSubmissionSchema>;
export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;
export type RetryNotificationPayload = z.infer<typeof retryNotificationSchema>;

export interface HostMeetingProfile {
  hostName: string;
  eventTitle: string;
  durationMinutes: number;
  platform: string;
  timeZone: string;
  eventTypeId?: number;
  googleMeetConfigured: boolean;
  configurationWarning?: string;
}

export interface AvailableSlot {
  startUtc: string;
  date: string;
}

export interface AvailabilityResult {
  host: HostMeetingProfile;
  slotsByDate: Record<string, AvailableSlot[]>;
}

export interface SlotReservationResult {
  supported: boolean;
  reservationUid?: string;
  slotStart: string;
  slotEnd?: string;
  reservationUntil?: string;
}

export interface ConfirmedBooking {
  uid: string;
  status: string;
  startUtc: string;
  endUtc?: string;
  meetingDateLabel: string;
  meetingTimeLabel: string;
  timeZone: string;
  meetingUrl: string;
  hostName: string;
  eventTitle: string;
  durationMinutes: number;
  platform: string;
}

export type NotificationStatus = 'sent' | 'preview' | 'failed' | 'recorded';

export interface BookingSubmitResponse {
  booking: ConfirmedBooking;
  notificationReceipt?: string;
  notification: {
    status: NotificationStatus;
    message?: string;
  };
}

export type BookingFlowStep = 'intro' | 'talk' | 'email' | 'calendar' | 'enquiry' | 'success';
export type CalendarViewMode = 'month' | 'week' | 'column';
export type TimeFormatMode = '12h' | '24h';

export function isGoogleMeetUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'meet.google.com';
  } catch {
    return false;
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildTruvoEnquiryEmailHtml(payload: RetryNotificationPayload): string {
  const { enquiry, booking } = payload;
  const rows: Array<[string, string]> = [
    ['Client Name', enquiry.fullName],
    ['Client Email', enquiry.email],
    ['Contact Number', enquiry.contactNumber || 'Not provided'],
    ['Company / Brand', enquiry.companyName || 'Not provided'],
    ['Website URL', enquiry.websiteUrl || 'Not provided'],
    ['Service Interested In', enquiry.serviceInterestedIn],
    ['Estimated Budget (LKR)', enquiry.estimatedBudget || 'Not specified'],
    ['Meeting Date', booking.meetingDateLabel],
    ['Meeting Time', booking.meetingTimeLabel],
    ['Timezone', booking.timeZone],
    ['Booking UID', booking.uid],
  ];

  const rowsHtml = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #222222;color:#6B6B6B;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;width:38%;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #222222;color:#F4F4F2;font-size:14px;vertical-align:top;">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background:#080808;color:#F4F4F2;font-family:'DM Sans',Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#111111;border:1px solid #242424;">
    <tr>
      <td style="padding:24px 28px;border-bottom:2px solid #FA3002;">
        <div style="color:#FA3002;font-size:11px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;">TRUVO · NEW PROJECT ENQUIRY &amp; BOOKING</div>
        <h1 style="margin:10px 0 0;color:#F4F4F2;font-size:24px;line-height:1.2;">${escapeHtml(enquiry.fullName)} booked ${escapeHtml(booking.eventTitle)}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 28px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
          ${rowsHtml}
        </table>
        <div style="margin-top:22px;padding:16px;background:#080808;border:1px solid #242424;">
          <div style="color:#FA3002;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;margin-bottom:8px;">PROJECT DESCRIPTION</div>
          <p style="margin:0;color:#F4F4F2;font-size:14px;line-height:1.65;white-space:pre-wrap;">${escapeHtml(enquiry.projectDetails)}</p>
        </div>
        <div style="margin-top:22px;">
          <a href="${escapeHtml(booking.meetingUrl)}" style="display:inline-block;padding:12px 22px;background:#FA3002;color:#080808;text-decoration:none;font-size:12px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;">JOIN GOOGLE MEET</a>
          <p style="margin:10px 0 0;color:#6B6B6B;font-size:12px;word-break:break-all;">${escapeHtml(booking.meetingUrl)}</p>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
