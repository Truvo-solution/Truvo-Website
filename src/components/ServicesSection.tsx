import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { Mark, MarkerText } from '@/components/kokonutui/marker-text';
import { BookACallLink } from './BookACallLink';
import { scrollToSectionHash } from '@/shared/lib/scroll';
import { TiltSurface } from './TiltSurface';
import type { Service } from '@/content/schemas';
import { ICONS } from '@/shared/icons';

gsap.registerPlugin(ScrollTrigger);

export interface ServicesSectionProps {
  services: Service[];
}

const pad = (n: number) => String(n).padStart(2, '0');

export function ServicesSection({ services }: ServicesSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [headingRevealed, setHeadingRevealed] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  // Subtle viewport entrance for the WHAT WE DO headline & supporting copy
  // without interfering with MarkerText's own IntersectionObserver stroke drawing.
  useEffect(() => {
    const el = headingRef.current;
    if (!el || headingRevealed) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setHeadingRevealed(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [headingRevealed]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const cards = gsap.utils.toArray<HTMLElement>('.service-stack-item', section);
      if (!cards.length) return;

      // Track overall progress through the 4 stacked services
      ScrollTrigger.create({
        trigger: '.services-stack-column',
        start: 'top 60%',
        end: 'bottom 75%',
        scrub: true,
        onUpdate: (self) => {
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleY(${self.progress.toFixed(4)})`;
          }
          const idx = Math.min(cards.length - 1, Math.floor(self.progress * cards.length));
          setActiveIndex(idx);
        },
      });

      // Layered 3D depth stacking: each new card enters with 3D perspective while previous cards recede cleanly
      cards.forEach((card, i) => {
        gsap.fromTo(
          card,
          { rotateX: 6, y: 34, transformPerspective: 1100 },
          {
            rotateX: 0,
            y: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              start: 'top 92%',
              end: 'top 42%',
              scrub: 0.5,
            },
          },
        );

        const nextCard = cards[i + 1];
        if (nextCard) {
          gsap.to(card, {
            scale: 0.93 - (cards.length - 2 - i) * 0.015,
            filter: 'brightness(0.58)',
            ease: 'none',
            scrollTrigger: {
              trigger: nextCard,
              start: 'top 78%',
              end: 'top 22%',
              scrub: 0.5,
            },
          });
        }
      });
    });

    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      const cards = gsap.utils.toArray<HTMLElement>('.service-stack-item', section);
      cards.forEach((card) => {
        gsap.from(card, {
          y: 28,
          opacity: 0,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: card,
            start: 'top 86%',
            once: true,
          },
        });
      });
    });

    return () => mm.revert();
  }, []);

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
                    key={s.id}
                    className={`services-rail__item ${activeIndex === idx ? 'services-rail__item--active' : ''}`}
                  >
                    <i>{pad(idx + 1)}</i> {s.title}
                  </span>
                ))}
              </div>
            </div>

            <div className="services-footnote services-footnote--sticky">
              <span>
                {pad(activeIndex + 1)} — {pad(services.length)}
              </span>
              <span>BUILT TO WORK TOGETHER, NOT IN SILOS.</span>
            </div>
          </div>

          {/* Right 3D Layered Sticky Card Stack */}
          <div className="services-stack-column">
            {services.map((service, index) => {
              const Icon = ICONS[service.icon];
              const isActive = activeIndex === index;
              return (
                <div
                  key={service.id}
                  className={`service-stack-item ${isActive ? 'service-stack-item--active' : ''}`}
                  style={{ '--stack-index': index } as React.CSSProperties}
                >
                  <TiltSurface className="service-stack-tilt" maxTilt={4.5}>
                    <article className="service-card service-card--layered">
                      <div className="service-card__top">
                        <span className="service-card__number">
                          {pad(index + 1)} / {pad(services.length)}
                        </span>
                        <span className="service-card__icon">
                          <Icon size={22} strokeWidth={1.7} />
                        </span>
                      </div>
                      <h3>{service.title}</h3>
                      <p className="service-card__lead">{service.description}</p>
                      <p className="service-card__detail">{service.detail}</p>
                      <div className="service-card__bottom">
                        <div className="tag-list">
                          {service.pillars.map((tag) => (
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
