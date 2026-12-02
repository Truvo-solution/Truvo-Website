import { ArrowDown } from 'lucide-react';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import { HeroScene } from '@/features/hero/presentation/components/HeroScene';
import styles from './HeroSection.module.css';

export function HeroSection() {
  return (
    <section className={`hero hero--3d section-dark ${styles.section}`} id="top">
      <div className="hero-3d-backdrop">
        <HeroScene />
        <div className="hero-3d-vignette" aria-hidden="true" />
      </div>

      <div className={`container hero-layout hero-layout--3d ${styles.layout}`}>
        <div className={`hero-copy ${styles.copy}`}>
          <h1>
            <span className="line-mask">
              <span className="hero-line-inner">Make your next</span>
            </span>
            <span className="line-mask">
              <span className="hero-line-inner">
                move <em>matter.</em>
              </span>
            </span>
          </h1>
          <p className={`hero-copy__lead ${styles.lead}`}>
            We connect strategy, creative and performance to help ambitious brands move forward with
            clarity.
          </p>
          <div className={`hero-actions ${styles.actions}`}>
            <BookACallLink
              variant="startProject"
              defaultLabel="LET'S BUILD SOMETHING"
              href="#contact"
            />
          </div>
        </div>
      </div>

      <div className={`hero-bottom container ${styles.bottom}`}>
        <span>FROM FIRST IMPRESSION</span>
        <span className="hero-bottom__line" aria-hidden="true" />
        <span>
          TO THE NEXT ACTION <ArrowDown size={13} />
        </span>
      </div>
    </section>
  );
}
