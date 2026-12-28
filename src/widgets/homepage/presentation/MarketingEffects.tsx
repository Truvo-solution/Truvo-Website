'use client';
import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scrollToSectionHash } from '@/shared/lib/browser/navigation';
gsap.registerPlugin(ScrollTrigger);
export function MarketingEffects() {
  // Global cinematic scroll choreography for the Hero exit
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const main = document.getElementById('main');
    if (!main) return;

    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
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
      });

      // Tablet & mobile reversible touch-scroll choreography matching desktop Hero exit
      mm.add('(max-width: 1023px)', () => {
        gsap.to('.hero-copy', {
          y: -48,
          scale: 0.94,
          opacity: 0.28,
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
          yPercent: 9,
          scale: 1.07,
          ease: 'none',
          scrollTrigger: {
            trigger: '#top',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.45,
            invalidateOnRefresh: true,
          },
        });
      });
    }, main);

    // Ensure browser back/forward hash navigation lands cleanly with pinned sections
    const onHashChange = () => {
      if (window.location.hash) {
        scrollToSectionHash(window.location.hash, false);
      }
    };
    const onOrientationChange = () => {
      window.setTimeout(() => ScrollTrigger.refresh(), 220);
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('orientationchange', onOrientationChange);

    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('orientationchange', onOrientationChange);
      mm.revert();
      ctx.revert();
    };
  }, []);

  return null;
}
