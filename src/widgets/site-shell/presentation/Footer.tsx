'use client';
import { AppConfig } from '@/shared/config/AppConfig';
import BezierAnchorType from '@/shared/ui/BezierAnchorType';
import { GetInTouch } from '@/shared/ui/BookACallLink';
import { scrollToSectionHash } from '@/shared/lib/browser/navigation';
import { useFooterAnimation } from '@/widgets/site-shell/presentation/hooks/useFooterAnimation';

const footerLinks = AppConfig.navigation;

export function Footer({ year }: { year: number }) {
  const { footerRef } = useFooterAnimation();

  return (
    <footer ref={footerRef} className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand footer-reveal">
            <a
              href="#top"
              aria-label="Nexus Lab home"
              onClick={(e) => {
                e.preventDefault();
                scrollToSectionHash('#top');
              }}
            >
              <img src="/assets/nexus-lab-logo-offwhite.png" alt="Nexus Lab" />
            </a>
            <p>
              Strategy. Creativity. Growth.
              <br />A connected marketing partner for ambitious brands.
            </p>
          </div>
          <div className="footer-nav-wrap footer-reveal">
            <p className="footer-label">EXPLORE</p>
            <nav className="footer-nav" aria-label="Footer navigation">
              {footerLinks.map((link) => (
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
          </div>
        </div>

        <section
          className="footer-wordmark-stage footer-reveal"
          aria-label="Interactive NexusLab Bezier typography"
        >
          <div className="footer-wordmark-stage__bar">
            <span>NEXUS LAB · INTERACTIVE SIGNATURE</span>
            <span>DRAG ANY ANCHOR NODE</span>
          </div>
          <div className="footer-wordmark-stage__canvas">
            <BezierAnchorType
              text="NexusLab"
              accent="#FA3002"
              font={{ fontFamily: 'Manrope', fontWeight: 800, fontSize: 280, lineHeight: 1.05 }}
              style={{ width: '100%', height: '100%', aspectRatio: 'auto' }}
            />
          </div>
        </section>

        <div className="footer-bottom footer-reveal">
          <span>© {year} Nexus Lab. All rights reserved.</span>
          <span>
            MADE TO MOVE BRANDS FORWARD <i aria-hidden="true">✳</i>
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
