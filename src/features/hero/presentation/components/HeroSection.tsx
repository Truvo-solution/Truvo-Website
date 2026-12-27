import { HeroActions } from '@/features/hero/presentation/components/HeroActions';
import { HeroScene } from '@/features/hero/presentation/components/HeroScene';
import styles from './HeroSection.module.css';

export function HeroSection() {
  return (
    <section className={`hero hero--3d section-dark ${styles.section}`} id="top">
      <div className={`hero-3d-backdrop ${styles.backdrop}`}>
        <HeroScene />
        <div className={`hero-3d-vignette ${styles.vignette}`} aria-hidden="true" />
      </div>

      <div className={`container hero-layout hero-layout--3d ${styles.layout}`}>
        <div className={`hero-copy ${styles.copy}`}>
          <h1 className={styles.headline}>
            <span className="line-mask">
              <span className="hero-line-inner">Software that </span>
            </span>
            <span className="line-mask">
              <span className="hero-line-inner">makes your </span>
            </span>
            <span className="line-mask">
              <span className="hero-line-inner">business run </span>
            </span>
            <span className="line-mask">
              <span className="hero-line-inner">
                <em>smoother.</em>
              </span>
            </span>
          </h1>
          <p className={`hero-copy__lead ${styles.lead}`}>
            We build custom software, management systems, automation and websites that solve real
            business problems.
          </p>
          <div className={`hero-actions ${styles.actions}`}>
            <HeroActions />
          </div>
        </div>
      </div>
    </section>
  );
}
