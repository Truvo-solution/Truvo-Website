const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Focusable, visible elements inside the given containers, in DOM order per container. */
export function getFocusable(...containers: Array<Element | null | undefined>): HTMLElement[] {
  return containers
    .filter((c): c is Element => Boolean(c))
    .flatMap((c) => [
      ...(c.matches(FOCUSABLE) ? [c as HTMLElement] : []),
      ...Array.from(c.querySelectorAll<HTMLElement>(FOCUSABLE)),
    ])
    .filter((el) => !el.hasAttribute('inert') && el.getAttribute('aria-hidden') !== 'true');
}

/**
 * Moves focus with Tab / Shift+Tab through `elements` in list order, wrapping at the ends.
 * The trap manages every Tab press itself, because the DOM order around the trap (for
 * example a logo link between a toggle and its menu) would otherwise let focus escape.
 * Returns true when it handled the key.
 */
export function trapTabKey(event: KeyboardEvent, elements: HTMLElement[]): boolean {
  if (event.key !== 'Tab' || elements.length === 0) return false;
  event.preventDefault();
  const index = elements.indexOf(document.activeElement as HTMLElement);
  const step = event.shiftKey ? -1 : 1;
  const next =
    index === -1
      ? event.shiftKey
        ? elements.length - 1
        : 0
      : (index + step + elements.length) % elements.length;
  elements[next]!.focus();
  return true;
}
