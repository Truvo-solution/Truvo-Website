'use client';
import type { CSSProperties } from 'react';
import { TestimonialSection } from '@/features/reviews/presentation/components/TestimonialSection';
import type { Testimonial } from '@/features/reviews/domain/testimonials';
import { useReviewsAnimation } from '@/features/reviews/presentation/hooks/useReviewsAnimation';
import styles from './ReviewsSection.module.css';

export function ReviewsView({
  testimonials: visibleTestimonials,
}: {
  testimonials: Testimonial[];
  showingDemo?: boolean;
}) {
  const { sectionRef, ambientRingRef, gridRunwayRef } = useReviewsAnimation(
    visibleTestimonials.length,
  );
  const revealSteps = Math.max(0, visibleTestimonials.length - 1);

  return (
    <section
      ref={sectionRef}
      className={`reviews-section section-dark section-pad ${styles.section}`}
      id="reviews"
      aria-labelledby="reviews-heading"
    >
      <div ref={ambientRingRef} className="reviews-ambient-ring" aria-hidden="true" />

      <div className="container reviews-stage-inner">
        <header className={`reviews-header ${styles.header}`}>
          <div className="reviews-header__left">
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
            <span className={`reviews-accent-rule ${styles.accentRule}`} aria-hidden="true" />
          </div>

          <div className={`reviews-header__right ${styles.headerRight}`}>
            <p className="reviews-header__description">
              Great marketing is built on strong partnerships. We believe in clear thinking,
              thoughtful collaboration and work that moves businesses forward.
            </p>
          </div>
        </header>

        {/* Render approved reviews (or illustrative dev preview); show editorial message in production when empty */}
        {visibleTestimonials.length > 0 ? (
          <div
            ref={gridRunwayRef}
            className={
              revealSteps > 0
                ? `${styles.gridRunway} ${styles.gridRunwayActive}`
                : styles.gridRunway
            }
            style={{ '--review-steps': revealSteps } as CSSProperties}
          >
            <div className={styles.gridStage}>
              <TestimonialSection testimonials={visibleTestimonials} />
            </div>
          </div>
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
      </div>
    </section>
  );
}
