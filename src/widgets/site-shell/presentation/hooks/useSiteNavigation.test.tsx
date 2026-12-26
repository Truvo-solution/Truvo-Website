import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, renderHook } from '@testing-library/react';
import { useSiteNavigation } from './useSiteNavigation';
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn() }),
}));
afterEach(cleanup);
it('removes and restores project navigation with a stable server-provided visibility flag', () => {
  const { result, rerender } = renderHook(({ visible }) => useSiteNavigation(visible), {
    initialProps: { visible: false },
  });
  expect(result.current.navItems.some((link) => link.href === '#work')).toBe(false);
  expect(result.current.navItems.some((link) => link.href === '#contact')).toBe(true);
  rerender({ visible: true });
  expect(result.current.navItems.some((link) => link.href === '#work')).toBe(true);
  rerender({ visible: false });
  expect(result.current.navItems.some((link) => link.href === '#work')).toBe(false);
});
