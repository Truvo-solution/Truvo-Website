import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetMediaQueries, setMediaQueries } from '@tests/setup/vitest.setup';
import { useMediaQuery } from './useMediaQuery';

const Q = '(min-width: 1024px)';

beforeEach(() => resetMediaQueries());

describe('useMediaQuery', () => {
  it('returns the live value and follows changes', () => {
    setMediaQueries({ [Q]: true });
    const { result } = renderHook(() => useMediaQuery(Q));
    expect(result.current).toBe(true);
    act(() => setMediaQueries({ [Q]: false }));
    expect(result.current).toBe(false);
  });

  it('uses the server value during server rendering (hydration-safe)', () => {
    function Probe() {
      return createElement('span', null, String(useMediaQuery(Q, true)));
    }
    setMediaQueries({ [Q]: false });
    expect(renderToString(createElement(Probe))).toContain('true');
  });

  it('stops listening after unmount', () => {
    const { result, unmount } = renderHook(() => useMediaQuery(Q));
    unmount();
    act(() => setMediaQueries({ [Q]: true }));
    expect(result.current).toBe(false);
  });
});
