'use client';
import { AppConfig } from '@/shared/config/AppConfig';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { scrollToSectionHash } from '@/shared/lib/browser/navigation';
const navItems = AppConfig.navigation.filter(({ href }) => href !== '#approach');
export function useSiteNavigation() {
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
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.classList.remove('menu-open');
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    const updateScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(
        scrollable <= 0 ? 0 : Math.min(1, Math.max(0, window.scrollY / scrollable)),
      );

      let current = '';
      const probeY = 140;
      for (const item of navItems) {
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
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const handleAnchorClick = (href: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    closeMenu();
    scrollToSectionHash(href);
  };

  return {
    navItems,
    menuToggleRef,
    menuOpen,
    setMenuOpen,
    scrollProgress,
    activeHref,
    closeMenu,
    handleAnchorClick,
  };
}
