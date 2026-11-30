import { ArrowUpRight } from 'lucide-react';
import { AppConfig } from '@/shared/config/AppConfig';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { ContactForm } from '@/features/contact/presentation/components/ContactForm';
export function ContactSection() {
  return (
    <>
      {/* SECTION 08 — CONTACT */}
      <section className="contact-section section-dark section-pad" id="contact">
        <div className="contact-ambient-ring" aria-hidden="true" />
        <div className="container contact-layout">
          <div className="contact-copy contact-copy--sticky">
            <SectionHeading
              eyebrow="LET'S CONNECT"
              title="Tell us what you're working towards."
              description="A new brand, a campaign that needs a sharper edge, or a marketing system ready to scale—we'd love to hear about it."
              light
            />
            <div className="contact-aside">
              <span className="contact-aside__label">GOOD CONVERSATIONS START WITH</span>
              <div>
                <span>01</span> A clear ambition
              </div>
              <div>
                <span>02</span> An open mind
              </div>
              <div>
                <span>03</span> A willingness to move
              </div>
            </div>
            <div className="contact-cta-row">
              <span className="contact-aside__label">PREFER DIRECT EMAIL?</span>
              <BookACallLink
                variant="emailUs"
                size="sm"
                href={`mailto:${AppConfig.email}`}
                ariaLabel="Email Nexus Lab directly"
              />
            </div>
          </div>
          <div className="contact-form-wrap">
            <div className="contact-form-heading">
              <span>START A PROJECT</span>
              <span>
                WE'LL TAKE IT FROM HERE <ArrowUpRight size={14} />
              </span>
            </div>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
