import { ScrollTrigger } from 'gsap/ScrollTrigger';

export const OPEN_BOOKING_EVENT = 'truvo:open-booking';
export const OPEN_BOOKING_STORAGE_KEY = 'truvo:open-booking';

/**
 * Pin-aware anchor scroll: calculates live document offset so navigation
 * always lands cleanly across sticky runway sections.
 */
export function scrollToSectionHash(href: string, updateHistory = true) {
  if (!href.startsWith('#')) return;
  const id = href.slice(1);
  if (id === 'top') {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    if (updateHistory) window.history.pushState(null, '', '#top');
    return;
  }
  const el = document.getElementById(id);
  if (!el) return;
  ScrollTrigger.refresh();
  const rect = el.getBoundingClientRect();
  const targetY = Math.max(0, rect.top + window.scrollY - 82);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: targetY, behavior: reduced ? 'auto' : 'smooth' });
  if (updateHistory) window.history.pushState(null, '', href);
}

/**
 * Signals the #contact booking flow to open directly into the Book a Call flow.
 */
export function triggerOpenBookingFlow(deferUntilMount = false) {
  if (typeof window === 'undefined') return;
  if (deferUntilMount) {
    try {
      window.sessionStorage.setItem(OPEN_BOOKING_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
    return;
  }
  scrollToSectionHash('#contact');
  window.dispatchEvent(new CustomEvent(OPEN_BOOKING_EVENT));
}

export function consumePendingBookingFlow(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const pending = window.sessionStorage.getItem(OPEN_BOOKING_STORAGE_KEY) === '1';
    if (pending) window.sessionStorage.removeItem(OPEN_BOOKING_STORAGE_KEY);
    return pending;
  } catch {
    return false;
  }
}
