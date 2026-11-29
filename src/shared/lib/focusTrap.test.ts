import { afterEach, describe, expect, it } from 'vitest';
import { getFocusable, trapTabKey } from './focusTrap';

function setup() {
  document.body.innerHTML = `
    <button id="toggle">menu</button>
    <nav id="nav">
      <a href="#a" id="a">A</a>
      <a id="no-href">not focusable</a>
      <button disabled>disabled</button>
      <a href="#b" id="b" aria-hidden="true">hidden</a>
      <button id="c">C</button>
    </nav>`;
  return {
    toggle: document.getElementById('toggle')!,
    nav: document.getElementById('nav')!,
  };
}

const tab = (shiftKey = false) =>
  new KeyboardEvent('keydown', { key: 'Tab', shiftKey, cancelable: true });

afterEach(() => {
  document.body.innerHTML = '';
});

describe('getFocusable', () => {
  it('returns enabled, non-hidden focusables including matching containers, in order', () => {
    const { toggle, nav } = setup();
    expect(getFocusable(toggle, nav).map((el) => el.id)).toEqual(['toggle', 'a', 'c']);
  });

  it('ignores missing containers', () => {
    expect(getFocusable(null, undefined)).toEqual([]);
  });
});

describe('trapTabKey', () => {
  it('wraps forward from the last element to the first', () => {
    const { toggle, nav } = setup();
    const els = getFocusable(toggle, nav);
    els[2]!.focus();
    const e = tab();
    expect(trapTabKey(e, els)).toBe(true);
    expect(e.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(els[0]);
  });

  it('wraps backward from the first element to the last', () => {
    const { toggle, nav } = setup();
    const els = getFocusable(toggle, nav);
    els[0]!.focus();
    trapTabKey(tab(true), els);
    expect(document.activeElement).toBe(els[2]);
  });

  it('pulls focus back in when it is outside the trap', () => {
    const { toggle, nav } = setup();
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    const els = getFocusable(toggle, nav);
    trapTabKey(tab(), els);
    expect(document.activeElement).toBe(els[0]);
  });

  it('moves through the list in order, not DOM order', () => {
    const { toggle, nav } = setup();
    const els = getFocusable(toggle, nav);
    els[1]!.focus();
    const e = tab(true);
    expect(trapTabKey(e, els)).toBe(true);
    expect(e.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(els[0]);
  });

  it('starts from the end when Shift+Tab is pressed from outside', () => {
    const { toggle, nav } = setup();
    const els = getFocusable(toggle, nav);
    (document.activeElement as HTMLElement | null)?.blur();
    trapTabKey(tab(true), els);
    expect(document.activeElement).toBe(els[2]);
  });

  it('ignores other keys and empty traps', () => {
    const { toggle } = setup();
    expect(trapTabKey(new KeyboardEvent('keydown', { key: 'Enter' }), [toggle])).toBe(false);
    expect(trapTabKey(tab(), [])).toBe(false);
  });
});
