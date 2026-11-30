'use client';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import { scrollToSectionHash } from '@/shared/lib/browser/navigation';
import { TestimonialSection } from '@/features/reviews/presentation/components/TestimonialSection';
import type { Testimonial } from '@/features/reviews/domain/testimonials';
import { useReviewsAnimation } from '@/features/reviews/presentation/hooks/useReviewsAnimation';
export function ReviewsView({
  testimonials: visibleTestimonials,
  showingDemo,
}: {
  testimonials: Testimonial[];
  showingDemo: boolean;
}) {
  const { sectionRef, ghostTextRef, ambientRingRef } = useReviewsAnimation(
    visibleTestimonials.length,
  );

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
              Great marketing is built on strong partnerships. We believe in clear thinking,
              thoughtful collaboration and work that moves businesses forward.
            </p>
            <p className="reviews-header__subline">
              A closer look at what working with Nexus Lab should feel like.
            </p>
            {showingDemo && (
              <p className="reviews-demo-notice" role="note">
                <span className="reviews-demo-notice__dot" aria-hidden="true" />
                Illustrative placeholder profiles shown in development preview only — excluded from
                production until client-authorised reviews are approved.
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
              We publish client perspectives only with explicit written permission from the Sri
              Lankan businesses and teams we partner with.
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
