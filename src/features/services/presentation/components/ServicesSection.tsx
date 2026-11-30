'use client';
import { ArrowUpRight } from 'lucide-react';
import { Mark, MarkerText } from '@/shared/ui/marker-text/marker-text';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import { scrollToSectionHash } from '@/shared/lib/browser/navigation';
import { TiltSurface } from '@/shared/ui/TiltSurface';
import { services } from '@/features/services/domain/services';
import { serviceIcons } from '@/features/services/presentation/icons';
import { useServicesAnimation } from '@/features/services/presentation/hooks/useServicesAnimation';
export function ServicesSection() {
  const { sectionRef, headingRef, progressBarRef, activeIndex, headingRevealed } =
    useServicesAnimation();

  return (
    <section
      ref={sectionRef}
      className="services-section services-section--sticky section-dark section-pad"
      id="services"
    >
      <div className="container">
        <div className="services-sticky-layout">
          {/* Left Sticky Column */}
          <div className="services-sticky-left">
            <div
              ref={headingRef}
              className={`section-heading section-heading--light section-heading--left services-heading-reveal ${headingRevealed ? 'services-heading-reveal--visible' : ''}`}
            >
              <p className="eyebrow">
                <span className="eyebrow__mark" aria-hidden="true" />
                WHAT WE DO
              </p>

              <MarkerText as="h2" gap={220} className="services-marker-heading">
                <span className="services-marker-line services-marker-line--one">
                  <Mark type="underline" color="#FA3002" strokeWidth={3.4}>
                    Full-funnel thinking.
                  </Mark>
                </span>
                <span className="services-marker-line services-marker-line--two">
                  <Mark type="underline" color="#FA3002" strokeWidth={3.4}>
                    Focused execution.
                  </Mark>
                </span>
              </MarkerText>

              <p className="section-heading__description services-supporting-copy">
                The right strategy sets the direction. The right creative makes people care. The
                right channels help turn that attention into action.
              </p>
            </div>

            <p
              className={`services-intro__aside services-supporting-aside ${headingRevealed ? 'services-supporting-aside--visible' : ''}`}
            >
              A connected set of capabilities, shaped around what your business needs next.
            </p>

            <div className="services-cta-wrap">
              <BookACallLink
                variant="sendEnquiry"
                size="sm"
                href="#contact"
                onNavigateHash={scrollToSectionHash}
              />
            </div>

            {/* Live vertical scroll progress telemetry */}
            <div className="services-rail" aria-hidden="true">
              <div className="services-rail__track">
                <span ref={progressBarRef} className="services-rail__fill" />
              </div>
              <div className="services-rail__labels">
                {services.map((s, idx) => (
                  <span
                    key={s.number}
                    className={`services-rail__item ${activeIndex === idx ? 'services-rail__item--active' : ''}`}
                  >
                    <i>{s.number}</i> {s.title}
                  </span>
                ))}
              </div>
            </div>

            <div className="services-footnote services-footnote--sticky">
              <span>
                0{activeIndex + 1} — 0{services.length}
              </span>
              <span>BUILT TO WORK TOGETHER, NOT IN SILOS.</span>
            </div>
          </div>

          {/* Right 3D Layered Sticky Card Stack */}
          <div className="services-stack-column">
            {services.map((service, index) => {
              const Icon = serviceIcons[service.number];
              const isActive = activeIndex === index;
              return (
                <div
                  key={service.number}
                  className={`service-stack-item ${isActive ? 'service-stack-item--active' : ''}`}
                  style={{ '--stack-index': index } as React.CSSProperties}
                >
                  <TiltSurface className="service-stack-tilt" maxTilt={4.5}>
                    <article className="service-card service-card--layered">
                      <div className="service-card__top">
                        <span className="service-card__number">{service.number} / 04</span>
                        <span className="service-card__icon">
                          <Icon size={22} strokeWidth={1.7} />
                        </span>
                      </div>
                      <h3>{service.title}</h3>
                      <p className="service-card__lead">{service.description}</p>
                      <p className="service-card__detail">{service.detail}</p>
                      <div className="service-card__bottom">
                        <div className="tag-list">
                          {service.tags.map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>
                        <a
                          className="icon-link"
                          href="#contact"
                          aria-label={`Enquire about ${service.title}`}
                        >
                          <ArrowUpRight size={19} />
                        </a>
                      </div>
                    </article>
                  </TiltSurface>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
