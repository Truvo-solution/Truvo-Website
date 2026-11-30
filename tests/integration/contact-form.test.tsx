import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ContactForm } from '@/features/contact/presentation/components/ContactForm';

const config = vi.hoisted(() => ({
  NEXT_PUBLIC_CONTACT_ENDPOINT: undefined as string | undefined,
}));
vi.mock('@/shared/config/env', () => ({ env: config }));

function fillForm() {
  fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: 'Ada' } });
  fireEvent.change(screen.getByLabelText(/Work email/), { target: { value: 'ada@example.com' } });
  fireEvent.change(screen.getByLabelText(/A little about/), {
    target: { value: 'Build a website' },
  });
}

beforeEach(() => {
  config.NEXT_PUBLIC_CONTACT_ENDPOINT = undefined;
});

describe('contact form', () => {
  it('reports preview honestly and retains the enquiry', async () => {
    render(<ContactForm />);
    fillForm();
    fireEvent.submit(screen.getByRole('button', { name: /SEND ENQUIRY/i }).closest('form')!);
    expect(await screen.findByRole('status')).toHaveTextContent('No message was delivered');
    expect(screen.getByLabelText(/Your name/)).toHaveValue('Ada');
  });
  it('shows validation feedback for whitespace input without sending', async () => {
    const request = vi.fn();
    vi.stubGlobal('fetch', request);
    render(<ContactForm />);
    fillForm();
    fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: '  ' } });
    fireEvent.submit(screen.getByRole('button', { name: /SEND ENQUIRY/i }).closest('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent('Please enter your name');
    expect(request).not.toHaveBeenCalled();
  });
  it('prevents duplicate submissions and clears fields after delivery', async () => {
    config.NEXT_PUBLIC_CONTACT_ENDPOINT = 'https://forms.example.com';
    let complete!: (value: Response) => void;
    const request = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          complete = resolve;
        }),
    );
    vi.stubGlobal('fetch', request);
    render(<ContactForm />);
    fillForm();
    const form = screen.getByRole('button', { name: /SEND ENQUIRY/i }).closest('form')!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(request).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /SEND ENQUIRY/i })).toBeDisabled();
    expect(form).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByLabelText(/Your name/)).toBeDisabled();
    complete(new Response(null, { status: 200 }));
    expect(await screen.findByRole('status')).toHaveTextContent('enquiry has been sent');
    await waitFor(() => expect(screen.getByLabelText(/Your name/)).toHaveValue(''));
    expect(screen.getByLabelText(/Your name/)).toBeEnabled();
  });
  it('keeps user input and enables retry after a failed request', async () => {
    config.NEXT_PUBLIC_CONTACT_ENDPOINT = 'https://forms.example.com';
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Offline')));
    render(<ContactForm />);
    fillForm();
    fireEvent.submit(screen.getByRole('button', { name: /SEND ENQUIRY/i }).closest('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent('Please try again');
    expect(screen.getByLabelText(/Your name/)).toHaveValue('Ada');
    expect(screen.getByRole('button', { name: /SEND ENQUIRY/i })).toBeEnabled();
  });
});
