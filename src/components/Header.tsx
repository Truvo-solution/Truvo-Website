import { useEffect, useState, type MouseEvent } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Menu, X } from 'lucide-react';
import { BookACallLink } from './BookACallLink';

const navItems = [
  { label: 'Services', href: '#services' },
  { label: 'Work', href: '#work' },
  { label: 'Approach', href: '#approach' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

/**
 * Pin-aware anchor scroll: calculates live document offset so navigation
 * always lands cleanly across sticky runway sections.
 */
export function scrollToSectionHash(href: string) {
  if (!href.startsWith('#')) return;
  const id = href.slice(1);
  if (id === 'top') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.history.pushState(null, '', '#top');
    return;
  }
  const el = document.getElementById(id);
  if (!el) return;
  ScrollTrigger.refresh();
  const rect = el.getBoundingClientRect();
  const targetY = Math.max(0, rect.top + window.scrollY - 82);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: targetY, behavior: reduced ? 'auto' : 'smooth' });
  window.history.pushState(null, '', href);
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeHref, setActiveHref] = useState<string>('');

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen);
    return () => document.body.classList.remove('menu-open');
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

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a
          className="brand-lockup"
          href="#top"
          aria-label="Nexus Lab home"
          onClick={handleAnchorClick('#top')}
        >
          <img src="/assets/nexus-lab-logo-offwhite.png" alt="Nexus Lab" />
        </a>

        <nav
          className={`main-nav ${menuOpen ? 'main-nav--open' : ''}`}
          id="primary-navigation"
          aria-label="Primary navigation"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={activeHref === item.href ? 'nav-link--active' : undefined}
              onClick={handleAnchorClick(item.href)}
            >
              {item.label}
            </a>
          ))}
          <BookACallLink
            variant="startProject"
            href="#contact"
            className="nav-mobile-cta"
            onClick={closeMenu}
            onNavigateHash={scrollToSectionHash}
          />
        </nav>

        <BookACallLink
          variant="startProject"
          size="sm"
          href="#contact"
          className="header-cta"
          onNavigateHash={scrollToSectionHash}
        />

        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      <div className="header-progress" aria-hidden="true">
        <span className="header-progress__bar" style={{ transform: `scaleX(${scrollProgress})` }} />
      </div>
    </header>
  );
}
