import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetMediaQueries, setMediaQueries } from '@tests/setup/vitest.setup';
import { ApproachSection } from './ApproachSection';
import { approachStages as APPROACH_STAGES } from '@tests/fixtures/content';

const DESKTOP = '(min-width: 1024px)';
const MOBILE = '(max-width: 800px)';
const REDUCED = '(prefers-reduced-motion: reduce)';
const last = APPROACH_STAGES[APPROACH_STAGES.length - 1]!;
const first = APPROACH_STAGES[0]!;

function stageButton(title: string) {
  const group = screen.getByRole('group', { name: /process stages/i });
  return within(group).getByRole('button', { name: new RegExp(title, 'i') });
}

beforeEach(() => resetMediaQueries());

describe('ApproachSection', () => {
  it('renders all four process stages', () => {
    setMediaQueries({ [DESKTOP]: true });
    render(<ApproachSection stages={APPROACH_STAGES} />);
    for (const stage of APPROACH_STAGES) expect(stageButton(stage.title)).toBeInTheDocument();
  });

  it('starts at the first stage on an animated desktop', () => {
    setMediaQueries({ [DESKTOP]: true });
    render(<ApproachSection stages={APPROACH_STAGES} />);
    expect(stageButton(first.title)).toHaveAttribute('aria-pressed', 'true');
  });

  // Regression: static-mode stage selection moved from an effect to render-time state adjustment.
  it('shows the completed journey when reduced motion is preferred', () => {
    setMediaQueries({ [DESKTOP]: true, [REDUCED]: true });
    render(<ApproachSection stages={APPROACH_STAGES} />);
    expect(stageButton(last.title)).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows the completed journey on tablet widths', () => {
    render(<ApproachSection stages={APPROACH_STAGES} />);
    expect(stageButton(last.title)).toHaveAttribute('aria-pressed', 'true');
  });

  it('lets users select a stage in static mode', async () => {
    const user = userEvent.setup();
    setMediaQueries({ [DESKTOP]: true, [REDUCED]: true });
    render(<ApproachSection stages={APPROACH_STAGES} />);
    await user.click(stageButton(first.title));
    expect(stageButton(first.title)).toHaveAttribute('aria-pressed', 'true');
    expect(stageButton(last.title)).toHaveAttribute('aria-pressed', 'false');
  });

  it('jumps to the completed journey when reduced motion is switched on later', () => {
    setMediaQueries({ [DESKTOP]: true });
    render(<ApproachSection stages={APPROACH_STAGES} />);
    act(() => setMediaQueries({ [REDUCED]: true }));
    expect(stageButton(last.title)).toHaveAttribute('aria-pressed', 'true');
  });

  it('uses keyboard-operable stage pills on mobile and no click-only cards', async () => {
    const user = userEvent.setup();
    setMediaQueries({ [MOBILE]: true });
    const { container } = render(<ApproachSection stages={APPROACH_STAGES} />);
    const pill = stageButton(APPROACH_STAGES[1]!.title);
    pill.focus();
    await user.keyboard('{Enter}');
    expect(pill).toHaveAttribute('aria-pressed', 'true');
    // Cards are content, not controls (jsx-a11y fix).
    for (const card of container.querySelectorAll('.approach-mobile-stage')) {
      expect(card).not.toHaveAttribute('onclick');
      expect(card.tagName).toBe('ARTICLE');
    }
  });
});
