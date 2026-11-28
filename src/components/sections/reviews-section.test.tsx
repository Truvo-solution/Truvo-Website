import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Testimonial } from '@/content/schemas';
import { ReviewsSection } from './reviews-section';

const review: Testimonial = {
  id: 'r1',
  status: 'approved',
  permissionGranted: true,
  name: 'Amal Perera',
  role: 'Founder',
  company: 'Example Co',
  quote: 'Clear thinking and steady delivery.',
  initials: 'AP',
  featured: true,
};

describe('ReviewsSection', () => {
  // Regression for audit A-14: an empty reviews section was rendered in production.
  it('renders nothing when there are no publishable reviews', () => {
    const { container } = render(<ReviewsSection testimonials={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders approved reviews with attribution', () => {
    render(<ReviewsSection testimonials={[review]} />);
    expect(screen.getByText(/Clear thinking and steady delivery\./)).toBeInTheDocument();
    expect(screen.getByText('Amal Perera')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/illustrative|placeholder|nexus/i);
  });
});
