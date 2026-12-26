'use client';
import { AppConfig } from '@/shared/config/AppConfig';
import BezierAnchorType from '@/shared/ui/BezierAnchorType';
import { GetInTouch } from '@/shared/ui/BookACallLink';
import { scrollToSectionHash } from '@/shared/lib/browser/navigation';
import { useFooterAnimation } from '@/widgets/site-shell/presentation/hooks/useFooterAnimation';
import { truvoSignatureMark } from './truvoSignatureMark';

const footerLinks = AppConfig.navigation;

export function Footer({
  year,
  projectsVisible = false,
}: {
  year: number;
  projectsVisible?: boolean;
}) {
  const visibleFooterLinks = footerLinks.filter((link) => projectsVisible || link.href !== '#work');
  const { footerRef } = useFooterAnimation();

  return (
    <footer ref={footerRef} className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand footer-reveal">
            <a
              href="#top"
              aria-label="Truvo home"
              onClick={(e) => {
                e.preventDefault();
                scrollToSectionHash('#top');
              }}
            >
              <img src="/assets/truvo-logo.svg" alt="Truvo" />
            </a>
            <p>
              Strategy. Creativity. Growth.
              <br />A connected marketing partner for ambitious brands.
            </p>
          </div>
          <div className="footer-nav-wrap footer-reveal">
            <p className="footer-label">EXPLORE</p>
            <nav className="footer-nav" aria-label="Footer navigation">
              {visibleFooterLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSectionHash(link.href);
                  }}
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
          <div className="footer-contact-link footer-reveal">
            <p className="footer-contact-link__eyebrow">Have a good one in mind?</p>
            <GetInTouch href="#contact" onNavigateHash={scrollToSectionHash} />
            <div className="footer-contact-links">
              <nav className="footer-social-links" aria-label="Social media">
                <a href="https://www.facebook.com/login/">Facebook</a>
                <a href="https://www.instagram.com/accounts/login/">Instagram</a>
              </nav>
              <a href="mailto:truvosolution@gmail.com">truvosolution@gmail.com</a>
            </div>
          </div>
        </div>

        <section
          className="footer-wordmark-stage footer-reveal"
          aria-label="Interactive Truvo logo and wordmark"
        >
          <div className="footer-wordmark-stage__canvas">
            <BezierAnchorType
              text="TRUVO"
              leadingMark={truvoSignatureMark}
              leadingMarkScale={1.2}
              accentGlyphIndex={1}
              accent="#FA3002"
              font={{ fontFamily: 'Manrope', fontWeight: 800, fontSize: 340, lineHeight: 1.05 }}
              style={{ width: '100%', height: '100%', aspectRatio: 'auto' }}
            />
          </div>
        </section>

        <div className="footer-bottom footer-reveal">
          <span>© {year} Truvo. All rights reserved.</span>
          <span>
            Trust in Every Built <i aria-hidden="true">✳</i>
          </span>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollToSectionHash('#top');
            }}
          >
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
