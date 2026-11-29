import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  if (typeof document !== 'undefined') cleanup();
});

type MediaState = Record<string, boolean>;

/** Controllable matchMedia. Tests call `setMediaQueries({...})` to simulate devices. */
const mediaState: MediaState = {};
const listeners = new Map<string, Set<(e: MediaQueryListEvent) => void>>();

export function setMediaQueries(next: MediaState) {
  Object.assign(mediaState, next);
  for (const [query, set] of listeners) {
    for (const fn of set)
      fn({ matches: Boolean(mediaState[query]), media: query } as MediaQueryListEvent);
  }
}

export function resetMediaQueries() {
  for (const key of Object.keys(mediaState)) delete mediaState[key];
  listeners.clear();
}

// Browser shims apply only to DOM test environments (node-environment tests skip them).
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string): MediaQueryList => {
      const set = listeners.get(query) ?? new Set();
      listeners.set(query, set);
      return {
        get matches() {
          return Boolean(mediaState[query]);
        },
        media: query,
        onchange: null,
        addEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => set.add(fn),
        removeEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => set.delete(fn),
        addListener: (fn: (e: MediaQueryListEvent) => void) => set.add(fn),
        removeListener: (fn: (e: MediaQueryListEvent) => void) => set.delete(fn),
        dispatchEvent: () => false,
      } as MediaQueryList;
    },
  });

  class MockIntersectionObserver implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = '0px';
    readonly scrollMargin = '0px';
    readonly thresholds = [0];
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
    takeRecords = () => [];
  }
  class MockResizeObserver implements ResizeObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    value: MockIntersectionObserver,
  });
  Object.defineProperty(window, 'ResizeObserver', { writable: true, value: MockResizeObserver });
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

  // jsdom has no WebGL. Return null so components take their non-WebGL fallback path
  // (instead of jsdom's "not implemented" error).
  HTMLCanvasElement.prototype.getContext = vi.fn(
    () => null,
  ) as unknown as typeof HTMLCanvasElement.prototype.getContext;
}
