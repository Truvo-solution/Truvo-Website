import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scrollToSectionHash } from '@/shared/lib/scroll';

gsap.registerPlugin(ScrollTrigger);

/**
 * Smooth, header-aware navigation for every in-page link. Components that handle their own
 * clicks call preventDefault, so they are skipped here.
 */
export function handleAnchorClick(event: MouseEvent): void {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element | null)?.closest?.('a[href^="#"]');
  if (!link) return;
  const href = link.getAttribute('href') ?? '';
  if (href.length < 2) return;
  if (href !== '#top' && !document.getElementById(href.slice(1))) return;
  event.preventDefault();
  scrollToSectionHash(href);
}

/**
 * Scroll-linked choreography for the server-rendered parts of the page (hero exit,
 * capability ribbon, final CTA, contact). Section islands own their own animations.
 * The hero entrance is pure CSS (styles.css › hero entrance) so it never waits for JS.
 * Returns a cleanup function.
 */
export function initPageChoreography(root: HTMLElement = document.body): () => void {
  const onHashChange = () => {
    if (window.location.hash) scrollToSectionHash(window.location.hash);
  };
  const onOrientationChange = () => {
    window.setTimeout(() => ScrollTrigger.refresh(), 220);
  };
  document.addEventListener('click', handleAnchorClick);
  window.addEventListener('hashchange', onHashChange);
  window.addEventListener('orientationchange', onOrientationChange);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mm = gsap.matchMedia();
  const ctx = reduced
    ? null
    : gsap.context(() => {
        // Desktop-only scroll-linked cinematic exit & parallax transitions
        mm.add('(min-width: 1024px)', () => {
          // Hero scroll-out choreography: headline scales/fades, 3D backdrop shifts in depth
          gsap.to('.hero-copy', {
            y: -68,
            scale: 0.93,
            opacity: 0.22,
            ease: 'none',
            scrollTrigger: {
              trigger: '#top',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.6,
            },
          });

          gsap.to('.hero-3d-backdrop', {
            yPercent: 11,
            scale: 1.07,
            ease: 'none',
            scrollTrigger: {
              trigger: '#top',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.6,
            },
          });

          // Capability strip opposing parallax ribbon
          gsap.fromTo(
            '.capability-strip__items',
            { x: 26 },
            {
              x: -26,
              ease: 'none',
              scrollTrigger: {
                trigger: '.capability-strip',
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.7,
              },
            },
          );

          // Final CTA expanding orange radial architecture & parallax spark
          gsap.fromTo(
            '.cta-band__ring',
            { scale: 0.65, rotate: -18, opacity: 0.35 },
            {
              scale: 1.32,
              rotate: 22,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: '.cta-band',
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.7,
              },
            },
          );

          gsap.fromTo(
            '.cta-band__spark',
            { y: 36, rotate: -35 },
            {
              y: -36,
              rotate: 45,
              ease: 'none',
              scrollTrigger: {
                trigger: '.cta-band',
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.7,
              },
            },
          );

          // Contact ambient ring parallax
          gsap.fromTo(
            '.contact-ambient-ring',
            { scale: 0.85, y: 40 },
            {
              scale: 1.15,
              y: -40,
              ease: 'none',
              scrollTrigger: {
                trigger: '#contact',
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.8,
              },
            },
          );
        });

        // Mobile-specific reversible touch-scroll choreography for Hero exit & Capability Strip
        mm.add('(max-width: 800px)', () => {
          gsap.to('.hero-copy', {
            y: -36,
            opacity: 0.32,
            ease: 'none',
            scrollTrigger: {
              trigger: '#top',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.45,
              invalidateOnRefresh: true,
            },
          });

          gsap.to('.hero-3d-backdrop', {
            yPercent: 8,
            scale: 1.06,
            ease: 'none',
            scrollTrigger: {
              trigger: '#top',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.45,
              invalidateOnRefresh: true,
            },
          });

          gsap.fromTo(
            '.capability-strip__items',
            { y: 18, opacity: 0.5 },
            {
              y: 0,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: '.capability-strip',
                start: 'top 92%',
                end: 'top 55%',
                scrub: 0.4,
                invalidateOnRefresh: true,
              },
            },
          );
        });

        // Masked line reveal for Final CTA headline (all viewports)
        gsap.from('.cta-line-inner', {
          yPercent: 112,
          duration: 0.88,
          stagger: 0.12,
          ease: 'power4.out',
          scrollTrigger: {
            trigger: '.cta-band',
            start: 'top 80%',
            once: true,
          },
        });

        gsap.from('.cta-band__action', {
          y: 26,
          opacity: 0,
          duration: 0.72,
          delay: 0.15,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.cta-band',
            start: 'top 80%',
            once: true,
          },
        });

        // Contact form layered entrance
        gsap.from('.contact-form-wrap', {
          y: 34,
          opacity: 0,
          duration: 0.75,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '#contact',
            start: 'top 76%',
            once: true,
          },
        });
      }, root);

  return () => {
    document.removeEventListener('click', handleAnchorClick);
    window.removeEventListener('hashchange', onHashChange);
    window.removeEventListener('orientationchange', onOrientationChange);
    mm.revert();
    ctx?.revert();
  };
}
