'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const DESKTOP_SCROLL_PER_CARD_PX = 260;

export function useReviewsAnimation(reviewCount: number) {
  const sectionRef = useRef<HTMLElement>(null);
  const ambientRingRef = useRef<HTMLDivElement>(null);
  const gridStageRef = useRef<HTMLDivElement>(null);

  // Stage 01 (Header + Review 01 entrance) -> Stage 02 (GSAP pinned desktop stage / scrubbed mobile sequence)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    // Shared reversible section entrance choreography (Desktop + Mobile, respects prefers-reduced-motion)
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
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
          .from('.reviews-line-inner', { yPercent: 112, duration: 0.62, stagger: 0.08 })
          .from(
            '.reviews-accent-rule',
            { scaleX: 0, transformOrigin: '0 50%', duration: 0.52, ease: 'power3.out' },
            '-=0.38',
          )
          .from(
            '.reviews-header__right',
            { y: 16, opacity: 0, duration: 0.52, ease: 'power3.out' },
            '-=0.4',
          );

        const firstCard = section.querySelector<HTMLElement>('.testimonial-card');
        const gridEl =
          gridStageRef.current ?? section.querySelector<HTMLElement>('.testimonial-grid');
        if (firstCard && gridEl) {
          gsap.fromTo(
            firstCard,
            { opacity: 0, y: 20, scale: 0.99 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.7,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: gridEl,
                start: 'top 72%',
                toggleActions: 'play none none reverse',
                invalidateOnRefresh: true,
              },
            },
          );
        }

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

    // DESKTOP (>= 1024px) — Pinned ScrollTrigger stage synchronizing Reviews 02..06 directly with scroll progress
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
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

        const sequentialCards = gsap.utils
          .toArray<HTMLElement>('.testimonial-card', section)
          .slice(1);
        const gridStage = gridStageRef.current;
        if (sequentialCards.length > 0 && gridStage) {
          const revealTl = gsap.timeline({
            scrollTrigger: {
              trigger: gridStage,
              pin: gridStage,
              pinSpacing: true,
              anticipatePin: 1,
              start: () => {
                const topOffset = Math.round(
                  Math.min(110, Math.max(94, window.innerHeight * 0.12)),
                );
                return `top ${topOffset}px`;
              },
              end: () => `+=${sequentialCards.length * DESKTOP_SCROLL_PER_CARD_PX}`,
              scrub: 0.35,
              invalidateOnRefresh: true,
            },
          });

          sequentialCards.forEach((card, idx) => {
            revealTl.fromTo(
              card,
              { opacity: 0, y: 24, scale: 0.985 },
              {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 1,
                ease: 'power2.out',
              },
              idx,
            );
          });

          // Brief settle beat with all six reviews fully visible before unpinning into the next section
          revealTl.to({}, { duration: 0.45 });
        }
      }, section);

      const rafId = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });

      return () => {
        window.cancelAnimationFrame(rafId);
        ctx.revert();
      };
    });

    // TABLET (641px–1023px) — Ordered scrubbed sequential reveals without pinning tall stacked layout
    mm.add(
      '(min-width: 641px) and (max-width: 1023px) and (prefers-reduced-motion: no-preference)',
      () => {
        const ctx = gsap.context(() => {
          const sequentialCards = gsap.utils
            .toArray<HTMLElement>('.testimonial-card', section)
            .slice(1);
          sequentialCards.forEach((card, idx) => {
            const isSecondInPair = idx === 1 || idx === 3;
            gsap.fromTo(
              card,
              { opacity: 0, y: 22, scale: 0.985 },
              {
                opacity: 1,
                y: 0,
                scale: 1,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: card,
                  start: isSecondInPair ? 'top 80%' : 'top 90%',
                  end: isSecondInPair ? 'top 60%' : 'top 70%',
                  scrub: 0.35,
                  invalidateOnRefresh: true,
                },
              },
            );
          });
        }, section);

        return () => ctx.revert();
      },
    );

    // MOBILE (<= 640px) — Single-column scrubbed touch-scroll reveals with reverse support
    mm.add('(max-width: 640px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const sequentialCards = gsap.utils
          .toArray<HTMLElement>('.testimonial-card', section)
          .slice(1);
        sequentialCards.forEach((card) => {
          gsap.fromTo(
            card,
            { opacity: 0, y: 22, scale: 0.985 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 90%',
                end: 'top 66%',
                scrub: 0.35,
                invalidateOnRefresh: true,
              },
            },
          );
        });
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [reviewCount]);

  return { sectionRef, ambientRingRef, gridStageRef };
}
