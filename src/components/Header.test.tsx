import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetMediaQueries, setMediaQueries } from '@tests/setup/vitest.setup';
import { Header, MOBILE_NAV_QUERY, NAV_ITEMS } from './Header';

function renderPage() {
  return render(
    <>
      <Header />
      <main>
        {NAV_ITEMS.map((item) => (
          <section key={item.href} id={item.href.slice(1)}>
            <button type="button">{item.label} content</button>
          </section>
        ))}
      </main>
    </>,
  );
}

const toggle = () => screen.getByRole('button', { name: /navigation menu/i });

beforeEach(() => {
  resetMediaQueries();
  setMediaQueries({ [MOBILE_NAV_QUERY]: true });
});
afterEach(() => {
  document.body.className = '';
});

describe('Header', () => {
  it('renders the TRUVO home link and every primary section link', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'TRUVO home' })).toHaveAttribute('href', '#top');
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    for (const item of NAV_ITEMS) {
      expect(nav).toContainElement(screen.getByRole('link', { name: item.label }));
    }
  });

  it('opens the mobile menu, moves focus into it and makes the page inert', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(toggle());
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    expect(toggle()).toHaveAccessibleName('Close navigation menu');
    expect(document.body).toHaveClass('menu-open');
    expect(screen.getByRole('link', { name: 'Services' })).toHaveFocus();
    expect(document.querySelector('main')).toHaveAttribute('inert');
  });

  // Regression for audit A-15: no Escape-to-close and no focus trap.
  it('closes on Escape and returns focus to the toggle', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(toggle());
    await user.keyboard('{Escape}');
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(toggle()).toHaveFocus();
    expect(document.body).not.toHaveClass('menu-open');
    expect(document.querySelector('main')).not.toHaveAttribute('inert');
  });

  it('keeps Tab focus cycling inside the open menu', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(toggle());
    // Shift+Tab from the first link goes to the toggle, then wraps to the last menu item,
    // never to the logo link that sits between them in the DOM.
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(toggle()).toHaveFocus();
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    expect(nav.contains(document.activeElement)).toBe(true);
    await user.keyboard('{Tab}');
    expect(toggle()).toHaveFocus();
    await user.keyboard('{Tab}');
    expect(screen.getByRole('link', { name: 'Services' })).toHaveFocus();
    expect(screen.getByRole('link', { name: 'TRUVO home' })).not.toHaveFocus();
  });

  it('closes after choosing a link', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(toggle());
    await user.click(screen.getByRole('link', { name: 'Work' }));
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(window.location.hash).toBe('#work');
  });

  it('treats the menu as closed on desktop widths', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(toggle());
    act(() => setMediaQueries({ [MOBILE_NAV_QUERY]: false }));
    expect(document.body).not.toHaveClass('menu-open');
    expect(document.querySelector('main')).not.toHaveAttribute('inert');
  });

  // Regression for audit A-11: scroll handling is batched per animation frame.
  it('updates scroll progress at most once per animation frame', () => {
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
    renderPage();
    for (let i = 0; i < 10; i += 1) window.dispatchEvent(new Event('scroll'));
    expect(raf).toHaveBeenCalledTimes(1);
  });
});
