import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Menu, X } from 'lucide-react';
import { BookACallLink } from './BookACallLink';
import { TruvoLogo } from '@/shared/brand/TruvoLogo';
import { getFocusable, trapTabKey } from '@/shared/lib/focusTrap';
import { scrollToSectionHash } from '@/shared/lib/scroll';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';

export const NAV_ITEMS = [
  { label: 'Services', href: '#services' },
  { label: 'Work', href: '#work' },
  { label: 'Approach', href: '#approach' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
] as const;

/** Must match the breakpoint where `.menu-toggle` is shown in styles.css. */
export const MOBILE_NAV_QUERY = '(max-width: 800px)';
const ACTIVE_PROBE_Y = 140;

/** Page regions made inert while the mobile menu is open, so focus and AT stay in the menu. */
function setBackgroundInert(inert: boolean) {
  for (const el of document.querySelectorAll('main, body > footer, .site-footer')) {
    el.toggleAttribute('inert', inert);
  }
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string>('');
  const isMobileNav = useMediaQuery(MOBILE_NAV_QUERY);
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const isOpen = menuOpen && isMobileNav;

  // Scroll progress + active section, at most once per animation frame (audit A-11).
  // The progress bar is written to the DOM directly, so scrolling does not re-render React.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollable <= 0 ? 0 : Math.min(1, Math.max(0, window.scrollY / scrollable));
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${progress})`;

      let current = '';
      for (const item of NAV_ITEMS) {
        const rect = document.getElementById(item.href.slice(1))?.getBoundingClientRect();
        if (rect && rect.top <= ACTIVE_PROBE_Y && rect.bottom > ACTIVE_PROBE_Y) {
          current = item.href;
          break;
        }
      }
      setActiveHref(current);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    update();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  // Open mobile menu: lock scroll, make the page inert, trap focus, close on Escape (audit A-15).
  useEffect(() => {
    document.body.classList.toggle('menu-open', isOpen);
    if (!isOpen) return;
    setBackgroundInert(true);
    const toggle = toggleRef.current;
    getFocusable(navRef.current)[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        toggle?.focus();
        return;
      }
      trapTabKey(event, getFocusable(toggle, navRef.current));
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('menu-open');
      setBackgroundInert(false);
    };
  }, [isOpen]);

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
          aria-label="TRUVO home"
          onClick={handleAnchorClick('#top')}
        >
          <TruvoLogo />
        </a>

        <nav
          ref={navRef}
          className={`main-nav ${isOpen ? 'main-nav--open' : ''}`}
          id="primary-navigation"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={activeHref === item.href ? 'nav-link--active' : undefined}
              aria-current={activeHref === item.href ? 'location' : undefined}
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
          ref={toggleRef}
          className="menu-toggle"
          type="button"
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {isOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      <div className="header-progress" aria-hidden="true">
        <span
          ref={progressRef}
          className="header-progress__bar"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>
    </header>
  );
}
