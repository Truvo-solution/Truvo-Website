import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { siteContent } from '@tests/fixtures/content';
import { Footer } from './Footer';

const site = siteContent.site;

describe('Footer', () => {
  it('shows TRUVO branding and a home link', () => {
    render(<Footer site={site} />);
    expect(screen.getByRole('link', { name: 'TRUVO home' })).toHaveAttribute('href', '#top');
    expect(screen.getByText(/© \d{4} TRUVO\. All rights reserved\./)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/nexus/i);
  });

  it('omits the brand line while it is unapproved', () => {
    render(<Footer site={{ ...site, brandLine: null }} />);
    expect(
      screen.queryByText(/Trust In Every Build|STRATEGY\. CREATIVE\. PERFORMANCE\./i),
    ).toBeNull();
  });

  it('shows an approved brand line and legal operator name', () => {
    render(<Footer site={{ ...site, brandLine: 'Approved line.', legalName: 'Jane Doe' }} />);
    expect(screen.getByText(/Approved line\./)).toBeInTheDocument();
    expect(
      screen.getByText(/Jane Doe, trading as TRUVO\. All rights reserved\./),
    ).toBeInTheDocument();
  });

  it('links to every primary section', () => {
    render(<Footer site={site} />);
    const nav = screen.getByRole('navigation', { name: 'Footer navigation' });
    for (const name of ['Services', 'Work', 'Approach', 'About', 'Contact']) {
      expect(nav).toContainElement(screen.getByRole('link', { name }));
    }
  });
});
