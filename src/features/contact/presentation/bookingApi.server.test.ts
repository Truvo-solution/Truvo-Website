import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleSubmitBooking, handleRetryNotification } from './bookingApi.server';
vi.mock('@/shared/lib/monitoring/report.server', () => ({
  reportServerFailure: vi.fn(),
}));

const mocks = vi.hoisted(() => ({ createBooking: vi.fn(), send: vi.fn() }));
vi.mock('@/features/contact/infrastructure/calComBookingGateway.server', () => ({
  createCalComBookingGateway: () => ({ createBooking: mocks.createBooking }),
}));
vi.mock('@/features/contact/infrastructure/enquiryNotificationGateway.server', () => ({
  createEnquiryNotificationGateway: () => ({
    sendProjectEnquiryEmail: mocks.send,
  }),
}));
const payload = {
  enquiry: {
    fullName: 'Ada',
    email: 'ada@example.com',
    companyName: '',
    websiteUrl: '',
    serviceInterestedIn: 'Digital Marketing',
    estimatedBudget: '',
    projectDetails: 'A project brief',
    contactNumber: '',
  },
  slot: { date: '2026-12-10', startUtc: '2026-12-10T04:30:00.000Z' },
  timeZone: 'Asia/Colombo',
};
const booking = {
  uid: 'bk_1',
  status: 'accepted',
  startUtc: payload.slot.startUtc,
  meetingDateLabel: 'December 10',
  meetingTimeLabel: '10:00 AM',
  timeZone: 'Asia/Colombo',
  meetingUrl: 'https://meet.google.com/abc-defg-hij',
  hostName: 'TRUVO',
  eventTitle: 'Intro',
  durationMinutes: 15,
  platform: 'Google Meet',
};
function request(body: unknown) {
  return new Request('https://example.com/api/booking/submit', {
    method: 'POST',
    headers: {
      origin: 'https://example.com',
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}
beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com');
  vi.stubEnv('CONTACT_REDIS_REST_URL', 'https://redis.example.com');
  vi.stubEnv('CONTACT_REDIS_REST_TOKEN', 'test-token');
  vi.stubEnv('CONTACT_SECURITY_SECRET', 'a'.repeat(32));
  vi.stubEnv('TURNSTILE_SECRET_KEY', '');
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async () => Response.json({ result: [1, 600] })),
  );
  mocks.createBooking.mockReset().mockResolvedValue(booking);
  mocks.send.mockReset().mockResolvedValue({ status: 'recorded' });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('booking enquiry API', () => {
  it('validates on the server before calling Cal.com and never echoes or logs personal input', async () => {
    const logs = [vi.spyOn(console, 'log'), vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')];
    const response = await handleSubmitBooking(
      request({
        ...payload,
        enquiry: { ...payload.enquiry, email: 'private-invalid-value' },
      }),
    );
    expect(response.status).toBe(400);
    expect(await response.text()).not.toContain('private-invalid-value');
    expect(mocks.createBooking).not.toHaveBeenCalled();
    logs.forEach((log) => expect(log).not.toHaveBeenCalled());
  });
  it('rejects oversized fields and honeypots without booking', async () => {
    expect(
      (
        await handleSubmitBooking(
          request({
            ...payload,
            enquiry: { ...payload.enquiry, projectDetails: 'x'.repeat(5001) },
          }),
        )
      ).status,
    ).toBe(400);
    expect((await handleSubmitBooking(request({ ...payload, website: 'spam' }))).status).toBe(400);
    expect(mocks.createBooking).not.toHaveBeenCalled();
  });
  it('waits for Cal.com acceptance before returning success, and issues a payload-bound retry receipt', async () => {
    let accept!: (value: unknown) => void;
    mocks.createBooking.mockReturnValue(
      new Promise((resolve) => {
        accept = resolve;
      }),
    );
    let settled = false;
    const pending = handleSubmitBooking(request(payload)).then((value) => {
      settled = true;
      return value;
    });
    await vi.waitFor(() => expect(mocks.createBooking).toHaveBeenCalledTimes(1));
    expect(settled).toBe(false);
    expect(mocks.send).not.toHaveBeenCalled();
    accept(booking);
    const response = await pending;
    expect(response.status).toBe(201);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const result = await response.json();
    expect(result.notification.status).toBe('recorded');
    expect(result.notificationReceipt).toBeTypeOf('string');
    const retry = await handleRetryNotification(
      request({
        enquiry: payload.enquiry,
        booking,
        notificationReceipt: result.notificationReceipt,
      }),
    );
    expect(retry.status).toBe(200);
    const forged = await handleRetryNotification(
      request({
        enquiry: { ...payload.enquiry, projectDetails: 'spam' },
        booking,
        notificationReceipt: result.notificationReceipt,
      }),
    );
    expect(forged.status).toBe(403);
    expect(mocks.send).toHaveBeenCalledTimes(2);
    expect(mocks.createBooking).toHaveBeenCalledTimes(1);
  });
  it('returns a safe error rather than success when Cal.com fails', async () => {
    mocks.createBooking.mockRejectedValue(new Error('ada@example.com provider-private-detail'));
    const error = vi.spyOn(console, 'error');
    const response = await handleSubmitBooking(request(payload));
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain('ada@example.com');
    expect(mocks.send).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
  it('does not allow an unauthorised notification retry', async () => {
    const response = await handleRetryNotification(request({ enquiry: payload.enquiry, booking }));
    expect(response.status).toBe(400);
    expect(mocks.send).not.toHaveBeenCalled();
  });
});
