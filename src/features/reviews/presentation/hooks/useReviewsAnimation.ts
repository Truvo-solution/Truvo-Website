'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const CARD_REVEAL_DURATION = 0.7;
const DESKTOP_SCROLL_STEP_PX = 135;
const MOBILE_SCROLL_STEP_PX = 105;
const REVERSE_SCROLL_STEP_PX = 130;

export function useReviewsAnimation(reviewCount: number) {
  const sectionRef = useRef<HTMLElement>(null);
  const ambientRingRef = useRef<HTMLDivElement>(null);
  const gridRunwayRef = useRef<HTMLDivElement>(null);

  // Reuse the established GSAP + ScrollTrigger architecture:
  // Stage 01 (Header + Review 01 entrance) -> Stage 02 (Distance-accumulated 700ms sequential reveals for 02..06)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();
    let firstCardRevealed = false;
    let firstCardAnimating = false;
    let onFirstCardReady: (() => void) | null = null;

    // Shared reversible section entrance choreography (Desktop + Mobile, respects prefers-reduced-motion)
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // STAGE 01 — Section Entrance (heading -> orange accent rule -> description -> Review 01)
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
        if (firstCard) {
          introTl.fromTo(
            firstCard,
            { opacity: 0, y: 20, scale: 0.99 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: CARD_REVEAL_DURATION,
              ease: 'power3.out',
              onStart: () => {
                firstCardAnimating = true;
                firstCardRevealed = false;
              },
              onComplete: () => {
                firstCardAnimating = false;
                firstCardRevealed = true;
                onFirstCardReady?.();
              },
              onReverseComplete: () => {
                firstCardAnimating = false;
                firstCardRevealed = false;
              },
            },
            '-=0.32',
          );
        }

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

      return () => {
        firstCardAnimating = false;
        firstCardRevealed = false;
        onFirstCardReady = null;
        ctx.revert();
      };
    });

    // DESKTOP (>= 1024px) — Sticky runway distance-accumulated 700ms sequential reveals for Reviews 02..06
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      let activeTween: gsap.core.Tween | null = null;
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
        const runway = gridRunwayRef.current;
        if (sequentialCards.length > 0 && runway) {
          gsap.set(sequentialCards, { opacity: 0, y: 20, scale: 0.99 });

          let revealedCount = 0;
          let isAnimating = false;
          let hasReachedEnd = false;
          let lastScrollY = window.scrollY;
          let accumulatedDownPx = 0;
          let accumulatedUpPx = 0;
          const total = sequentialCards.length;

          const stepCard = (targetIdx: number, show: boolean) => {
            const card = sequentialCards[targetIdx];
            if (!card) return;
            isAnimating = true;
            accumulatedDownPx = 0;
            accumulatedUpPx = 0;
            activeTween = gsap.to(card, {
              opacity: show ? 1 : 0,
              y: show ? 0 : 20,
              scale: show ? 1 : 0.99,
              duration: CARD_REVEAL_DURATION,
              ease: 'power3.out',
              overwrite: 'auto',
              onComplete: () => {
                revealedCount = show ? targetIdx + 1 : targetIdx;
                isAnimating = false;
                activeTween = null;
                lastScrollY = window.scrollY;
                accumulatedDownPx = 0;
                accumulatedUpPx = 0;

                // If the user already reached the end of the review runway, finish remaining cards strictly sequentially
                if (show && hasReachedEnd && revealedCount < total) {
                  stepCard(revealedCount, true);
                }
              },
            });
          };

          onFirstCardReady = () => {
            lastScrollY = window.scrollY;
            accumulatedDownPx = 0;
            if (hasReachedEnd && !isAnimating && revealedCount < total) {
              stepCard(revealedCount, true);
            }
          };

          ScrollTrigger.create({
            trigger: runway,
            start: 'top 76%',
            end: () => {
              const stageH = runway.firstElementChild?.getBoundingClientRect().height ?? 580;
              const stickyTop = Math.min(114, Math.max(92, window.innerHeight * 0.11));
              const unstickAt = Math.min(window.innerHeight, stickyTop + stageH);
              return `bottom ${Math.round(unstickAt)}px`;
            },
            invalidateOnRefresh: true,
            onEnter: () => {
              hasReachedEnd = false;
              lastScrollY = window.scrollY;
              accumulatedDownPx = 0;
              accumulatedUpPx = 0;
            },
            onEnterBack: () => {
              hasReachedEnd = false;
              lastScrollY = window.scrollY;
              accumulatedDownPx = 0;
              accumulatedUpPx = 0;
            },
            onUpdate: (self) => {
              const currentY = window.scrollY;
              const deltaY = currentY - lastScrollY;
              lastScrollY = currentY;
              if (deltaY === 0) return;

              if (deltaY < 0) {
                hasReachedEnd = false;
              }

              if (isAnimating || firstCardAnimating || !firstCardRevealed) {
                accumulatedDownPx = 0;
                accumulatedUpPx = 0;
                return;
              }

              if (deltaY > 0 && revealedCount < total) {
                accumulatedUpPx = 0;
                accumulatedDownPx += deltaY;

                const totalDistance = Math.max(1, self.end - self.start);
                const remainingPx = Math.max(0, (1 - self.progress) * totalDistance);
                const remainingCards = total - revealedCount;
                const adaptiveCap = remainingPx / Math.max(1, remainingCards);
                const stepThreshold = Math.min(DESKTOP_SCROLL_STEP_PX, Math.max(55, adaptiveCap));

                if (accumulatedDownPx >= stepThreshold) {
                  stepCard(revealedCount, true);
                }
              } else if (deltaY < 0 && revealedCount > 0) {
                accumulatedDownPx = 0;
                accumulatedUpPx += Math.abs(deltaY);

                if (accumulatedUpPx >= REVERSE_SCROLL_STEP_PX || self.progress <= 0.02) {
                  stepCard(revealedCount - 1, false);
                }
              }
            },
            onLeave: () => {
              hasReachedEnd = true;
              if (revealedCount >= total) return;

              // If jumped completely off-screen, reveal immediately; otherwise complete sequentially at 700ms per card
              if (runway.getBoundingClientRect().bottom < -120) {
                activeTween?.kill();
                activeTween = null;
                isAnimating = false;
                gsap.set(sequentialCards, { opacity: 1, y: 0, scale: 1 });
                revealedCount = total;
              } else if (!isAnimating && !firstCardAnimating && firstCardRevealed) {
                stepCard(revealedCount, true);
              }
            },
            onLeaveBack: () => {
              hasReachedEnd = false;
              if (revealedCount > 0) {
                activeTween?.kill();
                activeTween = null;
                isAnimating = false;
                accumulatedDownPx = 0;
                accumulatedUpPx = 0;
                gsap.to(sequentialCards, {
                  opacity: 0,
                  y: 20,
                  scale: 0.99,
                  duration: 0.35,
                  ease: 'power2.out',
                  overwrite: 'auto',
                });
                revealedCount = 0;
              }
            },
          });
        }
      }, section);

      return () => {
        onFirstCardReady = null;
        activeTween?.kill();
        ctx.revert();
      };
    });

    // TABLET & MOBILE (<= 1023px) — Distance-accumulated 700ms sequential reveals for Reviews 02..06
    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      let activeTween: gsap.core.Tween | null = null;
      const ctx = gsap.context(() => {
        const sequentialCards = gsap.utils
          .toArray<HTMLElement>('.testimonial-card', section)
          .slice(1);
        const gridEl = section.querySelector<HTMLElement>('.testimonial-grid');
        if (sequentialCards.length > 0 && gridEl) {
          gsap.set(sequentialCards, { opacity: 0, y: 20, scale: 0.99 });

          let revealedCount = 0;
          let isAnimating = false;
          let hasReachedEnd = false;
          let lastScrollY = window.scrollY;
          let accumulatedDownPx = 0;
          let accumulatedUpPx = 0;
          const total = sequentialCards.length;

          const getRevealRatio = (idx: number) => {
            const isTablet = window.innerWidth >= 641;
            if (!isTablet) return 0.9;
            // On 2-column tablet, stagger right-hand cards slightly so 02->03 and 04->05 reveal in order
            const isSecondInPair = idx === 1 || idx === 3;
            return isSecondInPair ? 0.82 : 0.9;
          };

          const stepCard = (targetIdx: number, show: boolean) => {
            const card = sequentialCards[targetIdx];
            if (!card) return;
            isAnimating = true;
            accumulatedDownPx = 0;
            accumulatedUpPx = 0;
            activeTween = gsap.to(card, {
              opacity: show ? 1 : 0,
              y: show ? 0 : 20,
              scale: show ? 1 : 0.99,
              duration: CARD_REVEAL_DURATION,
              ease: 'power3.out',
              overwrite: 'auto',
              onComplete: () => {
                revealedCount = show ? targetIdx + 1 : targetIdx;
                isAnimating = false;
                activeTween = null;
                lastScrollY = window.scrollY;
                accumulatedDownPx = 0;
                accumulatedUpPx = 0;

                if (show && hasReachedEnd && revealedCount < total) {
                  stepCard(revealedCount, true);
                }
              },
            });
          };

          onFirstCardReady = () => {
            lastScrollY = window.scrollY;
            accumulatedDownPx = 0;
            if (hasReachedEnd && !isAnimating && revealedCount < total) {
              stepCard(revealedCount, true);
            }
          };

          ScrollTrigger.create({
            trigger: gridEl,
            start: 'top 95%',
            end: 'bottom 58%',
            invalidateOnRefresh: true,
            onEnter: () => {
              hasReachedEnd = false;
              lastScrollY = window.scrollY;
              accumulatedDownPx = 0;
              accumulatedUpPx = 0;
            },
            onEnterBack: () => {
              hasReachedEnd = false;
              lastScrollY = window.scrollY;
              accumulatedDownPx = 0;
              accumulatedUpPx = 0;
            },
            onUpdate: () => {
              const currentY = window.scrollY;
              const deltaY = currentY - lastScrollY;
              lastScrollY = currentY;
              if (deltaY === 0) return;

              if (deltaY < 0) {
                hasReachedEnd = false;
              }

              if (isAnimating || firstCardAnimating || !firstCardRevealed) {
                accumulatedDownPx = 0;
                accumulatedUpPx = 0;
                return;
              }

              if (deltaY > 0 && revealedCount < total) {
                accumulatedUpPx = 0;
                const nextCard = sequentialCards[revealedCount];
                const cardTop = nextCard.getBoundingClientRect().top;
                const triggerY = window.innerHeight * getRevealRatio(revealedCount);

                if (cardTop <= triggerY) {
                  accumulatedDownPx += deltaY;
                  if (
                    accumulatedDownPx >= MOBILE_SCROLL_STEP_PX ||
                    cardTop <= window.innerHeight * 0.45
                  ) {
                    stepCard(revealedCount, true);
                  }
                }
              } else if (deltaY < 0 && revealedCount > 0) {
                accumulatedDownPx = 0;
                const lastCard = sequentialCards[revealedCount - 1];
                if (lastCard.getBoundingClientRect().top > window.innerHeight * 0.9) {
                  accumulatedUpPx += Math.abs(deltaY);
                  if (accumulatedUpPx >= REVERSE_SCROLL_STEP_PX) {
                    stepCard(revealedCount - 1, false);
                  }
                }
              }
            },
            onLeave: () => {
              hasReachedEnd = true;
              if (revealedCount >= total) return;

              if (gridEl.getBoundingClientRect().bottom < -120) {
                activeTween?.kill();
                activeTween = null;
                isAnimating = false;
                gsap.set(sequentialCards, { opacity: 1, y: 0, scale: 1 });
                revealedCount = total;
              } else if (!isAnimating && !firstCardAnimating && firstCardRevealed) {
                stepCard(revealedCount, true);
              }
            },
            onLeaveBack: () => {
              hasReachedEnd = false;
              if (revealedCount > 0) {
                activeTween?.kill();
                activeTween = null;
                isAnimating = false;
                accumulatedDownPx = 0;
                accumulatedUpPx = 0;
                gsap.to(sequentialCards, {
                  opacity: 0,
                  y: 20,
                  scale: 0.99,
                  duration: 0.35,
                  ease: 'power2.out',
                  overwrite: 'auto',
                });
                revealedCount = 0;
              }
            },
          });
        }
      }, section);

      return () => {
        onFirstCardReady = null;
        activeTween?.kill();
        ctx.revert();
      };
    });

    return () => mm.revert();
  }, [reviewCount]);

  return { sectionRef, ambientRingRef, gridRunwayRef };
}
