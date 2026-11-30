import { describe, expect, it } from 'vitest';
import { contactSchema } from '@/features/contact/domain/contact';

const valid = {
  name: ' Ada ',
  email: 'ada@example.com',
  company: '',
  service: '',
  message: ' A new website ',
};

describe('contact validation', () => {
  it('trims required text while allowing optional fields', () => {
    expect(contactSchema.parse(valid)).toMatchObject({ name: 'Ada', message: 'A new website' });
  });
  it.each([
    { name: '  ' },
    { email: 'invalid' },
    { message: '\n' },
    { name: 'x'.repeat(101) },
    { company: 'x'.repeat(201) },
    { message: 'x'.repeat(5001) },
    { service: 'unknown service' },
  ])('rejects invalid enquiry fields: %j', (fields) => {
    expect(contactSchema.safeParse({ ...valid, ...fields }).success).toBe(false);
  });
});
