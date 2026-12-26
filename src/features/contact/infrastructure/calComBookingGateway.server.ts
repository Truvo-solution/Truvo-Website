import { getServerBookingEnv, type ServerBookingEnv } from '@/shared/config/serverEnv';
import {
  BOOKING_DURATION_MINUTES,
  BOOKING_PLATFORM,
  BOOKING_TIME_ZONE,
  isGoogleMeetUrl,
  type AvailabilityQuery,
  type AvailabilityResult,
  type AvailableSlot,
  type BookingSubmissionPayload,
  type ConfirmedBooking,
  type HostMeetingProfile,
  type SlotReservationResult,
} from '@/features/contact/domain/booking';
import { BookingDomainError, type BookingGateway } from '@/features/contact/domain/BookingGateway';

const CALCOM_BASE_URL = 'https://api.cal.com/v2';
const CALCOM_SLOTS_VERSION = '2024-09-04';
const CALCOM_BOOKINGS_VERSION = '2024-08-13';
const CALCOM_EVENT_TYPES_VERSION = '2024-06-14';
const CALCOM_TIMEOUT_MS = 15000;

interface CalEventTypeRecord {
  id?: number;
  title?: string;
  slug?: string;
  lengthInMinutes?: number;
  length?: number;
  owner?: { name?: string; username?: string };
  users?: Array<{ name?: string; username?: string }>;
  locations?: Array<{ type?: string; integration?: string }>;
}

function hasGoogleMeetLocation(
  locations?: Array<{ type?: string; integration?: string }>,
): boolean {
  if (!Array.isArray(locations) || locations.length === 0) return false;
  return locations.some((location) => {
    const type = (location.type ?? '').toLowerCase();
    const integration = (location.integration ?? '').toLowerCase();
    return (
      type.includes('google:meet') ||
      type.includes('google-meet') ||
      type.includes('google_meet') ||
      integration.includes('google-meet') ||
      integration.includes('google_meet')
    );
  });
}

function extractMeetingUrl(data: Record<string, unknown>): string | undefined {
  const candidates: Array<unknown> = [data.meetingUrl, data.location];
  if (Array.isArray(data.references)) {
    for (const ref of data.references) {
      if (ref && typeof ref === 'object') {
        const record = ref as Record<string, unknown>;
        candidates.push(record.meetingUrl, record.externalCalendarUrl);
      }
    }
  }
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && isGoogleMeetUrl(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

function formatMeetingLabels(
  startUtc: string,
  timeZone: string,
): { meetingDateLabel: string; meetingTimeLabel: string } {
  const date = new Date(startUtc);
  const meetingDateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone,
  }).format(date);

  const meetingTimeLabel = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone,
  }).format(date);

  return { meetingDateLabel, meetingTimeLabel };
}

function normalizeSlotsPayload(raw: unknown): Record<string, AvailableSlot[]> {
  const slotsByDate: Record<string, AvailableSlot[]> = {};
  if (!raw || typeof raw !== 'object') return slotsByDate;

  const container =
    'data' in raw && raw.data && typeof raw.data === 'object'
      ? (raw.data as Record<string, unknown>)
      : (raw as Record<string, unknown>);

  const source =
    'slots' in container && container.slots && typeof container.slots === 'object'
      ? (container.slots as Record<string, unknown>)
      : container;

  for (const [dateKey, entries] of Object.entries(source)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Array.isArray(entries)) continue;
    const slots: AvailableSlot[] = [];
    for (const entry of entries) {
      if (typeof entry === 'string') {
        slots.push({ date: dateKey, startUtc: entry });
      } else if (entry && typeof entry === 'object') {
        const record = entry as Record<string, unknown>;
        const start =
          typeof record.start === 'string'
            ? record.start
            : typeof record.time === 'string'
              ? record.time
              : undefined;
        if (start) slots.push({ date: dateKey, startUtc: start });
      }
    }
    if (slots.length > 0) {
      slotsByDate[dateKey] = slots;
    }
  }

  return slotsByDate;
}

export function createCalComBookingGateway(
  envOverride?: Partial<ServerBookingEnv>,
): BookingGateway {
  const getConfig = (): ServerBookingEnv => ({
    ...getServerBookingEnv(),
    ...envOverride,
  });

  const requireApiKey = (config: ServerBookingEnv): string => {
    if (!config.CALCOM_API_KEY) {
      throw new BookingDomainError(
        'CALCOM_NOT_CONFIGURED',
        'Live Cal.com booking is not configured yet. Set CALCOM_API_KEY in server environment variables.',
        503,
      );
    }
    return config.CALCOM_API_KEY;
  };

  const calFetch = async (
    path: string,
    version: string,
    apiKey: string,
    init: RequestInit = {},
  ): Promise<Response> => {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${apiKey}`);
    headers.set('cal-api-version', version);
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(`${CALCOM_BASE_URL}${path}`, {
      ...init,
      headers,
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(CALCOM_TIMEOUT_MS),
    });
  };

  const resolveHostProfile = async (
    config: ServerBookingEnv,
    apiKey: string,
  ): Promise<HostMeetingProfile> => {
    let record: CalEventTypeRecord | undefined;

    if (config.CALCOM_EVENT_TYPE_ID) {
      const response = await calFetch(
        `/event-types/${config.CALCOM_EVENT_TYPE_ID}`,
        CALCOM_EVENT_TYPES_VERSION,
        apiKey,
      );
      if (response.ok) {
        const json = (await response.json()) as { data?: CalEventTypeRecord };
        record = json.data;
      }
    }

    if (!record) {
      const params = new URLSearchParams({
        eventSlug: config.CALCOM_EVENT_SLUG,
      });
      if (config.CALCOM_USERNAME) {
        params.set('username', config.CALCOM_USERNAME);
      }
      const response = await calFetch(
        `/event-types?${params.toString()}`,
        CALCOM_EVENT_TYPES_VERSION,
        apiKey,
      );
      if (response.ok) {
        const json = (await response.json()) as {
          data?:
            | CalEventTypeRecord[]
            | { eventTypeGroups?: Array<{ eventTypes?: CalEventTypeRecord[] }> };
        };
        if (Array.isArray(json.data)) {
          record = json.data.find((item) => item.slug === config.CALCOM_EVENT_SLUG) ?? json.data[0];
        } else if (json.data?.eventTypeGroups) {
          const all = json.data.eventTypeGroups.flatMap((group) => group.eventTypes ?? []);
          record = all.find((item) => item.slug === config.CALCOM_EVENT_SLUG) ?? all[0];
        }
      }
    }

    const eventTypeId = record?.id ?? config.CALCOM_EVENT_TYPE_ID;
    const googleMeetConfigured = record ? hasGoogleMeetLocation(record.locations) : false;
    const hostName = record?.owner?.name || record?.users?.[0]?.name || 'TRUVO';
    const eventTitle = record?.title || '15 Min Meeting';
    const durationMinutes = record?.lengthInMinutes || record?.length || BOOKING_DURATION_MINUTES;

    return {
      hostName,
      eventTitle,
      durationMinutes,
      platform: BOOKING_PLATFORM,
      timeZone: config.CALCOM_TIME_ZONE || BOOKING_TIME_ZONE,
      eventTypeId,
      googleMeetConfigured,
      configurationWarning:
        record && !googleMeetConfigured
          ? 'Google Meet is not configured as the meeting location on this Cal.com event type. Connect Google Calendar & Google Meet in Cal.com and set Google Meet as the location for 15 Min Meeting.'
          : undefined,
    };
  };

  return {
    async getAvailability(query: AvailabilityQuery): Promise<AvailabilityResult> {
      const config = getConfig();
      const apiKey = requireApiKey(config);
      const host = await resolveHostProfile(config, apiKey);

      const params = new URLSearchParams({
        start: query.start,
        end: query.end,
        timeZone: query.timeZone || config.CALCOM_TIME_ZONE || BOOKING_TIME_ZONE,
      });

      if (host.eventTypeId) {
        params.set('eventTypeId', String(host.eventTypeId));
      } else {
        if (config.CALCOM_USERNAME) {
          params.set('username', config.CALCOM_USERNAME);
        }
        params.set('eventTypeSlug', config.CALCOM_EVENT_SLUG);
      }

      const response = await calFetch(`/slots?${params.toString()}`, CALCOM_SLOTS_VERSION, apiKey);
      if (!response.ok) {
        throw new BookingDomainError(
          'UPSTREAM_ERROR',
          'Could not load live availability from Cal.com. Please try again.',
          502,
        );
      }

      const json = (await response.json()) as unknown;
      return {
        host,
        slotsByDate: normalizeSlotsPayload(json),
      };
    },

    async reserveSlot(slotStart: string, slotDuration: number): Promise<SlotReservationResult> {
      const config = getConfig();
      const apiKey = requireApiKey(config);
      const host = await resolveHostProfile(config, apiKey);

      if (!host.eventTypeId) {
        return { supported: false, slotStart };
      }

      const response = await calFetch('/slots/reservations', CALCOM_SLOTS_VERSION, apiKey, {
        method: 'POST',
        body: JSON.stringify({
          eventTypeId: host.eventTypeId,
          slotStart,
          slotDuration,
          reservationDuration: 10,
        }),
      });

      if ([404, 405, 501].includes(response.status)) {
        return { supported: false, slotStart };
      }

      if (response.status === 409) {
        throw new BookingDomainError(
          'SLOT_UNAVAILABLE',
          'This time slot was just taken. Please select another available time.',
          409,
        );
      }

      if (!response.ok) {
        return { supported: false, slotStart };
      }

      const json = (await response.json()) as {
        data?: {
          reservationUid?: string;
          uid?: string;
          slotStart?: string;
          slotEnd?: string;
          reservationUntil?: string;
        };
      };

      const uid = json.data?.reservationUid ?? json.data?.uid;
      return {
        supported: Boolean(uid),
        reservationUid: uid,
        slotStart: json.data?.slotStart ?? slotStart,
        slotEnd: json.data?.slotEnd,
        reservationUntil: json.data?.reservationUntil,
      };
    },

    async releaseReservation(reservationUid: string): Promise<void> {
      const config = getConfig();
      if (!config.CALCOM_API_KEY) return;
      try {
        await calFetch(
          `/slots/reservations/${encodeURIComponent(reservationUid)}`,
          CALCOM_SLOTS_VERSION,
          config.CALCOM_API_KEY,
          { method: 'DELETE' },
        );
      } catch {
        // Best-effort cleanup; never block user navigation.
      }
    },

    async createBooking(payload: BookingSubmissionPayload): Promise<ConfirmedBooking> {
      const config = getConfig();
      const apiKey = requireApiKey(config);
      const host = await resolveHostProfile(config, apiKey);

      if (!host.eventTypeId) {
        throw new BookingDomainError(
          'CALCOM_NOT_CONFIGURED',
          'Could not resolve the Cal.com event type ID. Set CALCOM_EVENT_TYPE_ID in server environment variables.',
          503,
        );
      }

      if (host.configurationWarning) {
        throw new BookingDomainError('GOOGLE_MEET_NOT_CONFIGURED', host.configurationWarning, 422);
      }

      const reservationExpired =
        payload.slot.reservationUntil && Date.parse(payload.slot.reservationUntil) <= Date.now();

      if (!payload.slot.reservationUid || reservationExpired) {
        const check = await this.getAvailability({
          start: payload.slot.date,
          end: payload.slot.date,
          timeZone: payload.timeZone,
        });
        const stillOpen = (check.slotsByDate[payload.slot.date] ?? []).some(
          (slot) => Date.parse(slot.startUtc) === Date.parse(payload.slot.startUtc),
        );
        if (!stillOpen) {
          throw new BookingDomainError(
            reservationExpired ? 'RESERVATION_EXPIRED' : 'SLOT_UNAVAILABLE',
            reservationExpired
              ? 'Your temporary slot hold expired and the time is no longer available. Please choose another time.'
              : 'That time slot is no longer available. Please choose another available time.',
            409,
          );
        }
      }

      const notesSummary = [
        `Service: ${payload.enquiry.serviceInterestedIn}`,
        payload.enquiry.companyName ? `Company/Brand: ${payload.enquiry.companyName}` : null,
        payload.enquiry.websiteUrl ? `Website: ${payload.enquiry.websiteUrl}` : null,
        payload.enquiry.estimatedBudget
          ? `Estimated Budget: ${payload.enquiry.estimatedBudget}`
          : null,
        payload.enquiry.contactNumber ? `Contact Number: ${payload.enquiry.contactNumber}` : null,
        '',
        payload.enquiry.projectDetails,
      ]
        .filter((line) => line !== null)
        .join('\n');

      const bookingBody = {
        eventTypeId: host.eventTypeId,
        start: payload.slot.startUtc,
        attendee: {
          name: payload.enquiry.fullName,
          email: payload.enquiry.email,
          timeZone: payload.timeZone || BOOKING_TIME_ZONE,
          language: 'en',
          ...(payload.enquiry.contactNumber ? { phoneNumber: payload.enquiry.contactNumber } : {}),
        },
        bookingFieldsResponses: {
          notes: notesSummary,
        },
        metadata: {
          source: 'TRUVO Website',
          serviceInterestedIn: payload.enquiry.serviceInterestedIn,
          companyName: payload.enquiry.companyName,
          websiteUrl: payload.enquiry.websiteUrl,
          estimatedBudget: payload.enquiry.estimatedBudget,
          contactNumber: payload.enquiry.contactNumber,
        },
      };

      const response = await calFetch('/bookings', CALCOM_BOOKINGS_VERSION, apiKey, {
        method: 'POST',
        body: JSON.stringify(bookingBody),
      });

      if (response.status === 409) {
        throw new BookingDomainError(
          'SLOT_UNAVAILABLE',
          'That time slot was just booked by someone else. Please pick another time.',
          409,
        );
      }

      if (!response.ok) {
        throw new BookingDomainError(
          'UPSTREAM_ERROR',
          'We could not complete your Cal.com booking right now. Please try again.',
          502,
        );
      }

      const json = (await response.json()) as { data?: Record<string, unknown> };
      const data = json.data ?? {};
      const uid = typeof data.uid === 'string' ? data.uid : undefined;
      const startUtc = typeof data.start === 'string' ? data.start : payload.slot.startUtc;
      const endUtc = typeof data.end === 'string' ? data.end : payload.slot.endUtc;
      const meetingUrl = extractMeetingUrl(data);

      if (data.status !== 'accepted') {
        throw new BookingDomainError(
          'UPSTREAM_ERROR',
          'Cal.com has not confirmed this booking. Please check your email or contact the team before trying again.',
          502,
        );
      }

      if (!uid) {
        throw new BookingDomainError(
          'UPSTREAM_ERROR',
          'Cal.com did not return a valid booking confirmation.',
          502,
        );
      }

      if (!meetingUrl) {
        throw new BookingDomainError(
          'GOOGLE_MEET_NOT_CONFIGURED',
          'The Cal.com booking did not generate a Google Meet link. Verify Google Calendar and Google Meet are connected and set as the event location in Cal.com.',
          422,
        );
      }

      const { meetingDateLabel, meetingTimeLabel } = formatMeetingLabels(
        startUtc,
        payload.timeZone || BOOKING_TIME_ZONE,
      );

      return {
        uid,
        status: typeof data.status === 'string' ? data.status : 'accepted',
        startUtc,
        endUtc,
        meetingDateLabel,
        meetingTimeLabel,
        timeZone: payload.timeZone || BOOKING_TIME_ZONE,
        meetingUrl,
        hostName: host.hostName,
        eventTitle: host.eventTitle,
        durationMinutes: host.durationMinutes,
        platform: BOOKING_PLATFORM,
      };
    },
  };
}
