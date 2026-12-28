import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  DeepavaliAnnouncementBar,
  FestiveAnnouncementBar,
  PongalAnnouncementBar,
  VesakAnnouncementBar,
} from '@/features/festive';

describe('Seasonal announcement bars', () => {
  it('renders the Thai Pongal announcement bar with default and custom messages', () => {
    const { container, rerender } = render(<PongalAnnouncementBar />);
    expect(screen.getByRole('region', { name: 'Thai Pongal seasonal greeting' })).toBeVisible();
    expect(screen.getByText('HAPPY THAI PONGAL')).toBeVisible();
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(4);

    rerender(<PongalAnnouncementBar message="PONGAL WISHES FROM TRUVO" />);
    expect(screen.getByText('PONGAL WISHES FROM TRUVO')).toBeVisible();
  });

  it('renders the Christmas & New Year announcement bar with default and custom messages', () => {
    const { rerender } = render(<FestiveAnnouncementBar />);
    expect(screen.getByText('MERRY CHRISTMAS & HAPPY NEW YEAR')).toBeVisible();

    rerender(<FestiveAnnouncementBar message="SEASON'S GREETINGS FROM TRUVO" />);
    expect(screen.getByText("SEASON'S GREETINGS FROM TRUVO")).toBeVisible();
  });

  it('renders the Deepavali announcement bar with default and custom messages', () => {
    const { container, rerender } = render(<DeepavaliAnnouncementBar />);
    expect(screen.getByRole('region', { name: 'Deepavali seasonal greeting' })).toBeVisible();
    expect(screen.getByText('HAPPY DIWALI')).toBeVisible();
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(4);

    rerender(<DeepavaliAnnouncementBar message="HAPPY DEEPAVALI FROM TRUVO" />);
    expect(screen.getByText('HAPPY DEEPAVALI FROM TRUVO')).toBeVisible();
  });

  it('renders the Vesak announcement bar with default and custom messages', () => {
    const { container, rerender } = render(<VesakAnnouncementBar />);
    expect(screen.getByRole('region', { name: 'Vesak seasonal greeting' })).toBeVisible();
    expect(screen.getByText('HAPPY VESAK')).toBeVisible();
    // 6 Atapattam lanterns + 2 golden outlined lotus flowers
    expect(container.querySelectorAll('svg').length).toBe(8);

    rerender(<VesakAnnouncementBar message="PEACEFUL VESAK FROM TRUVO" />);
    expect(screen.getByText('PEACEFUL VESAK FROM TRUVO')).toBeVisible();
  });
});
