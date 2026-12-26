'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useWorkFilter } from '@/features/work/application/useWorkFilter';
import type { PublicProject } from '@/features/work/domain/project';
import { MAX_SCROLLED_PROJECTS } from '../appearance';
import type { WorkFilter } from '@/features/work/domain/work';
gsap.registerPlugin(ScrollTrigger);
export function useWorkSection(projects: readonly PublicProject[]) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);

  const { workFilter, visibleWork, selectFilter: changeFilter, filters } = useWorkFilter(projects);
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const selectFilter = (filter: WorkFilter) => {
    changeFilter(filter);
    setActiveCardIdx(0);
  };
  // Non-pinning GSAP ScrollTrigger scrub paired with native CSS sticky runway (zero pin-spacer conflicts)
  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track || !visibleWork.length) return;

    if (
      workFilter !== 'All' ||
      visibleWork.length < 2 ||
      visibleWork.length > MAX_SCROLLED_PROJECTS
    ) {
      gsap.set(track, { clearProps: 'transform' });
      if (progressBarRef.current) progressBarRef.current.style.transform = 'scaleX(1)';
      const t = window.setTimeout(() => ScrollTrigger.refresh(), 50);
      return () => window.clearTimeout(t);
    }

    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const cards = gsap.utils.toArray<HTMLElement>('.work-slide', track);

      const getTravel = () => {
        const containerW = track.parentElement?.clientWidth ?? window.innerWidth;
        return Math.max(0, track.scrollWidth - containerW);
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 82px',
          end: 'bottom bottom',
          scrub: 0.65,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${self.progress.toFixed(4)})`;
            }
            const idx = Math.min(cards.length - 1, Math.round(self.progress * (cards.length - 1)));
            setActiveCardIdx(idx);

            // Subtle 3D perspective depth across slides
            cards.forEach((card, i) => {
              const targetCenter = cards.length > 1 ? i / (cards.length - 1) : 0;
              const dist = Math.abs(self.progress - targetCenter);
              const focus = Math.max(0, 1 - dist * 1.35);
              card.style.transform = `perspective(1200px) scale(${(0.95 + focus * 0.05).toFixed(3)}) rotateY(${((targetCenter - self.progress) * 6).toFixed(2)}deg)`;
              card.style.opacity = (0.76 + focus * 0.24).toFixed(3);
            });
          },
        },
      });

      tl.to(track, {
        x: () => -getTravel(),
        ease: 'none',
      });

      return () => {
        cards.forEach((c) => {
          c.style.transform = '';
          c.style.opacity = '';
        });
      };
    });

    // Mobile & tablet smooth reversible scroll entrance for Work cards
    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      const cards = gsap.utils.toArray<HTMLElement>('.work-slide', track);
      cards.forEach((card) => {
        gsap.fromTo(
          card,
          { y: 28, opacity: 0.35 },
          {
            y: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              start: 'top 92%',
              end: 'top 56%',
              scrub: 0.45,
              invalidateOnRefresh: true,
            },
          },
        );
      });
    });

    return () => mm.revert();
  }, [workFilter, visibleWork.length]);

  return {
    sectionRef,
    trackRef,
    progressBarRef,
    workFilter,
    activeCardIdx,
    visibleWork,
    selectFilter,
    filters,
  };
}
