import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as QualityProfileModule from './qualityProfile';
import { resetMediaQueries, setMediaQueries } from '@tests/setup/vitest.setup';

type Module = typeof QualityProfileModule;

const MOBILE = '(max-width: 820px)';
const REDUCED = '(prefers-reduced-motion: reduce)';
const COARSE = '(pointer: coarse)';

/** Fresh module per test so the WebGL-support cache does not leak between cases. */
async function load(webgl: boolean): Promise<Module> {
  vi.resetModules();
  const getContext = vi.fn((type: string) =>
    webgl && type === 'webgl2' ? ({} as RenderingContext) : null,
  );
  HTMLCanvasElement.prototype.getContext =
    getContext as unknown as typeof HTMLCanvasElement.prototype.getContext;
  return import('./qualityProfile');
}

function setHardware({ cores, memory, dpr }: { cores?: number; memory?: number; dpr?: number }) {
  Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, value: cores });
  Object.defineProperty(navigator, 'deviceMemory', { configurable: true, value: memory });
  Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: dpr });
}

beforeEach(() => {
  resetMediaQueries();
  setHardware({ cores: 8, memory: 8, dpr: 2 });
});
afterEach(() => resetMediaQueries());

describe('detectWebGLSupport', () => {
  it('reports support when a WebGL2 context is available', async () => {
    const m = await load(true);
    expect(m.detectWebGLSupport()).toBe(true);
  });

  it('reports no support when no context can be created', async () => {
    const m = await load(false);
    expect(m.detectWebGLSupport()).toBe(false);
  });

  it('caches the result and does not probe again after the first call', async () => {
    const m = await load(true);
    m.detectWebGLSupport();
    const spy = vi.spyOn(document, 'createElement');
    m.detectWebGLSupport();
    m.detectWebGLSupport();
    expect(spy.mock.calls.filter(([tag]) => tag === 'canvas')).toHaveLength(0);
  });

  it('treats a throwing getContext as unsupported', async () => {
    vi.resetModules();
    HTMLCanvasElement.prototype.getContext = vi.fn(() => {
      throw new Error('blocked');
    }) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    const m = await import('./qualityProfile');
    expect(m.detectWebGLSupport()).toBe(false);
  });
});

/** Fake WebGL context reporting a given renderer string (as browsers expose it). */
function fakeGL(renderer: string | null, { debugExt = true } = {}) {
  const DEBUG_RENDERER = 0x9246;
  const RENDERER = 0x1f01;
  return {
    RENDERER,
    getExtension: (name: string) =>
      debugExt && name === 'WEBGL_debug_renderer_info'
        ? { UNMASKED_RENDERER_WEBGL: DEBUG_RENDERER }
        : null,
    getParameter: (p: number) => (p === DEBUG_RENDERER || p === RENDERER ? renderer : null),
  } as unknown as RenderingContext;
}

async function loadWith(
  getContextImpl: (type: string, attrs?: WebGLContextAttributes) => RenderingContext | null,
) {
  vi.resetModules();
  HTMLCanvasElement.prototype.getContext = vi.fn(
    getContextImpl,
  ) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  return import('./qualityProfile');
}

// Regression (CI run 46178…): with software WebGL the 3D scenes froze the main thread for
// more than 15 s, so visitors on blocklisted GPUs / VMs saw an unresponsive page.
describe('detectWebGLSupport — software renderers fall back to static visuals', () => {
  it.each([
    'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
    'llvmpipe (LLVM 15.0.7, 256 bits)',
    'softpipe',
    'Microsoft Basic Render Driver',
    'Google SwiftShader',
  ])('treats "%s" as unsupported', async (renderer) => {
    const m = await loadWith((type) => (type === 'webgl2' ? fakeGL(renderer) : null));
    expect(m.detectWebGLSupport()).toBe(false);
  });

  it('accepts a hardware renderer', async () => {
    const m = await loadWith((type) =>
      type === 'webgl2'
        ? fakeGL('ANGLE (Intel, Intel(R) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)')
        : null,
    );
    expect(m.detectWebGLSupport()).toBe(true);
  });

  it('reads the standard RENDERER string when the debug extension is unavailable (Firefox)', async () => {
    const m = await loadWith((type) =>
      type === 'webgl2' ? fakeGL('llvmpipe', { debugExt: false }) : null,
    );
    expect(m.detectWebGLSupport()).toBe(false);
  });

  it('accepts a context whose renderer cannot be read', async () => {
    const m = await loadWith((type) =>
      type === 'webgl2' ? fakeGL(null, { debugExt: false }) : null,
    );
    expect(m.detectWebGLSupport()).toBe(true);
  });

  it('asks the browser to refuse contexts with a major performance caveat', async () => {
    const seen: Array<WebGLContextAttributes | undefined> = [];
    const m = await loadWith((type, attrs) => {
      seen.push(attrs);
      return type === 'webgl' ? fakeGL('Apple GPU') : null;
    });
    expect(m.detectWebGLSupport()).toBe(true);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((a) => a?.failIfMajorPerformanceCaveat === true)).toBe(true);
  });
});

describe('getQualityProfile', () => {
  it('returns the high tier on a capable desktop', async () => {
    const m = await load(true);
    const p = m.getQualityProfile();
    expect(p).toMatchObject({
      tier: 'high',
      dpr: 2,
      enableBloom: true,
      particleCount: 180,
      isMobile: false,
    });
  });

  it('caps DPR at 2 on high tier even for 3x screens', async () => {
    setHardware({ cores: 8, memory: 8, dpr: 3 });
    const m = await load(true);
    expect(m.getQualityProfile().dpr).toBe(2);
  });

  it('returns balanced tier on a capable phone and disables bloom', async () => {
    setMediaQueries({ [MOBILE]: true });
    const m = await load(true);
    expect(m.getQualityProfile()).toMatchObject({
      tier: 'balanced',
      dpr: 1.5,
      enableBloom: false,
      particleCount: 96,
    });
  });

  it('returns balanced tier for coarse pointers or low-core desktops', async () => {
    setMediaQueries({ [COARSE]: true });
    let m = await load(true);
    expect(m.getQualityProfile().tier).toBe('balanced');
    resetMediaQueries();
    setHardware({ cores: 4, memory: 8, dpr: 1 });
    m = await load(true);
    expect(m.getQualityProfile().tier).toBe('balanced');
  });

  it('returns the low tier on a low-memory phone', async () => {
    setMediaQueries({ [MOBILE]: true });
    setHardware({ cores: 8, memory: 2, dpr: 3 });
    const m = await load(true);
    expect(m.getQualityProfile()).toMatchObject({ tier: 'low', dpr: 1, particleCount: 48 });
  });

  it('returns the low tier when WebGL is unavailable', async () => {
    const m = await load(false);
    expect(m.getQualityProfile()).toMatchObject({
      tier: 'low',
      webglSupported: false,
      enableBloom: false,
    });
  });

  it('falls back to defaults when hardware hints are missing', async () => {
    setHardware({ cores: undefined, memory: undefined, dpr: undefined });
    const m = await load(true);
    // 4 assumed cores => balanced, DPR defaults to 1.
    expect(m.getQualityProfile()).toMatchObject({ tier: 'balanced', dpr: 1 });
  });

  it('reports the reduced-motion preference', async () => {
    setMediaQueries({ [REDUCED]: true });
    const m = await load(true);
    expect(m.getQualityProfile().reducedMotion).toBe(true);
  });
});

describe('useQualityProfile', () => {
  it('updates when the reduced-motion preference changes', async () => {
    const m = await load(true);
    const { result } = renderHook(() => m.useQualityProfile());
    expect(result.current.reducedMotion).toBe(false);
    act(() => setMediaQueries({ [REDUCED]: true }));
    expect(result.current.reducedMotion).toBe(true);
  });

  it('updates when crossing the mobile breakpoint', async () => {
    const m = await load(true);
    const { result } = renderHook(() => m.useQualityProfile());
    act(() => setMediaQueries({ [MOBILE]: true }));
    expect(result.current.isMobile).toBe(true);
    expect(result.current.tier).toBe('balanced');
  });

  // Regression for audit A-12: every resize event created a new profile object and
  // re-rendered every 3D component, even when nothing changed (mobile URL bar).
  it('does not re-render on resize when the profile is unchanged', async () => {
    const m = await load(true);
    let renders = 0;
    const { result } = renderHook(() => {
      renders += 1;
      return m.useQualityProfile();
    });
    const first = result.current;
    const before = renders;
    act(() => {
      for (let i = 0; i < 5; i += 1) window.dispatchEvent(new Event('resize'));
    });
    expect(renders).toBe(before);
    expect(result.current).toBe(first);
  });

  it('removes all listeners on unmount', async () => {
    const m = await load(true);
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderHook(() => m.useQualityProfile());
    unmount();
    expect(remove).toHaveBeenCalledWith('resize', expect.any(Function));
  });
});

describe('isSameProfile', () => {
  it('detects equal and different profiles field by field', async () => {
    const m = await load(true);
    const a = m.getQualityProfile();
    expect(m.isSameProfile(a, { ...a })).toBe(true);
    expect(m.isSameProfile(a, { ...a, dpr: a.dpr + 1 })).toBe(false);
  });
});
