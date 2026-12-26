'use client';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import { useSiteNavigation } from '@/widgets/site-shell/presentation/hooks/useSiteNavigation';

export function Header({ projectsVisible = false }: { projectsVisible?: boolean }) {
  const {
    navItems,
    menuToggleRef,
    menuOpen,
    setMenuOpen,
    scrollProgress,
    activeHref,
    closeMenu,
    navigateToHash,
    handleAnchorClick,
  } = useSiteNavigation(projectsVisible);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a
          className="brand-lockup"
          href="#top"
          aria-label="TRUVO home"
          onClick={handleAnchorClick('#top')}
        >
          <img src="/assets/truvo-logo.svg" alt="TRUVO" />
        </a>

        <nav
          className={`main-nav ${menuOpen ? 'main-nav--open' : ''}`}
          id="primary-navigation"
          aria-label="Primary navigation"
        >
          {navItems.map((item) =>
            item.href.startsWith('/') ? (
              <Link
                key={item.href}
                href={item.href}
                className={activeHref === item.href ? 'nav-link--active' : undefined}
                onClick={closeMenu}
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.href}
                href={item.href}
                className={activeHref === item.href ? 'nav-link--active' : undefined}
                onClick={handleAnchorClick(item.href)}
              >
                {item.label}
              </a>
            ),
          )}
          <BookACallLink
            variant="startProject"
            href="#contact"
            className="nav-mobile-cta"
            onClick={closeMenu}
            onNavigateHash={navigateToHash}
          />
        </nav>

        <BookACallLink
          variant="startProject"
          size="sm"
          href="#contact"
          className="header-cta"
          onNavigateHash={navigateToHash}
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
