import { describe, expect, it } from 'vitest';
import { getVisibleTestimonials, type Testimonial } from '@/features/reviews/domain/testimonials';

const approved: Testimonial = {
  id: 'approved',
  name: 'Ada',
  role: 'Founder',
  quote: 'A thoughtful team.',
  initials: 'A',
  featured: true,
  status: 'approved',
  permissionGranted: true,
};

describe('testimonial publication rules', () => {
  it('publishes only approved feedback with explicit permission in production', () => {
    const source: Testimonial[] = [
      approved,
      { ...approved, id: 'no-permission', permissionGranted: false },
      { ...approved, id: 'demo', status: 'demo' },
      { ...approved, id: 'draft', status: 'draft' },
      { ...approved, id: 'pending', status: 'pending_approval' },
    ];
    expect(getVisibleTestimonials(source, { isProd: true })).toEqual({
      items: [approved],
      showingDemo: false,
    });
  });
  it('uses labelled demo feedback only in development when no approved entry exists', () => {
    const demo: Testimonial = { ...approved, status: 'demo', permissionGranted: false };
    expect(getVisibleTestimonials([demo], { isProd: false })).toEqual({
      items: [demo],
      showingDemo: true,
    });
    expect(getVisibleTestimonials([demo], { isProd: true }).items).toEqual([]);
  });
});
