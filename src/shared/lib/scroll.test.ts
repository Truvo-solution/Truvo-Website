import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetMediaQueries, setMediaQueries } from '@tests/setup/vitest.setup';
import { HEADER_OFFSET, moveFocusTo, scrollToSectionHash } from './scroll';

vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: { refresh: vi.fn() } }));

let scrollTo: ReturnType<typeof vi.fn>;

beforeEach(() => {
  resetMediaQueries();
  scrollTo = vi.fn();
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  window.history.replaceState(null, '', '/');
  document.body.innerHTML =
    '<section id="services"><h2>Services</h2></section><a id="cta" href="#x">x</a>';
  vi.spyOn(document.getElementById('services')!, 'getBoundingClientRect').mockReturnValue({
    top: 500,
  } as DOMRect);
});
afterEach(() => {
  document.body.innerHTML = '';
});

describe('scrollToSectionHash', () => {
  it('scrolls to the section below the fixed header and records the hash', () => {
    scrollToSectionHash('#services');
    expect(scrollTo).toHaveBeenCalledWith({ top: 500 - HEADER_OFFSET, behavior: 'smooth' });
    expect(window.location.hash).toBe('#services');
  });

  it('moves keyboard focus to the section (skip link / navigation)', () => {
    scrollToSectionHash('#services');
    const section = document.getElementById('services')!;
    expect(section).toHaveFocus();
    expect(section).toHaveAttribute('tabindex', '-1');
  });

  it('jumps instantly for reduced-motion users', () => {
    setMediaQueries({ '(prefers-reduced-motion: reduce)': true });
    scrollToSectionHash('#services');
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'auto' }));
  });

  it('scrolls to the top for #top', () => {
    scrollToSectionHash('#top');
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    expect(window.location.hash).toBe('#top');
  });

  it.each(['#missing', 'https://example.com', 'services'])('ignores %s', (href) => {
    scrollToSectionHash(href);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(window.location.hash).toBe('');
  });

  it('never scrolls above the document start', () => {
    vi.spyOn(document.getElementById('services')!, 'getBoundingClientRect').mockReturnValue({
      top: 10,
    } as DOMRect);
    scrollToSectionHash('#services');
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  });
});

describe('moveFocusTo', () => {
  it('does not add tabindex to natively focusable elements', () => {
    const link = document.getElementById('cta')!;
    moveFocusTo(link);
    expect(link).toHaveFocus();
    expect(link).not.toHaveAttribute('tabindex');
  });
});
