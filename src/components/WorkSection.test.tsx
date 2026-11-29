import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetMediaQueries } from '@tests/setup/vitest.setup';
import { WorkSection } from './WorkSection';
import { siteContent } from '@tests/fixtures/content';

const { workConcepts } = siteContent;

beforeEach(() => resetMediaQueries());

function filterGroup() {
  return screen.getByRole('group', { name: /filter creative directions/i });
}

describe('WorkSection', () => {
  it('renders every concept with "All" selected by default', () => {
    render(<WorkSection workConcepts={workConcepts} />);
    expect(within(filterGroup()).getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getAllByRole('article')).toHaveLength(workConcepts.length);
    expect(
      screen.getByText(`01 / ${String(workConcepts.length).padStart(2, '0')}`),
    ).toBeInTheDocument();
  });

  it.each(['Brand', 'Creative', 'Digital'] as const)(
    'filters to %s concepts only',
    async (category) => {
      const user = userEvent.setup();
      render(<WorkSection workConcepts={workConcepts} />);
      await user.click(within(filterGroup()).getByRole('button', { name: category }));

      const expected = workConcepts.filter((c) => c.category === category);
      const cards = screen.getAllByRole('article');
      expect(cards).toHaveLength(expected.length);
      expect(
        within(cards[0]!).getByRole('heading', { name: expected[0]!.title }),
      ).toBeInTheDocument();
      expect(within(filterGroup()).getByRole('button', { name: category })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      // The scroll-rail counter is only meaningful for the full horizontal rail.
      expect(screen.queryByText(/^0\d \/ 0\d$/)).not.toBeInTheDocument();
    },
  );

  // Regression: the active-card reset moved from an effect into the click handler.
  it('marks the first visible card active after switching filters and back', async () => {
    const user = userEvent.setup();
    const { container } = render(<WorkSection workConcepts={workConcepts} />);
    await user.click(within(filterGroup()).getByRole('button', { name: 'Digital' }));
    await user.click(within(filterGroup()).getByRole('button', { name: 'All' }));
    const slides = container.querySelectorAll('.work-slide');
    expect(slides[0]).toHaveClass('work-slide--active');
    expect(container.querySelectorAll('.work-slide--active')).toHaveLength(1);
    expect(
      screen.getByText(`01 / ${String(workConcepts.length).padStart(2, '0')}`),
    ).toBeInTheDocument();
  });

  it('exposes filters as keyboard-operable toggle buttons', async () => {
    const user = userEvent.setup();
    render(<WorkSection workConcepts={workConcepts} />);
    const brand = within(filterGroup()).getByRole('button', { name: 'Brand' });
    brand.focus();
    await user.keyboard('{Enter}');
    expect(brand).toHaveAttribute('aria-pressed', 'true');
  });
});
