import Link from 'next/link';
import { PortableText, type PortableTextComponents } from '@portabletext/react';
import type { LegalPage } from '@/features/legal/domain/legalPages';
import styles from './LegalArticle.module.css';

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

const components: PortableTextComponents = {
  marks: {
    link: ({ children, value }) => {
      const href = String(value?.href ?? '');
      if (href.startsWith('/')) return <Link href={href}>{children}</Link>;
      return /^(https?:|mailto:|tel:)/.test(href) ? <a href={href}>{children}</a> : <>{children}</>;
    },
  },
};

export function LegalArticle({ page }: { page: LegalPage }) {
  return (
    <article className={`section-dark ${styles.article}`}>
      <div className="container">
        <header className={styles.header}>
          <h1>{page.title}</h1>
          <p className={styles.intro}>{page.intro}</p>
          <p className={styles.updated}>
            Last updated{' '}
            <time dateTime={page.updatedAt}>{dateFormat.format(new Date(page.updatedAt))}</time>
          </p>
        </header>
        <div className={styles.body}>
          <PortableText value={page.body} components={components} />
        </div>
      </div>
    </article>
  );
}
