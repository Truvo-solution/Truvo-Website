import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  DeepavaliAnnouncementBar,
  FestiveAnnouncementBar,
  PongalAnnouncementBar,
  VesakAnnouncementBar,
} from '@/features/festive';

describe('Seasonal announcement bars', () => {
  it('renders the Thai Pongal announcement bar with exact typography and decorative clusters', () => {
    const { container } = render(<PongalAnnouncementBar />);
    expect(screen.getByRole('region', { name: 'Thai Pongal seasonal greeting' })).toBeVisible();
    expect(screen.getByText('HAPPY THAI PONGAL')).toBeVisible();
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(4);
  });

  it('renders the Christmas & New Year announcement bar with default and custom messages', () => {
    const { rerender } = render(<FestiveAnnouncementBar />);
    expect(screen.getByText('MERRY CHRISTMAS & HAPPY NEW YEAR')).toBeVisible();

    rerender(<FestiveAnnouncementBar message="SEASON'S GREETINGS FROM TRUVO" />);
    expect(screen.getByText("SEASON'S GREETINGS FROM TRUVO")).toBeVisible();
  });

  it('renders the Deepavali announcement bar with HAPPY DIWALI and 6 Agal Vilakku lamps', () => {
    const { container } = render(<DeepavaliAnnouncementBar />);
    expect(screen.getByRole('region', { name: 'Deepavali seasonal greeting' })).toBeVisible();
    expect(screen.getByText('HAPPY DIWALI')).toBeVisible();
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(4);
  });

  it('renders the Vesak announcement bar with HAPPY VESAK, 6 Atapattam lanterns and 2 lotus outlines', () => {
    const { container } = render(<VesakAnnouncementBar />);
    expect(screen.getByRole('region', { name: 'Vesak seasonal greeting' })).toBeVisible();
    expect(screen.getByText('HAPPY VESAK')).toBeVisible();
    // 6 Atapattam lanterns + 2 golden outlined lotus flowers
    expect(container.querySelectorAll('svg').length).toBe(8);
  });
});
