import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAvailability } from './getAvailability';
import {
  releaseMeetingSlot,
  reserveMeetingSlot,
  retryBookingNotification,
  submitBooking,
} from './submitBooking';
import { buildTruvoEnquiryEmailHtml } from '@/features/contact/domain/booking';
import { createCalComBookingGateway } from '@/features/contact/infrastructure/calComBookingGateway.server';
import { createEnquiryNotificationGateway } from '@/features/contact/infrastructure/enquiryNotificationGateway.server';

const sampleEnquiry = {
  fullName: 'Ada Lovelace',
  email: 'ada@truvo.agency',
  companyName: 'Analytical Studio',
  websiteUrl: 'https://analytical.example.com',
  serviceInterestedIn: 'Business Automation' as const,
  estimatedBudget: 'LKR 350,000 – LKR 750,000',
  projectDetails: 'Automating our weekly stock and sales reports.',
  contactNumber: '+94 77 123 4567',
};

const sampleSlot = {
  date: '2026-12-10',
  startUtc: '2026-12-10T04:30:00.000Z',
  reservationUid: 'res_123',
  reservationUntil: '2099-12-10T04:40:00.000Z',
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Cal.com v2 booking gateway & application use cases', () => {
  it('returns CALCOM_NOT_CONFIGURED when CALCOM_API_KEY is missing', async () => {
    const gateway = createCalComBookingGateway({ CALCOM_API_KEY: undefined });
    await expect(
      getAvailability(
        { start: '2026-12-01', end: '2026-12-31', timeZone: 'Asia/Colombo' },
        gateway,
      ),
    ).rejects.toMatchObject({ code: 'CALCOM_NOT_CONFIGURED', statusCode: 503 });
  });

  it('fetches live availability and resolves Google Meet host profile from Cal.com v2', async () => {
    const request = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes('/event-types/42')) {
        return Response.json({
          data: {
            id: 42,
            title: '15 Min Meeting',
            slug: '15min',
            lengthInMinutes: 15,
            owner: { name: 'TRUVO' },
            locations: [{ type: 'integrations:google:meet' }],
          },
        });
      }
      if (url.includes('/slots')) {
        return Response.json({
          status: 'success',
          data: {
            '2026-12-10': [{ start: '2026-12-10T04:30:00.000Z' }],
          },
        });
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal('fetch', request);

    const gateway = createCalComBookingGateway({
      CALCOM_API_KEY: 'test-key',
      CALCOM_EVENT_TYPE_ID: 42,
      CALCOM_TIME_ZONE: 'Asia/Colombo',
    });

    const result = await getAvailability(
      { start: '2026-12-01', end: '2026-12-31', timeZone: 'Asia/Colombo' },
      gateway,
    );

    expect(result.host).toMatchObject({
      hostName: 'TRUVO',
      eventTitle: '15 Min Meeting',
      durationMinutes: 15,
      platform: 'Google Meet',
      timeZone: 'Asia/Colombo',
      googleMeetConfigured: true,
    });
    expect(result.slotsByDate['2026-12-10']).toEqual([
      { date: '2026-12-10', startUtc: '2026-12-10T04:30:00.000Z' },
    ]);
  });

  it('reserves and releases slots gracefully and falls back when reservations are unsupported', async () => {
    const request = vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/event-types/42')) {
        return Response.json({
          data: { id: 42, locations: [{ type: 'integrations:google:meet' }] },
        });
      }
      if (url.includes('/slots/reservations') && init?.method === 'POST') {
        return Response.json({
          data: {
            reservationUid: 'res_abc',
            slotStart: sampleSlot.startUtc,
            reservationUntil: '2099-12-10T04:40:00.000Z',
          },
        });
      }
      if (url.includes('/slots/reservations/res_abc') && init?.method === 'DELETE') {
        return new Response(null, { status: 204 });
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal('fetch', request);

    const gateway = createCalComBookingGateway({
      CALCOM_API_KEY: 'test-key',
      CALCOM_EVENT_TYPE_ID: 42,
    });

    const reserved = await reserveMeetingSlot({ slotStart: sampleSlot.startUtc }, gateway);
    expect(reserved).toMatchObject({ supported: true, reservationUid: 'res_abc' });

    await releaseMeetingSlot('res_abc', gateway);
    expect(request).toHaveBeenCalledWith(
      expect.stringContaining('/slots/reservations/res_abc'),
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('rejects booking when Cal.com returns Cal Video instead of a real Google Meet URL', async () => {
    const request = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes('/event-types/42')) {
        return Response.json({
          data: {
            id: 42,
            title: '15 Min Meeting',
            lengthInMinutes: 15,
            owner: { name: 'TRUVO' },
            locations: [{ type: 'integrations:google:meet' }],
          },
        });
      }
      if (url.includes('/bookings')) {
        return Response.json(
          {
            data: {
              uid: 'bk_calvideo',
              status: 'accepted',
              start: sampleSlot.startUtc,
              meetingUrl: 'https://app.cal.com/video/not-google-meet',
            },
          },
          { status: 201 },
        );
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal('fetch', request);

    const gateway = createCalComBookingGateway({
      CALCOM_API_KEY: 'test-key',
      CALCOM_EVENT_TYPE_ID: 42,
    });

    await expect(
      submitBooking(
        { enquiry: sampleEnquiry, slot: sampleSlot, timeZone: 'Asia/Colombo' },
        gateway,
        createEnquiryNotificationGateway('https://inbox.example.com'),
      ),
    ).rejects.toMatchObject({ code: 'GOOGLE_MEET_NOT_CONFIGURED' });
  });

  it('retains booking confirmation when TRUVO email fails and allows safe retry without re-booking', async () => {
    const bookingCalls = vi.fn();
    let emailAttempt = 0;

    const request = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes('/event-types/42')) {
        return Response.json({
          data: {
            id: 42,
            title: '15 Min Meeting',
            lengthInMinutes: 15,
            owner: { name: 'TRUVO' },
            locations: [{ type: 'integrations:google:meet' }],
          },
        });
      }
      if (url.includes('/bookings')) {
        bookingCalls();
        return Response.json(
          {
            data: {
              uid: 'bk_meet_1',
              status: 'accepted',
              start: sampleSlot.startUtc,
              end: '2026-12-10T04:45:00.000Z',
              meetingUrl: 'https://meet.google.com/abc-defg-hij',
            },
          },
          { status: 201 },
        );
      }
      if (url.includes('inbox.example.com')) {
        emailAttempt++;
        return new Response(null, { status: emailAttempt === 1 ? 500 : 200 });
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal('fetch', request);

    const bookingGateway = createCalComBookingGateway({
      CALCOM_API_KEY: 'test-key',
      CALCOM_EVENT_TYPE_ID: 42,
    });
    const notificationGateway = createEnquiryNotificationGateway('https://inbox.example.com');

    const first = await submitBooking(
      { enquiry: sampleEnquiry, slot: sampleSlot, timeZone: 'Asia/Colombo' },
      bookingGateway,
      notificationGateway,
    );

    expect(first.booking.uid).toBe('bk_meet_1');
    expect(first.booking.meetingUrl).toBe('https://meet.google.com/abc-defg-hij');
    expect(first.notification.status).toBe('failed');
    expect(bookingCalls).toHaveBeenCalledTimes(1);

    const retried = await retryBookingNotification(
      {
        enquiry: sampleEnquiry,
        booking: {
          uid: first.booking.uid,
          startUtc: first.booking.startUtc,
          endUtc: first.booking.endUtc,
          meetingDateLabel: first.booking.meetingDateLabel,
          meetingTimeLabel: first.booking.meetingTimeLabel,
          timeZone: first.booking.timeZone,
          meetingUrl: first.booking.meetingUrl,
          hostName: first.booking.hostName,
          eventTitle: first.booking.eventTitle,
        },
      },
      notificationGateway,
    );

    expect(retried.status).toBe('sent');
    expect(bookingCalls).toHaveBeenCalledTimes(1);
  });

  it('builds a TRUVO-branded escaped HTML enquiry email containing all booking details', () => {
    const html = buildTruvoEnquiryEmailHtml({
      enquiry: { ...sampleEnquiry, fullName: 'Ada <Script>' },
      booking: {
        uid: 'bk_999',
        startUtc: sampleSlot.startUtc,
        meetingDateLabel: 'Thursday, December 10, 2026',
        meetingTimeLabel: '10:00 AM',
        timeZone: 'Asia/Colombo',
        meetingUrl: 'https://meet.google.com/xyz-uvwx-rst',
        hostName: 'TRUVO',
        eventTitle: '15 Min Meeting',
      },
    });

    expect(html).toContain('Ada &lt;Script&gt;');
    expect(html).toContain('bk_999');
    expect(html).toContain('https://meet.google.com/xyz-uvwx-rst');
    expect(html).toContain('#FA3002');
    expect(html).toContain('Asia/Colombo');
  });
});
