import { ScrollTrigger } from 'gsap/ScrollTrigger';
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
