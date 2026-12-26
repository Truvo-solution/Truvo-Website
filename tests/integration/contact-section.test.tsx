import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ContactSection } from '@/features/contact';

function mockReducedMotion() {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (media: string) =>
      ({
        media,
        matches: media === '(prefers-reduced-motion: reduce)',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as MediaQueryList,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ContactSection integrated booking & project enquiry flow', () => {
  it('renders only the LET’S WORK TOGETHER stage initially without a separate PROJECT ENQUIRY section', () => {
    render(<ContactSection />);

    expect(screen.queryByText(/LET'S CONNECT/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/PROJECT ENQUIRY/i)).not.toBeInTheDocument();
    expect(screen.getByText('AVAILABLE FOR PROJECTS')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /LET'S WORK\s*TOGETHER/i })).toBeVisible();
  });

  it('completes LET’S TALK → Email → Calendar → Project Enquiry → Booking Success inside #contact', async () => {
    mockReducedMotion();

    const submitMock = vi.fn();
    const retryMock = vi.fn();
    let submitCount = 0;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('/api/booking/availability')) {
          return Response.json({
            host: {
              hostName: 'TRUVO',
              eventTitle: '15 Min Meeting',
              durationMinutes: 15,
              platform: 'Google Meet',
              timeZone: 'Asia/Colombo',
              googleMeetConfigured: true,
            },
            slotsByDate: {
              '2026-12-10': [
                { date: '2026-12-10', startUtc: '2026-12-10T04:30:00.000Z' },
                { date: '2026-12-10', startUtc: '2026-12-10T05:00:00.000Z' },
              ],
            },
          });
        }
        if (url.startsWith('/api/booking/reservations') && init?.method === 'POST') {
          return Response.json({
            supported: true,
            reservationUid: 'res_slot_1',
            slotStart: '2026-12-10T04:30:00.000Z',
            reservationUntil: '2099-12-10T04:40:00.000Z',
          });
        }
        if (url.startsWith('/api/booking/reservations') && init?.method === 'DELETE') {
          return Response.json({ released: true });
        }
        if (url === '/api/booking/submit') {
          submitCount++;
          if (submitCount === 1)
            return Response.json(
              {
                message: 'The service is temporarily unavailable. Please try again.',
              },
              { status: 503 },
            );
          submitMock(JSON.parse(String(init?.body ?? '{}')));
          return Response.json(
            {
              booking: {
                uid: 'bk_truvo_01',
                status: 'accepted',
                startUtc: '2026-12-10T04:30:00.000Z',
                meetingDateLabel: 'Thursday, December 10, 2026',
                meetingTimeLabel: '10:00 AM',
                timeZone: 'Asia/Colombo',
                meetingUrl: 'https://meet.google.com/trv-meet-001',
                hostName: 'TRUVO',
                eventTitle: '15 Min Meeting',
                durationMinutes: 15,
                platform: 'Google Meet',
              },
              notification: {
                status: 'failed',
                message: 'Inbox notification failed; retry safely.',
              },
            },
            { status: 201 },
          );
        }
        if (url === '/api/booking/retry-notification') {
          retryMock();
          return Response.json({ notification: { status: 'sent' } });
        }
        return new Response(null, { status: 404 });
      }),
    );

    render(<ContactSection />);

    // Step 0: LET'S WORK TOGETHER → LET'S TALK → BOOK A CALL
    fireEvent.click(screen.getByRole('button', { name: /Let's work together/i }));
    fireEvent.click(screen.getByRole('button', { name: /BOOK A CALL/i }));

    // Step 1: Email Entry + invalid email check
    expect(await screen.findByText("Let's start with your email.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'invalid' },
    });
    fireEvent.click(screen.getByRole('button', { name: /CONTINUE/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'client@brand.lk' },
    });
    fireEvent.click(screen.getByRole('button', { name: /CONTINUE/i }));

    // Step 2: Calendar + views + 12h/24h toggle + slot selection (displays user's real email, not example name)
    expect(await screen.findByText('client@brand.lk')).toBeInTheDocument();
    expect(screen.queryByText(/Jatin Yadav/i)).not.toBeInTheDocument();
    expect(screen.getByText('15 Min Meeting')).toBeInTheDocument();
    expect(screen.getByText('Google Meet')).toBeInTheDocument();
    expect(screen.getByText('Asia/Colombo')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Weekly' }));
    fireEvent.click(screen.getByRole('button', { name: 'Column' }));
    fireEvent.click(screen.getByRole('button', { name: 'Monthly' }));
    fireEvent.click(screen.getByRole('button', { name: '24h' }));

    const slotButton = await screen.findByRole('button', { name: /10:00/i });
    fireEvent.click(slotButton);

    // Step 3: Project Enquiry (email pre-populated read-only)
    expect(
      await screen.findByRole('heading', { level: 3, name: 'PROJECT ENQUIRY' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('client@brand.lk').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByRole('textbox', { name: /email/i })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: 'Nimal Perera' },
    });
    fireEvent.change(screen.getByLabelText(/Company \/ Brand Name/i), {
      target: { value: 'Ceylon Roasters' },
    });
    fireEvent.change(screen.getByLabelText(/Project Details/i), {
      target: {
        value: 'Rebranding and performance campaigns across Sri Lanka.',
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /CONFIRM PROJECT ENQUIRY/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('temporarily unavailable');
    expect(screen.getByLabelText(/Full Name/i)).toHaveValue('Nimal Perera');
    expect(screen.getByLabelText(/Project Details/i)).toHaveValue(
      'Rebranding and performance campaigns across Sri Lanka.',
    );
    expect(screen.getByRole('link', { name: /privacy policy/i })).toHaveAttribute(
      'href',
      '/privacy',
    );
    expect(screen.queryByText('BOOKING CONFIRMED')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /CONFIRM PROJECT ENQUIRY/i }));

    // Step 4: Booking Success + safe notification retry
    expect(await screen.findByText('BOOKING CONFIRMED')).toBeInTheDocument();
    expect(screen.getByText('bk_truvo_01')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /JOIN GOOGLE MEET/i })).toHaveAttribute(
      'href',
      'https://meet.google.com/trv-meet-001',
    );
    expect(submitCount).toBe(2);
    expect(submitMock).toHaveBeenCalledWith(
      expect.objectContaining({
        enquiry: expect.objectContaining({
          fullName: 'Nimal Perera',
          email: 'client@brand.lk',
        }),
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: /Retry notification/i }));
    await waitFor(() => expect(retryMock).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/notification service accepted/i)).toBeInTheDocument();
    expect(submitCount).toBe(2);
  });
});
vi.mock('@/shared/lib/monitoring/report.server', () => ({
  reportServerFailure: vi.fn(),
}));
