import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Height of the fixed header; anchor targets land just below it. */
export const HEADER_OFFSET = 82;

/**
 * Pin-aware anchor scroll: calculates the live document offset so navigation always lands
 * cleanly across sticky runway sections, and records the hash in history.
 */
export function scrollToSectionHash(href: string) {
  if (!href.startsWith('#')) return;
  const id = href.slice(1);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';
  if (id === 'top' || id === '') {
    window.scrollTo({ top: 0, behavior });
    window.history.pushState(null, '', '#top');
    return;
  }
  const el = document.getElementById(id);
  if (!el) return;
  ScrollTrigger.refresh();
  const rect = el.getBoundingClientRect();
  const targetY = Math.max(0, rect.top + window.scrollY - HEADER_OFFSET);
  window.scrollTo({ top: targetY, behavior });
  window.history.pushState(null, '', href);
  moveFocusTo(el);
}

/**
 * Moves keyboard focus to an in-page target, as a native anchor jump would, so the next
 * Tab continues from the section (skip link, navigation). Non-focusable targets get
 * tabindex="-1" so they can receive programmatic focus without entering the Tab order.
 */
export function moveFocusTo(el: HTMLElement) {
  if (!el.matches('a[href], button, input, select, textarea, [tabindex]')) {
    el.setAttribute('tabindex', '-1');
  }
  el.focus({ preventScroll: true });
}
