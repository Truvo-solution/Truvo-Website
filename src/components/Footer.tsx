import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import BezierAnchorType from './BezierAnchorType';
import { TruvoLogo } from '@/shared/brand/TruvoLogo';
import type { Site } from '@/content/schemas';
import { GetInTouch } from './BookACallLink';
import { scrollToSectionHash } from '@/shared/lib/scroll';

gsap.registerPlugin(ScrollTrigger);

const footerLinks = [
  { label: 'Services', href: '#services' },
  { label: 'Work', href: '#work' },
  { label: 'Approach', href: '#approach' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

export interface FooterProps {
  site: Site;
}

export function Footer({ site }: FooterProps) {
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.from('.footer-reveal', {
        y: 26,
        opacity: 0,
        duration: 0.72,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: footer,
          start: 'top 86%',
          once: true,
        },
      });
    }, footer);

    return () => ctx.revert();
  }, []);

  return (
    <footer ref={footerRef} className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand footer-reveal">
            <a
              href="#top"
              aria-label="TRUVO home"
              onClick={(e) => {
                e.preventDefault();
                scrollToSectionHash('#top');
              }}
            >
              <TruvoLogo />
            </a>
            <p>
              {site.brandLine && (
                <>
                  {site.brandLine}
                  <br />
                </>
              )}
              A connected marketing partner for businesses ready to move forward.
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
          aria-label="Interactive TRUVO Bezier typography"
        >
          <div className="footer-wordmark-stage__bar">
            <span>TRUVO · INTERACTIVE SIGNATURE</span>
            <span>DRAG ANY ANCHOR NODE</span>
          </div>
          <div className="footer-wordmark-stage__canvas">
            <BezierAnchorType
              text="TRUVO"
              accent="#FA3002"
              font={{
                fontFamily: 'Manrope Variable',
                fontWeight: 800,
                fontSize: 280,
                lineHeight: 1.05,
              }}
              style={{ width: '100%', height: '100%', aspectRatio: 'auto' }}
            />
          </div>
        </section>

        <div className="footer-bottom footer-reveal">
          <span>
            © {new Date().getFullYear()}{' '}
            {site.legalName ? `${site.legalName}, trading as TRUVO` : 'TRUVO'}. All rights reserved.
          </span>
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
