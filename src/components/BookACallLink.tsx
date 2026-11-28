import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TruvoMark } from '@/shared/brand/TruvoLogo';

export type CtaPhase = 'idle' | 'start' | 'end';

export type CtaVariant = 'startProject' | 'getInTouch' | 'sendEnquiry' | 'emailUs';

export const CTA_VARIANTS: Record<CtaVariant, { defaultLabel: string; hoverLabel: string }> = {
  startProject: { defaultLabel: 'START A PROJECT', hoverLabel: "LET'S TALK!" },
  getInTouch: { defaultLabel: 'GET IN TOUCH', hoverLabel: "LET'S TALK!" },
  sendEnquiry: { defaultLabel: 'SEND ENQUIRY', hoverLabel: "LET'S TALK!" },
  emailUs: { defaultLabel: 'EMAIL US', hoverLabel: "LET'S TALK!" },
};

const AVATAR_SPRING = {
  type: 'spring' as const,
  stiffness: 430,
  damping: 26,
  mass: 0.75,
};

const TEXT_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 30,
};

export interface BookACallLinkProps {
  variant?: CtaVariant;
  defaultLabel?: string;
  hoverLabel?: string;
  href?: string;
  as?: 'a' | 'button';
  type?: 'button' | 'submit' | 'reset';
  tone?: 'orange' | 'black';
  size?: 'md' | 'sm';
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  ariaLabel?: string;
  className?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
  onNavigateHash?: (href: string) => void;
}

export function BookACallLink({
  variant = 'startProject',
  defaultLabel,
  hoverLabel,
  href = '#contact',
  as = 'a',
  type = 'button',
  tone = 'orange',
  size = 'md',
  disabled = false,
  loading = false,
  loadingLabel = 'SENDING',
  ariaLabel,
  className,
  onClick,
  onNavigateHash,
}: BookACallLinkProps) {
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<CtaPhase>('idle');
  const timerRef = useRef<number | null>(null);

  const preset = CTA_VARIANTS[variant];
  const idleText = defaultLabel ?? preset.defaultLabel;
  const activeText = hoverLabel ?? preset.hoverLabel;

  const clearPhaseTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearPhaseTimer, [clearPhaseTimer]);

  const enterInteraction = useCallback(() => {
    if (disabled || loading) return;
    clearPhaseTimer();
    if (prefersReducedMotion) {
      setPhase('end');
      return;
    }
    setPhase('start');
    timerRef.current = window.setTimeout(() => {
      setPhase('end');
      timerRef.current = null;
    }, 175);
  }, [clearPhaseTimer, disabled, loading, prefersReducedMotion]);

  const leaveInteraction = useCallback(() => {
    clearPhaseTimer();
    setPhase('idle');
  }, [clearPhaseTimer]);

  const handlePointerEnter = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') return;
    enterInteraction();
  };

  const handlePointerLeave = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') return;
    leaveInteraction();
  };

  const handleAnchorClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
    if (!event.defaultPrevented && href.startsWith('#') && onNavigateHash) {
      event.preventDefault();
      onNavigateHash(href);
    }
  };

  const handleButtonClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  const isEngaged = !loading && phase !== 'idle';
  const isMerged = !loading && phase === 'end';

  const rootClassName = cn(
    'truvo-cta',
    tone === 'black' ? 'truvo-cta--black' : 'truvo-cta--orange',
    size === 'sm' && 'truvo-cta--sm',
    isEngaged && 'truvo-cta--engaged',
    className,
  );

  const innerContent = (
    <>
      {/* Subtle glossy hover sheen */}
      <span className="truvo-cta__sheen" aria-hidden="true" />

      {/* Invisible grid sizer reserves max(idle, engaged) width so button never jitters or clips */}
      <span className="truvo-cta__sizer-grid" aria-hidden="true">
        <span className="truvo-cta__sizer">
          <span>{idleText}</span>
          <ArrowUpRight size={size === 'sm' ? 14 : 16} />
        </span>
        <span className="truvo-cta__sizer truvo-cta__sizer--engaged">
          <span className="truvo-cta__sizer-avatars" />
          <span>{activeText}</span>
        </span>
      </span>

      {/* Phase: Loading (for form submit buttons) */}
      {loading ? (
        <span className="truvo-cta__layer truvo-cta__layer--idle">
          <span>{loadingLabel}</span>
          <LoaderCircle className="spin" size={size === 'sm' ? 14 : 16} aria-hidden="true" />
        </span>
      ) : (
        <AnimatePresence initial={false}>
          {!isEngaged ? (
            <motion.span
              key="idle"
              className="truvo-cta__layer truvo-cta__layer--idle"
              initial={prefersReducedMotion ? { opacity: 0 } : { y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: { duration: 0.08 } }
                  : { y: -16, opacity: 0, transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] } }
              }
              transition={prefersReducedMotion ? { duration: 0.1 } : TEXT_SPRING}
            >
              <span>{idleText}</span>
              <ArrowUpRight size={size === 'sm' ? 14 : 16} aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="engaged"
              className="truvo-cta__layer truvo-cta__layer--engaged"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: { duration: 0.08 } }
                  : { y: 12, opacity: 0, transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] } }
              }
              transition={{ duration: prefersReducedMotion ? 0.08 : 0.14 }}
            >
              {/* Merging avatars: TRUVO infinity mark + YOU */}
              <span className="truvo-cta__avatars" aria-hidden="true">
                <motion.span
                  className="truvo-cta__avatar truvo-cta__avatar--brand"
                  initial={
                    prefersReducedMotion
                      ? { scale: 1, x: 0, opacity: 1 }
                      : { scale: 0.45, x: -12, opacity: 0 }
                  }
                  animate={{ scale: 1, x: 0, opacity: 1 }}
                  transition={
                    prefersReducedMotion ? { duration: 0.08 } : { ...AVATAR_SPRING, delay: 0.04 }
                  }
                >
                  <TruvoMark />
                </motion.span>

                <motion.span
                  className="truvo-cta__avatar truvo-cta__avatar--you"
                  initial={
                    prefersReducedMotion
                      ? { scale: 1, marginLeft: -8, opacity: 1 }
                      : { scale: 0.45, marginLeft: 6, opacity: 0 }
                  }
                  animate={{
                    scale: 1,
                    opacity: 1,
                    marginLeft: isMerged ? -9 : 5,
                  }}
                  transition={prefersReducedMotion ? { duration: 0.08 } : AVATAR_SPRING}
                >
                  YOU
                </motion.span>
              </span>

              {/* LET'S TALK! reveal */}
              <motion.span
                className="truvo-cta__hover-label"
                initial={prefersReducedMotion ? { opacity: 1, x: 0 } : { opacity: 0, x: 10 }}
                animate={{
                  opacity: isMerged ? 1 : 0.45,
                  x: isMerged ? 0 : 6,
                }}
                transition={prefersReducedMotion ? { duration: 0.08 } : TEXT_SPRING}
              >
                {activeText}
              </motion.span>
            </motion.span>
          )}
        </AnimatePresence>
      )}
    </>
  );

  if (as === 'button') {
    return (
      <button
        type={type}
        disabled={disabled}
        className={rootClassName}
        aria-label={ariaLabel ?? idleText}
        data-phase={phase}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onFocus={enterInteraction}
        onBlur={leaveInteraction}
        onClick={handleButtonClick}
      >
        {innerContent}
      </button>
    );
  }

  return (
    <a
      href={href}
      className={rootClassName}
      aria-label={ariaLabel ?? idleText}
      data-phase={phase}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onFocus={enterInteraction}
      onBlur={leaveInteraction}
      onClick={handleAnchorClick}
    >
      {innerContent}
    </a>
  );
}

export function GetInTouch(props: Omit<BookACallLinkProps, 'variant'>) {
  return <BookACallLink variant="getInTouch" {...props} />;
}
