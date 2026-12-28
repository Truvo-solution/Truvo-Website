'use client';
import { AppConfig } from '@/shared/config/AppConfig';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { triggerOpenBookingFlow } from '@/shared/lib/browser/navigation';
import { useSectionNavigation } from './useSectionNavigation';

const baseNavItems = AppConfig.navigation.filter(({ href }) => href !== '#approach');
const aboutIndex = baseNavItems.findIndex(({ href }) => href === '#about');
const navItems = [
  ...baseNavItems.slice(0, aboutIndex + 1),
  { label: 'Blog', href: '/blog' } as const,
  ...baseNavItems.slice(aboutIndex + 1),
];

export function useSiteNavigation() {
  const { pathname, navigateToHash } = useSectionNavigation();
  const router = useRouter();
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeHref, setActiveHref] = useState<string>('');

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen);
    const handleKey = (event: KeyboardEvent) => {
      if (menuOpen && event.key === 'Escape') {
        setMenuOpen(false);
        menuToggleRef.current?.focus();
      }
    };
    const desktopMedia = window.matchMedia('(min-width: 801px)');
    const handleViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };
    desktopMedia.addEventListener('change', handleViewportChange);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.classList.remove('menu-open');
      desktopMedia.removeEventListener('change', handleViewportChange);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    const updateScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(
        scrollable <= 0 ? 0 : Math.min(1, Math.max(0, window.scrollY / scrollable)),
      );

      if (pathname !== '/') {
        if (pathname.startsWith('/blog')) setActiveHref('/blog');
        else setActiveHref(pathname.startsWith('/services') ? '#services' : '');
        return;
      }

      let current = '';
      const probeY = 140;
      for (const item of navItems) {
        if (!item.href.startsWith('#')) continue;
        const el = document.getElementById(item.href.slice(1));
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          current = item.href;
          break;
        }
      }
      setActiveHref(current);
    };
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    updateScroll();
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, [pathname]);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const openBookingFlow = useCallback(() => {
    closeMenu();
    if (pathname === '/') {
      triggerOpenBookingFlow(false);
      return;
    }
    triggerOpenBookingFlow(true);
    router.push('/#contact');
  }, [closeMenu, pathname, router]);

  const handleAnchorClick = (href: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    closeMenu();
    navigateToHash(href);
  };

  return {
    navItems,
    menuToggleRef,
    menuOpen,
    setMenuOpen,
    scrollProgress,
    activeHref,
    closeMenu,
    navigateToHash,
    openBookingFlow,
    handleAnchorClick,
  };
}
