import { Header } from '@/widgets/site-shell/presentation/Header';
import styles from './BlogView.module.css';

interface BlogPostPreview {
  number: string;
  category: string;
  readTime: string;
  title: string;
  summary: string;
}

const SAMPLE_BLOG_POSTS: BlogPostPreview[] = [
  {
    number: '01',
    category: 'Brand Strategy',
    readTime: '4 min read',
    title: 'Aligning Brand Positioning With Performance Channels',
    summary:
      'How connected positioning gives paid acquisition and creative teams a single strategic direction that compounds over time.',
  },
  {
    number: '02',
    category: 'Creative Systems',
    readTime: '5 min read',
    title: 'Designing Modular Campaigns That Scale Without Losing Voice',
    summary:
      'A practical framework for building adaptable visual and messaging systems across launches, web experiences, and social formats.',
  },
  {
    number: '03',
    category: 'Digital Growth',
    readTime: '6 min read',
    title: 'Turning First Impressions Into Measurable Conversion Momentum',
    summary:
      'Why high-clarity landing flows and disciplined experimentation outperform isolated traffic spikes.',
  },
];

export function BlogView({ projectsVisible = false }: { projectsVisible?: boolean }) {
  return (
    <>
      <Header projectsVisible={projectsVisible} />
      <main id="main" className={`section-dark ${styles.page}`}>
        <div className="container">
          <header className={styles.header}>
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              TRUVO JOURNAL
            </p>
            <h1 className={styles.heading}>
              Insights built to move <em>brands forward.</em>
            </h1>
            <p className={styles.description}>
              Perspectives on strategy, creative direction, and performance marketing from the TRUVO
              team. Full editorial stories coming soon.
            </p>
          </header>

          <section className={styles.grid} aria-label="Featured articles">
            {SAMPLE_BLOG_POSTS.map((post) => (
              <article key={post.number} className={styles.card}>
                <div>
                  <div className={styles.cardMeta}>
                    <span className={styles.cardCategory}>{post.category}</span>
                    <span className={styles.cardDate}>{post.readTime}</span>
                  </div>
                  <h2 className={styles.cardTitle}>{post.title}</h2>
                  <p className={styles.cardSummary}>{post.summary}</p>
                </div>
                <div className={styles.cardFooter}>
                  <span className={styles.cardNumber}>{post.number}</span>
                  <span>Placeholder Article</span>
                </div>
              </article>
            ))}
          </section>
        </div>
      </main>
    </>
  );
}
