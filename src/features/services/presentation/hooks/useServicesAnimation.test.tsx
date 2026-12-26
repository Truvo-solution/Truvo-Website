import { act } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { useServicesAnimation } from './useServicesAnimation';

vi.mock('gsap', () => ({
  default: {
    registerPlugin: vi.fn(),
    matchMedia: () => ({ add: vi.fn(), revert: vi.fn() }),
  },
}));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: {} }));

function Heading() {
  const { headingRef, headingRevealed } = useServicesAnimation();
  return <div ref={headingRef} className={headingRevealed ? 'visible' : 'pending'} />;
}

describe('services heading hydration', () => {
  it.each([true, false])(
    'hydrates without mismatched attributes when reduced motion is %s',
    async (reducedMotion) => {
      const listeners = new Set<() => void>();
      let matches = reducedMotion;
      vi.spyOn(window, 'matchMedia').mockImplementation(
        (media) =>
          ({
            media,
            get matches() {
              return matches;
            },
            addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
            removeEventListener: (_type: string, listener: () => void) =>
              listeners.delete(listener),
          }) as unknown as MediaQueryList,
      );
      const disconnect = vi.fn();
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          observe = vi.fn();
          disconnect = disconnect;
        },
      );
      const container = document.createElement('div');
      container.innerHTML = renderToString(<Heading />);
      expect(container.firstElementChild).toHaveClass('pending');
      const consoleError = vi.spyOn(console, 'error');
      const onRecoverableError = vi.fn();
      let root!: ReturnType<typeof hydrateRoot>;
      try {
        await act(async () => {
          root = hydrateRoot(container, <Heading />, { onRecoverableError });
        });
        expect(container.firstElementChild).toHaveClass(reducedMotion ? 'visible' : 'pending');
        expect(consoleError).not.toHaveBeenCalled();
        expect(onRecoverableError).not.toHaveBeenCalled();
        await act(async () => {
          matches = !reducedMotion;
          listeners.forEach((notify) => notify());
        });
        expect(container.firstElementChild).toHaveClass(reducedMotion ? 'pending' : 'visible');
      } finally {
        await act(async () => root?.unmount());
      }
      expect(listeners.size).toBe(0);
      expect(disconnect).toHaveBeenCalled();
    },
  );
});
