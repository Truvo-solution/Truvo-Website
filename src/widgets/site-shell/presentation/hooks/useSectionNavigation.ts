import { useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { scrollToSectionHash } from '@/shared/lib/browser/navigation';

/** Homepage sections scroll in place; from any other page the same link opens the homepage. */
export function useSectionNavigation() {
  const pathname = usePathname();
  const router = useRouter();

  const sectionHref = useCallback(
    (hash: string) => {
      if (pathname === '/') return hash;
      return hash === '#top' ? '/' : `/${hash}`;
    },
    [pathname],
  );

  const navigateToHash = useCallback(
    (hash: string) => {
      if (pathname === '/') scrollToSectionHash(hash);
      else router.push(sectionHref(hash));
    },
    [pathname, router, sectionHref],
  );

  return { pathname, sectionHref, navigateToHash };
}
