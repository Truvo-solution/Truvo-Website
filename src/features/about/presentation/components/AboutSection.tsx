'use client';
import { ArrowUpRight } from 'lucide-react';
import { TiltSurface } from '@/shared/ui/TiltSurface';
import { principles } from '@/features/about/domain/principles';
import { principleIcons } from '@/features/about/presentation/icons';
import { useAboutAnimation } from '@/features/about/presentation/hooks/useAboutAnimation';
export function AboutSection() {
  const { sectionRef, ghostTextRef, activePrinciple } = useAboutAnimation();

  return (
    <section
      ref={sectionRef}
      className="about-section about-section--sticky section-pad"
      id="about"
    >
      <div ref={ghostTextRef} className="about-ghost-type" aria-hidden="true">
        NEXUS LAB
      </div>

      <div className="container about-layout about-layout--sticky">
        <div className="about-heading about-heading--sticky">
          <div className="section-heading section-heading--left">
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />A LITTLE ABOUT US
            </p>
            <h2>Built around the bigger picture.</h2>
            <p className="about-manifesto">
              Nexus Lab brings <span className="about-highlight">the thinking and the making</span>{' '}
              closer together. We look{' '}
              <span className="about-highlight">beyond isolated tactics</span> to understand how
              each part of your marketing can create{' '}
              <span className="about-highlight">more value for the whole</span>.
            </p>
          </div>
          <a className="text-link text-link--dark" href="#contact">
            Meet your next marketing partner <ArrowUpRight size={16} />
          </a>
        </div>

        <div className="principles-story-stack">
          {principles.map((principle, index) => {
            const Icon = principleIcons[index];
            return (
              <div
                key={principle.title}
                className={`principle-story-item ${activePrinciple === index ? 'principle-story-item--active' : ''}`}
              >
                <TiltSurface className="principle-card-tilt" maxTilt={4.5}>
                  <article className="principle-card principle-card--story">
                    <span className="principle-card__index">0{index + 1}</span>
                    <Icon className="principle-card__icon" size={24} strokeWidth={1.6} />
                    <h3>{principle.title}</h3>
                    <p>{principle.text}</p>
                  </article>
                </TiltSurface>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
