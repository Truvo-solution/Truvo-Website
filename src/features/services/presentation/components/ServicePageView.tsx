import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import type { ServicePage } from '@/features/services/domain/servicePages';
import styles from './ServicePageView.module.css';

interface ServicePageViewProps {
  page: ServicePage;
  otherPages: readonly ServicePage[];
}

export function ServicePageView({ page, otherPages }: ServicePageViewProps) {
  return (
    <article className={`section-dark ${styles.page}`}>
      <div className="container">
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/#services">Services</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{page.service.title}</span>
        </nav>

        <header className={styles.header}>
          <h1>{page.heading}</h1>
          <p>{page.intro}</p>
          <BookACallLink defaultLabel="BOOK A CALL" href="/#contact" />
        </header>

        <section className={styles.split}>
          <h2>{page.signsTitle}</h2>
          <ul className={styles.signs}>
            {page.signs.map((sign) => (
              <li key={sign}>
                <Check size={18} aria-hidden="true" />
                {sign}
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.split}>
          <h2>{page.buildsTitle}</h2>
          <div className={styles.builds}>
            {page.builds.map((item) => (
              <div key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.split}>
          <h2>How we work</h2>
          <ol className={styles.builds}>
            {page.steps.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.split}>
          <h2>Common questions</h2>
          <div className={styles.questions}>
            {page.questions.map((item) => (
              <div key={item.question}>
                <h3>{item.question}</h3>
                <p>{item.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <nav className={styles.others} aria-label="Other services">
          <h2>Other services</h2>
          <ul>
            {otherPages.map(({ path, service }) => (
              <li key={path}>
                <Link href={path}>
                  {service.title}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </article>
  );
}
