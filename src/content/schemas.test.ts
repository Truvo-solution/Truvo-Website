import { describe, expect, it } from 'vitest';
import { serviceSchema, siteSchema, testimonialSchema, workConceptSchema } from './schemas';

const validService = {
  id: 'x',
  order: 1,
  status: 'approved',
  title: 'T',
  description: 'D',
  detail: 'Detail',
  icon: 'compass',
  pillars: ['SEO'],
};

const validSite = {
  id: 'site',
  name: 'TRUVO',
  description: 'desc',
  titleSuffix: 'suffix',
  locale: 'en',
  legalName: null,
  brandLine: null,
  contact: { email: null, phone: null },
  social: [],
};

describe('serviceSchema', () => {
  it('accepts a complete service', () => {
    expect(serviceSchema.parse(validService)).toMatchObject({ id: 'x', pillars: ['SEO'] });
  });

  it.each([
    ['unknown status', { status: 'published' }],
    ['unknown icon', { icon: 'rocket' }],
    ['blank title', { title: '   ' }],
    ['no pillars', { pillars: [] }],
    ['non-integer order', { order: 1.5 }],
  ])('rejects %s', (_, patch) => {
    expect(serviceSchema.safeParse({ ...validService, ...patch }).success).toBe(false);
  });
});

describe('siteSchema', () => {
  it('accepts unknown business details as null (never invented)', () => {
    expect(siteSchema.parse(validSite).contact.email).toBeNull();
  });

  it('only allows the TRUVO name', () => {
    expect(siteSchema.safeParse({ ...validSite, name: 'Nexus Lab' }).success).toBe(false);
  });

  it('rejects malformed email addresses', () => {
    const bad = { ...validSite, contact: { email: 'hello@', phone: null } };
    expect(siteSchema.safeParse(bad).success).toBe(false);
  });

  it('requires https social links', () => {
    const insecure = { ...validSite, social: [{ label: 'X', url: 'http://example.com' }] };
    const script = { ...validSite, social: [{ label: 'X', url: 'javascript:alert(1)' }] };
    expect(siteSchema.safeParse(insecure).success).toBe(false);
    expect(siteSchema.safeParse(script).success).toBe(false);
    const ok = { ...validSite, social: [{ label: 'X', url: 'https://example.com/truvo' }] };
    expect(siteSchema.safeParse(ok).success).toBe(true);
  });
});

describe('workConceptSchema', () => {
  it('requires concept studies to be marked as concepts', () => {
    const entry = {
      id: 'c',
      order: 1,
      status: 'approved',
      category: 'Brand',
      eyebrow: 'E',
      title: 'T',
      description: 'D',
      art: 'art-brand',
      icon: 'aperture',
    };
    expect(workConceptSchema.safeParse(entry).success).toBe(false);
    expect(workConceptSchema.safeParse({ ...entry, kind: 'concept' }).success).toBe(true);
  });
});

describe('testimonialSchema', () => {
  const base = {
    id: 't',
    status: 'approved',
    permissionGranted: true,
    name: 'A Client',
    role: 'Founder',
    quote: 'Great work.',
  };

  it('applies defaults for initials and featured', () => {
    expect(testimonialSchema.parse(base)).toMatchObject({ initials: '', featured: false });
  });

  it.each(['http://cdn.example.com/a.jpg', '//evil.example.com/a.jpg', 'javascript:alert(1)'])(
    'rejects unsafe image URL %s',
    (image) => {
      expect(testimonialSchema.safeParse({ ...base, image }).success).toBe(false);
    },
  );

  it.each(['/images/client.jpg', 'https://cdn.example.com/a.jpg'])('accepts image %s', (image) => {
    expect(testimonialSchema.safeParse({ ...base, image }).success).toBe(true);
  });
});
