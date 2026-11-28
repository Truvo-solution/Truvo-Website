import { MARK_PATH, MARK_VIEWBOX } from './mark';
import { cn } from '@/lib/utils';

export interface TruvoMarkProps {
  className?: string;
  /** Accessible name. Omit when the mark is decorative or labelled by its parent. */
  title?: string;
}

/** The TRUVO infinity mark as inline SVG; colour follows `currentColor`. */
export function TruvoMark({ className, title }: TruvoMarkProps) {
  return (
    <svg
      className={cn('truvo-mark', className)}
      viewBox={MARK_VIEWBOX}
      fill="currentColor"
      focusable="false"
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
    >
      <path fillRule="evenodd" d={MARK_PATH} />
    </svg>
  );
}

export interface TruvoLogoProps {
  className?: string;
  /** `full` = mark + wordmark (horizontal lockup), `wordmark` = text only. */
  variant?: 'full' | 'wordmark';
}

/**
 * Horizontal TRUVO lockup (Brand Identity Board 03/05). The wordmark is real text in the
 * display face so it stays sharp and readable by assistive tech; the surrounding link
 * provides the accessible name, so the lockup itself is hidden from the accessibility tree.
 */
export function TruvoLogo({ className, variant = 'full' }: TruvoLogoProps) {
  return (
    <span className={cn('truvo-logo', `truvo-logo--${variant}`, className)} aria-hidden="true">
      {variant === 'full' && <TruvoMark />}
      <span className="truvo-logo__word">TRUVO</span>
    </span>
  );
}
