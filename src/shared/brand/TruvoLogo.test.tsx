import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MARK_PATH } from './mark';
import { TruvoLogo, TruvoMark } from './TruvoLogo';

describe('TruvoMark', () => {
  it('renders the official infinity path, decorative by default', () => {
    const { container } = render(<TruvoMark />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg.querySelector('path')).toHaveAttribute('d', MARK_PATH);
  });

  it('exposes an accessible name when given a title', () => {
    render(<TruvoMark title="TRUVO" />);
    expect(screen.getByRole('img', { name: 'TRUVO' })).toBeInTheDocument();
  });
});

describe('TruvoLogo', () => {
  it('renders mark and real-text wordmark, hidden for the parent link to label', () => {
    const { container } = render(<TruvoLogo />);
    const lockup = container.firstElementChild!;
    expect(lockup).toHaveAttribute('aria-hidden', 'true');
    expect(lockup.querySelector('svg')).not.toBeNull();
    expect(lockup).toHaveTextContent('TRUVO');
  });

  it('supports a wordmark-only variant', () => {
    const { container } = render(<TruvoLogo variant="wordmark" />);
    expect(container.querySelector('svg')).toBeNull();
    expect(container).toHaveTextContent('TRUVO');
  });
});
