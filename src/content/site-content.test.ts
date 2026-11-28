import { describe, expect, it } from 'vitest';
import { loadRawContent, siteContent } from '@tests/fixtures/content';
import type { Testimonial } from './schemas';
import { buildSiteContent, hasContent, isPublishableTestimonial } from './site-content';

const raw = loadRawContent();

const review = (patch: Partial<Testimonial>): Testimonial => ({
  id: 'r',
  status: 'approved',
  permissionGranted: true,
  name: 'Client',
  role: 'Role',
  quote: 'Quote',
  initials: '',
  featured: false,
  ...patch,
});

describe('buildSiteContent', () => {
  it('drops entries that are not approved', () => {
    const [first, ...rest] = raw.services;
    const content = buildSiteContent({
      ...raw,
      services: [{ ...first!, status: 'draft' }, ...rest],
    });
    expect(content.services.map((s) => s.id)).not.toContain(first!.id);
    expect(content.services).toHaveLength(raw.services.length - 1);
  });

  it('orders services by `order`, not by file position', () => {
    const reversed = [...raw.services].reverse();
    const content = buildSiteContent({ ...raw, services: reversed });
    expect(content.services.map((s) => s.order)).toEqual(
      [...raw.services].map((s) => s.order).sort((a, b) => a - b),
    );
  });

  it('keeps process stages in Discover → Define → Create → Improve order', () => {
    const content = buildSiteContent({ ...raw, approachStages: [...raw.approachStages].reverse() });
    expect(content.approachStages.map((s) => s.id)).toEqual([
      'discover',
      'define',
      'create',
      'improve',
    ]);
  });

  it('publishes testimonials only with approval AND written permission', () => {
    const content = buildSiteContent({
      ...raw,
      testimonials: [
        review({ id: 'ok' }),
        review({ id: 'no-permission', permissionGranted: false }),
        review({ id: 'pending', status: 'pending_approval' }),
        review({ id: 'draft', status: 'draft' }),
      ],
    });
    expect(content.testimonials.map((t) => t.id)).toEqual(['ok']);
  });
});

describe('isPublishableTestimonial', () => {
  it('requires both approval and permission', () => {
    expect(isPublishableTestimonial(review({}))).toBe(true);
    expect(isPublishableTestimonial(review({ permissionGranted: false }))).toBe(false);
  });
});

describe('hasContent', () => {
  it('is true only for non-empty arrays', () => {
    expect(hasContent([1])).toBe(true);
    expect(hasContent([])).toBe(false);
    expect(hasContent(undefined)).toBe(false);
  });
});

describe('published TRUVO content', () => {
  const OFFICIAL_PILLARS = [
    'Digital marketing',
    'Social media management',
    'Branding & creative',
    'Search engine optimisation (SEO)',
    'Website development',
    'Paid advertising',
    'Content production',
    'Marketing strategy',
  ];

  it('covers exactly the eight official service pillars (Brand Guidelines)', () => {
    const pillars = siteContent.services.flatMap((s) => s.pillars);
    expect([...pillars].sort()).toEqual([...OFFICIAL_PILLARS].sort());
  });

  it('keeps the four-card service layout from the Company Profile deck', () => {
    expect(siteContent.services).toHaveLength(4);
  });

  it('does not invent business details that have not been verified', () => {
    // Update this test deliberately when TRUVO supplies verified details (plan R-1…R-5).
    expect(siteContent.site.contact).toEqual({ email: null, phone: null });
    expect(siteContent.site.legalName).toBeNull();
    expect(siteContent.site.social).toEqual([]);
  });

  it('publishes no testimonials until real, permission-granted reviews exist', () => {
    expect(siteContent.testimonials).toEqual([]);
  });

  it('contains no references to the previous brand', () => {
    expect(JSON.stringify(raw)).not.toMatch(/nexus/i);
  });
});
