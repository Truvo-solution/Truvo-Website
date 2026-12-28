'use client';
import Link from 'next/link';
import { Facebook, Instagram, Linkedin } from 'lucide-react';
import { AppConfig } from '@/shared/config/AppConfig';
import BezierAnchorType from '@/shared/ui/BezierAnchorType';
import { GetInTouch } from '@/shared/ui/BookACallLink';
import { useFooterAnimation } from '@/widgets/site-shell/presentation/hooks/useFooterAnimation';
import { useSectionNavigation } from '@/widgets/site-shell/presentation/hooks/useSectionNavigation';
import { truvoSignatureMark } from './truvoSignatureMark';

const footerLinks = AppConfig.navigation;
const socialIcons = { Facebook, Instagram, LinkedIn: Linkedin };

export interface FooterContentProps {
  year: number;
  serviceLinks: ReadonlyArray<{ label: string; href: string }>;
}

export function FooterContent({ year, serviceLinks }: FooterContentProps) {
  const { footerRef } = useFooterAnimation();
  const { sectionHref, navigateToHash } = useSectionNavigation();
  const { city, country } = AppConfig.location;

  return (
    <footer ref={footerRef} className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand footer-reveal">
            <a
              href={sectionHref('#top')}
              aria-label="Truvo home"
              onClick={(e) => {
                e.preventDefault();
                navigateToHash('#top');
              }}
            >
              <img src="/assets/truvo-logo.svg" alt="Truvo" />
            </a>
            <p>
              Software, automation and websites
              <br />
              that make your business run smoother.
              <br />
              {city}, {country}
            </p>
          </div>
          <div className="footer-nav-wrap footer-reveal">
            <p className="footer-label">EXPLORE</p>
            <nav className="footer-nav" aria-label="Footer navigation">
              {footerLinks.map((link) => (
                <a
                  key={link.href}
                  href={sectionHref(link.href)}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToHash(link.href);
                  }}
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
          <div className="footer-nav-wrap footer-reveal">
            <p className="footer-label">SERVICES</p>
            <nav className="footer-nav footer-nav--services" aria-label="Services">
              {serviceLinks.map(({ label, href }) => (
                <Link key={href} href={href} prefetch={false}>
                  {label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="footer-contact-link footer-reveal">
            <p className="footer-contact-link__eyebrow">Have a good one in mind?</p>
            <GetInTouch href="#contact" onNavigateHash={navigateToHash} />
            <div className="footer-contact-links">
              <a href={`mailto:${AppConfig.email}`}>{AppConfig.email}</a>
              <ul className="footer-social-links" aria-label="Social media">
                {AppConfig.socialProfiles.map(({ label, href }) => {
                  const Icon = socialIcons[label];
                  return (
                    <li key={label}>
                      <a href={href} aria-label={label} target="_blank" rel="noopener noreferrer">
                        <Icon size={20} aria-hidden="true" />
                      </a>
                    </li>
                  );
                })}
              </ul>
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
          <span>
            © {year} {AppConfig.businessName}. All rights reserved.
          </span>
          <span>
            Trust in Every Build <i aria-hidden="true">✳</i>
          </span>
          <nav className="footer-legal" aria-label="Legal" data-festive-clear="">
            <Link href="/privacy-policy" prefetch={false}>
              Privacy Policy
            </Link>
            <Link href="/terms-and-conditions" prefetch={false}>
              Terms and Conditions
            </Link>
          </nav>
          <a
            href={sectionHref('#top')}
            onClick={(e) => {
              e.preventDefault();
              navigateToHash('#top');
            }}
          >
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
