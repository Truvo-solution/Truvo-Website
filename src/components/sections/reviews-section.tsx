import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BookACallLink } from '@/components/BookACallLink';
import { scrollToSectionHash } from '@/components/Header';
import { TestimonialSection } from '@/components/ui/testimonial-section-1';
import { getVisibleTestimonials, type Testimonial } from '@/data/testimonials';

gsap.registerPlugin(ScrollTrigger);

export interface ReviewsSectionProps {
  /** Optional override for reviews; defaults to visible entries from src/data/testimonials.ts. */
  testimonials?: Testimonial[];
}

export function ReviewsSection({ testimonials }: ReviewsSectionProps = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const ghostTextRef = useRef<HTMLDivElement>(null);
  const ambientRingRef = useRef<HTMLDivElement>(null);

  const { items: visibleTestimonials, showingDemo } = getVisibleTestimonials(testimonials);

  // Reuse the established Nexus Lab GSAP + ScrollTrigger architecture:
  // Stage 01 (Entrance) -> Stage 02 (Staggered Card / Statement Reveal) -> Stage 03 (Focus + Parallax) -> Stage 04 (Exit)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    // Shared reversible section entrance choreography (Desktop + Mobile, respects prefers-reduced-motion)
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // STAGE 01 — Section Entrance (eyebrow -> masked line-by-line heading -> orange accent rule -> supporting copy)
        const introTl = gsap.timeline({
          defaults: { ease: 'power4.out' },
          scrollTrigger: {
            trigger: '.reviews-header',
            start: 'top 84%',
            toggleActions: 'play none none reverse',
            invalidateOnRefresh: true,
          },
        });

        introTl
          .from('.reviews-eyebrow', { y: 18, opacity: 0, duration: 0.62, ease: 'power3.out' })
          .from(
            '.reviews-line-inner',
            { yPercent: 112, duration: 0.88, stagger: 0.12 },
            '-=0.38',
          )
          .from(
            '.reviews-accent-rule',
            { scaleX: 0, transformOrigin: '0 50%', duration: 0.72, ease: 'power3.out' },
            '-=0.48',
          )
          .from(
            '.reviews-header__right',
            { y: 22, opacity: 0, duration: 0.68, ease: 'power3.out' },
            '-=0.52',
          );

        // Closing CTA reveal (reversible on scroll-back)
        gsap.from('.reviews-closing', {
          y: 22,
          opacity: 0,
          duration: 0.68,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.reviews-closing',
            start: 'top 90%',
            toggleActions: 'play none none reverse',
            invalidateOnRefresh: true,
          },
        });

        // Empty-state architectural partnership statement reveal when zero approved reviews exist
        const emptyStatement = section.querySelector<HTMLElement>('.reviews-empty-statement');
        if (emptyStatement) {
          gsap.fromTo(
            emptyStatement,
            { y: 26, opacity: 0, filter: 'blur(4px)' },
            {
              y: 0,
              opacity: 1,
              filter: 'blur(0px)',
              duration: 0.78,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: emptyStatement,
                start: 'top 86%',
                toggleActions: 'play none none reverse',
                invalidateOnRefresh: true,
              },
            },
          );
        }
      }, section);

      return () => ctx.revert();
    });

    // DESKTOP (>= 1024px) — Stage 02 staggered card reveal, Stage 03 scroll-linked focus & parallax, Stage 04 smooth exit
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // Decorative background parallax matching About / Contact scroll language
        if (ambientRingRef.current) {
          gsap.fromTo(
            ambientRingRef.current,
            { scale: 0.86, y: 42, opacity: 0.35 },
            {
              scale: 1.14,
              y: -42,
              opacity: 0.9,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.75,
                invalidateOnRefresh: true,
              },
            },
          );
        }

        if (ghostTextRef.current) {
          gsap.fromTo(
            ghostTextRef.current,
            { xPercent: -5, yPercent: 14 },
            {
              xPercent: 6,
              yPercent: -14,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.8,
                invalidateOnRefresh: true,
              },
            },
          );
        }

        // STAGE 02 & STAGE 03 — Featured card leads staggered reveal + scroll-driven focus emphasis
        const cards = gsap.utils.toArray<HTMLElement>('.testimonial-card', section);
        if (cards.length > 0) {
          gsap.fromTo(
            cards,
            { y: 28, opacity: 0, filter: 'blur(4px)' },
            {
              y: 0,
              opacity: 1,
              filter: 'blur(0px)',
              duration: 0.72,
              stagger: 0.1,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: '.testimonial-grid',
                start: 'top 84%',
                toggleActions: 'play none none reverse',
                invalidateOnRefresh: true,
              },
            },
          );

          cards.forEach((card) => {
            ScrollTrigger.create({
              trigger: card,
              start: 'top 66%',
              end: 'bottom 34%',
              toggleClass: { targets: card, className: 'testimonial-card--in-focus' },
              invalidateOnRefresh: true,
            });
          });
        }

        // STAGE 04 — Subtle restrained scroll exit into About (zero overlap, zero blank frames)
        gsap.to('.reviews-stage-inner', {
          y: -18,
          opacity: 0.88,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'bottom 68%',
            end: 'bottom top',
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        });
      }, section);

      return () => ctx.revert();
    });

    // MOBILE & TABLET (<= 1023px) — Lightweight sequential touch-scroll reveals (no hover dependency, no pinning)
    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const cards = gsap.utils.toArray<HTMLElement>('.testimonial-card', section);
        cards.forEach((card) => {
          gsap.fromTo(
            card,
            { y: 22, opacity: 0.35 },
            {
              y: 0,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                start: 'top 92%',
                end: 'top 58%',
                scrub: 0.45,
                invalidateOnRefresh: true,
              },
            },
          );
        });
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [visibleTestimonials.length]);

  return (
    <section
      ref={sectionRef}
      className="reviews-section section-dark section-pad"
      id="reviews"
      aria-labelledby="reviews-heading"
    >
      <div ref={ambientRingRef} className="reviews-ambient-ring" aria-hidden="true" />
      <div ref={ghostTextRef} className="reviews-ghost-type" aria-hidden="true">
        PARTNERSHIPS
      </div>

      <div className="container reviews-stage-inner">
        <header className="reviews-header">
          <div className="reviews-header__left">
            <p className="eyebrow reviews-eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              CLIENT REVIEWS / THE EXPERIENCE
            </p>

            <h2 id="reviews-heading" className="reviews-heading">
              <span className="line-mask">
                <span className="reviews-line-inner">Good work.</span>
              </span>
              <span className="line-mask">
                <span className="reviews-line-inner">
                  Better <em>partnerships.</em>
                </span>
              </span>
            </h2>
            <span className="reviews-accent-rule" aria-hidden="true" />
          </div>

          <div className="reviews-header__right">
            <p className="reviews-header__description">
              Great marketing is built on strong partnerships. We believe in clear thinking, thoughtful collaboration and work that moves businesses forward.
            </p>
            <p className="reviews-header__subline">
              A closer look at what working with Nexus Lab should feel like.
            </p>
            {showingDemo && (
              <p className="reviews-demo-notice" role="note">
                <span className="reviews-demo-notice__dot" aria-hidden="true" />
                Illustrative placeholder profiles shown in development preview only — excluded from production until client-authorised reviews are approved.
              </p>
            )}
          </div>
        </header>

        {/* Render approved reviews (or illustrative dev preview); show editorial message in production when empty */}
        {visibleTestimonials.length > 0 ? (
          <TestimonialSection testimonials={visibleTestimonials} />
        ) : (
          <div className="reviews-empty-statement">
            <span className="reviews-empty-statement__label">AUTHENTIC PARTNERSHIPS</span>
            <p className="reviews-empty-statement__quote">
              Every partnership starts with a conversation. Let&apos;s make the next one count.
            </p>
            <p className="reviews-empty-statement__sub">
              We publish client perspectives only with explicit written permission from the Sri Lankan businesses and teams we partner with.
            </p>
          </div>
        )}

        <div className="reviews-closing">
          <p className="reviews-closing__prompt">Let&apos;s build something worth talking about.</p>
          <BookACallLink
            variant="startProject"
            href="#contact"
            onNavigateHash={scrollToSectionHash}
          />
        </div>
      </div>
    </section>
  );
}

export default ReviewsSection;
