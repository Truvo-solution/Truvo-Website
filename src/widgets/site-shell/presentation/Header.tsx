'use client';
import { scrollToSectionHash } from '@/shared/lib/browser/navigation';
import { AppConfig } from '@/shared/config/AppConfig';
import { Menu, X } from 'lucide-react';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import { useSiteNavigation } from '@/widgets/site-shell/presentation/hooks/useSiteNavigation';

const navItems = AppConfig.navigation;

export function Header() {
  const {
    menuToggleRef,
    menuOpen,
    setMenuOpen,
    scrollProgress,
    activeHref,
    closeMenu,
    handleAnchorClick,
  } = useSiteNavigation();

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
          ref={menuToggleRef}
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
