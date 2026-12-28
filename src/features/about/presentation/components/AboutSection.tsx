'use client';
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
        TRUVO
      </div>

      <div className="container about-layout about-layout--sticky">
        <div className="about-heading about-heading--sticky">
          <div className="section-heading section-heading--left">
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />A LITTLE ABOUT US
            </p>
            <h2>Technology that fits your business.</h2>
            <p className="about-manifesto">
              Truvo is an IT company in Jaffna, Sri Lanka. We build{' '}
              <span className="about-highlight">software, systems and automation</span> around{' '}
              <span className="about-highlight">the way you work</span>. We start with{' '}
              <span className="about-highlight">the problem, not the technology</span>.
            </p>
          </div>
        </div>

        <div className="principles-story-stack">
          {principles.map((principle, index) => {
            const Icon = principleIcons[index];
            return (
              <div
                key={principle.title}
                className={`principle-story-item ${activePrinciple === index ? 'principle-story-item--active' : ''}`}
                style={{ '--principle-index': index } as React.CSSProperties}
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
