import { describe, expect, it, vi } from 'vitest';
import { submitContact } from './submitContact';
import type { ContactFields } from '@/features/contact/domain/types';

const fields: ContactFields = {
  name: ' Ada ',
  email: 'ada@example.com',
  company: '',
  service: '',
  message: ' A website ',
};

describe('contact use case with an injected port', () => {
  it('passes normalized data to any delivery implementation', async () => {
    const deliver = vi.fn().mockResolvedValue('sent');
    await expect(submitContact(fields, { deliver })).resolves.toBe('sent');
    expect(deliver).toHaveBeenCalledWith({ ...fields, name: 'Ada', message: 'A website' });
  });
  it('rejects invalid enquiries before invoking the port', async () => {
    const deliver = vi.fn();
    await expect(submitContact({ ...fields, name: ' ' }, { deliver })).rejects.toThrow();
    expect(deliver).not.toHaveBeenCalled();
  });
  it('propagates delivery failures for the controller to handle', async () => {
    const failure = new Error('Provider unavailable');
    await expect(
      submitContact(fields, { deliver: vi.fn().mockRejectedValue(failure) }),
    ).rejects.toBe(failure);
  });
});
