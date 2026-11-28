import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { siteContent } from '@tests/fixtures/content';
import { ContactForm } from './ContactForm';

describe('ContactForm service options', () => {
  it('offers the approved services plus general choices', () => {
    const titles = siteContent.services.map((s) => s.title);
    render(<ContactForm serviceOptions={titles} />);
    const select = screen.getByLabelText('What do you need?');
    const options = within(select)
      .getAllByRole('option')
      .map((o) => o.textContent);
    expect(options).toEqual([
      'Choose a service',
      ...titles,
      'Full marketing partnership',
      'Not sure yet',
    ]);
  });
});
