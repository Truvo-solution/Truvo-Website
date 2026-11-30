import { afterEach, describe, expect, it, vi } from 'vitest';
import { submitContact as execute } from './submitContact';
import {
  createHttpContactGateway,
  CONTACT_TIMEOUT_MS,
} from '@/features/contact/infrastructure/httpContactGateway';
import type { ContactFields } from '@/features/contact/domain/types';

const submitContact = (fields: ContactFields, endpoint?: string) =>
  execute(fields, createHttpContactGateway(endpoint));

const fields: ContactFields = {
  name: 'Ada',
  email: 'ada@example.com',
  company: '',
  service: '',
  message: 'A website',
};

afterEach(() => vi.unstubAllGlobals());

describe('contact delivery adapter', () => {
  it('never sends data in preview mode', async () => {
    const request = vi.fn();
    vi.stubGlobal('fetch', request);
    await expect(submitContact(fields)).resolves.toBe('preview');
    expect(request).not.toHaveBeenCalled();
  });
  it('validates before sending to the provider', async () => {
    const request = vi.fn();
    vi.stubGlobal('fetch', request);
    await expect(
      submitContact({ ...fields, message: ' ' }, 'https://forms.example.com'),
    ).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
  });
  it('sends the provider contract and returns sent only on success', async () => {
    const request = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
    vi.stubGlobal('fetch', request);
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    await expect(submitContact(fields, 'https://forms.example.com')).resolves.toBe('sent');
    expect(timeout).toHaveBeenCalledWith(CONTACT_TIMEOUT_MS);
    const options = request.mock.calls[0][1];
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ ...fields, source: 'Nexus Lab website' });
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });
  it('rejects provider failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    await expect(submitContact(fields, 'https://forms.example.com')).rejects.toThrow(
      'delivery failed',
    );
  });
  it('propagates a cancelled request so the UI can recover', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new DOMException('Timed out', 'TimeoutError')),
    );
    await expect(submitContact(fields, 'https://forms.example.com')).rejects.toThrow('Timed out');
  });
});
