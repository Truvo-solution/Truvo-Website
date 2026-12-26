import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCalComBookingGateway } from './calComBookingGateway.server';
import { createEnquiryNotificationGateway } from './enquiryNotificationGateway.server';
const enquiry = {
  fullName: 'Ada',
  email: 'ada@example.com',
  companyName: 'Studio',
  websiteUrl: '',
  serviceInterestedIn: 'Digital Marketing' as const,
  estimatedBudget: '',
  projectDetails: 'A private project brief',
  contactNumber: '',
};
const slot = {
  date: '2026-12-10',
  startUtc: '2026-12-10T04:30:00.000Z',
  reservationUid: 'res1',
  reservationUntil: '2099-12-10T04:40:00.000Z',
};
const booking = {
  uid: 'bk1',
  startUtc: slot.startUtc,
  meetingDateLabel: 'December 10',
  meetingTimeLabel: '10 AM',
  timeZone: 'Asia/Colombo',
  meetingUrl: 'https://meet.google.com/abc-defg-hij',
  hostName: 'Team',
  eventTitle: 'Intro',
};
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
describe('production contact provider contracts', () => {
  it('stores the validated project brief with the Cal.com booking and uses server credentials', async () => {
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/event-types/42'))
        return Response.json({
          data: { id: 42, locations: [{ type: 'integrations:google:meet' }] },
        });
      const body = JSON.parse(String(init?.body));
      expect(body.bookingFieldsResponses.notes).toContain(enquiry.projectDetails);
      expect(body.attendee.email).toBe(enquiry.email);
      expect(body.metadata.serviceInterestedIn).toBe(enquiry.serviceInterestedIn);
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer test-key');
      return Response.json(
        {
          data: {
            uid: 'bk1',
            status: 'accepted',
            start: slot.startUtc,
            meetingUrl: booking.meetingUrl,
          },
        },
        { status: 201 },
      );
    });
    vi.stubGlobal('fetch', fetch);
    const result = await createCalComBookingGateway({
      CALCOM_API_KEY: 'test-key',
      CALCOM_EVENT_TYPE_ID: 42,
    }).createBooking({ enquiry, slot, timeZone: 'Asia/Colombo' });
    expect(result.status).toBe('accepted');
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it.each(['pending', 'cancelled', undefined])(
    'does not claim confirmation for Cal.com status %s',
    async (status) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string) =>
          url.includes('/event-types/')
            ? Response.json({ data: { id: 42, locations: [{ type: 'integrations:google:meet' }] } })
            : Response.json({
                data: { uid: 'bk1', status, start: slot.startUtc, meetingUrl: booking.meetingUrl },
              }),
        ),
      );
      await expect(
        createCalComBookingGateway({
          CALCOM_API_KEY: 'test-key',
          CALCOM_EVENT_TYPE_ID: 42,
        }).createBooking({ enquiry, slot, timeZone: 'Asia/Colombo' }),
      ).rejects.toMatchObject({ code: 'UPSTREAM_ERROR' });
    },
  );
  it('does not claim inbox delivery or call a public endpoint when Cal.com is the only backend', async () => {
    vi.stubEnv('CONTACT_DELIVERY_URL', '');
    vi.stubEnv('NEXT_PUBLIC_CONTACT_ENDPOINT', 'https://public.example.com');
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    expect(
      await createEnquiryNotificationGateway().sendProjectEnquiryEmail({ enquiry, booking }),
    ).toEqual({ status: 'recorded' });
    expect(fetch).not.toHaveBeenCalled();
  });
  it('authenticates optional webhook delivery and reports success only after HTTP acceptance', async () => {
    vi.stubEnv('CONTACT_DELIVERY_URL', 'https://inbox.example.com');
    vi.stubEnv('CONTACT_DELIVERY_TOKEN', 'server-token');
    vi.stubEnv('CONTACT_RECIPIENT', 'team@example.com');
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
    vi.stubGlobal('fetch', fetch);
    expect(
      (await createEnquiryNotificationGateway().sendProjectEnquiryEmail({ enquiry, booking }))
        .status,
    ).toBe('sent');
    expect(fetch.mock.calls[0][1]).toMatchObject({
      redirect: 'error',
      headers: { Authorization: 'Bearer server-token' },
    });
    expect(JSON.parse(fetch.mock.calls[0][1].body).recipient).toBe('team@example.com');
  });
});
