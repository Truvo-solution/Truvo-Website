import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const scrollToSectionHash = vi.fn();
vi.mock('@/shared/lib/scroll', () => ({ scrollToSectionHash }));

const { handleAnchorClick, initPageChoreography } = await import('./choreography');

function click(target: Element, init: MouseEventInit = {}) {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
  target.dispatchEvent(event);
  return event;
}

beforeEach(() => {
  scrollToSectionHash.mockClear();
  document.body.innerHTML = `
    <a id="to-services" href="#services"><span id="inner">Explore</span></a>
    <a id="to-missing" href="#missing">Missing</a>
    <a id="external" href="https://example.com">Out</a>
    <a id="bare" href="#">Bare</a>
    <section id="services"></section>`;
  document.addEventListener('click', handleAnchorClick);
});
afterEach(() => {
  document.removeEventListener('click', handleAnchorClick);
});

describe('handleAnchorClick', () => {
  it('smooth-scrolls in-page links, including clicks on nested elements', () => {
    const event = click(document.getElementById('inner')!);
    expect(event.defaultPrevented).toBe(true);
    expect(scrollToSectionHash).toHaveBeenCalledWith('#services');
  });

  it.each(['to-missing', 'external', 'bare'])('leaves %s to the browser', (id) => {
    const event = click(document.getElementById(id)!);
    expect(event.defaultPrevented).toBe(false);
    expect(scrollToSectionHash).not.toHaveBeenCalled();
  });

  it('respects modifier keys (open in new tab) and non-primary buttons', () => {
    const link = document.getElementById('to-services')!;
    click(link, { ctrlKey: true });
    click(link, { metaKey: true });
    click(link, { button: 1 });
    expect(scrollToSectionHash).not.toHaveBeenCalled();
  });

  it('skips clicks a component already handled', () => {
    const link = document.getElementById('to-services')!;
    link.addEventListener('click', (e) => e.preventDefault(), { once: true });
    click(link);
    expect(scrollToSectionHash).not.toHaveBeenCalled();
  });
});

describe('initPageChoreography', () => {
  it('wires anchor handling and removes it on cleanup', () => {
    document.removeEventListener('click', handleAnchorClick);
    const cleanup = initPageChoreography();
    click(document.getElementById('to-services')!);
    expect(scrollToSectionHash).toHaveBeenCalledTimes(1);
    cleanup();
    click(document.getElementById('to-services')!);
    expect(scrollToSectionHash).toHaveBeenCalledTimes(1);
  });

  it('follows browser back/forward hash changes', () => {
    const cleanup = initPageChoreography();
    window.history.replaceState(null, '', '#services');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(scrollToSectionHash).toHaveBeenCalledWith('#services');
    cleanup();
  });
});
