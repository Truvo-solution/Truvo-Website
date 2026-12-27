'use client';

import { useMemo, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { formatPublishedDate, type BlogPostSummary } from '../../domain/blog';
import styles from './ThoughtLeadershipBlogSection.module.css';

export interface ThoughtLeadershipBlogSectionProps {
  posts: BlogPostSummary[];
}

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const FALLBACK_PLATES = [styles.plateWarm, styles.plateMonochrome, styles.plateMagenta];

interface EditorialCardProps {
  post: BlogPostSummary;
  index: number;
  prefersReducedMotion: boolean;
}

function EditorialCard({ post, index, prefersReducedMotion }: EditorialCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ['start end', 'end start'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 28,
    mass: 0.25,
  });
  const parallaxY = useTransform(smoothProgress, [0, 1], ['-3.5%', '3.5%']);

  const featured = index === 0;
  const image = featured
    ? (post.coverImage ?? post.profileImage)
    : (post.profileImage ?? post.coverImage);
  const publishedLabel = formatPublishedDate(post.publishedAt);
  const plateClass = FALLBACK_PLATES[index % FALLBACK_PLATES.length];
  const entranceDelay = { '--enter-delay': `${(index % 3) * 0.09}s` } as CSSProperties;

  return (
    <motion.article
      ref={cardRef}
      layout={!prefersReducedMotion}
      className={`${styles.cardWrap} ${featured ? styles.featured : ''}`}
      style={entranceDelay}
      transition={{ layout: { duration: 0.45, ease: EDITORIAL_EASE } }}
    >
      <Link href={`/blog/${encodeURIComponent(post.slug)}`} className={styles.card}>
        <div className={styles.mediaFrame}>
          <div className={styles.curtain} aria-hidden="true" />

          <motion.div
            className={styles.mediaParallax}
            style={prefersReducedMotion ? undefined : { y: parallaxY }}
          >
            <div className={styles.mediaInner}>
              {image ? (
                <img
                  src={image.url}
                  alt={image.alt}
                  className={styles.mediaImage}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                />
              ) : (
                <div
                  className={`${styles.editorialPlate} ${plateClass}`}
                  role="img"
                  aria-label={`${post.title} editorial artwork`}
                >
                  <span className={styles.plateGrain} aria-hidden="true" />
                  <span className={styles.plateCaption} aria-hidden="true">
                    TRUVO · {post.number}
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        <div className={styles.cardBody}>
          <span className={styles.category}>{post.category}</span>
          <h2 className={styles.cardTitle}>{post.title}</h2>
          {featured && post.summary && <p className={styles.cardSummary}>{post.summary}</p>}
          <p className={styles.cardMeta}>
            <span>{[publishedLabel, post.readTime].filter(Boolean).join(' · ')}</span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </p>
        </div>
      </Link>
    </motion.article>
  );
}

export function ThoughtLeadershipBlogSection({ posts }: ThoughtLeadershipBlogSectionProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [showFilters, setShowFilters] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(posts.map((post) => post.category.trim()).filter(Boolean)));
    return ['ALL', ...unique];
  }, [posts]);

  const visiblePosts = useMemo(() => {
    if (activeCategory === 'ALL') return posts;
    return posts.filter((post) => post.category.trim() === activeCategory);
  }, [posts, activeCategory]);

  const handleViewAllClick = () => {
    if (activeCategory !== 'ALL') {
      setActiveCategory('ALL');
      return;
    }
    setShowFilters((prev) => !prev);
  };

  return (
    <main id="main" className={`section-dark ${styles.section}`}>
      <div className="container">
        <header className={styles.headlineBlock}>
          <h1 className={styles.heading}>
            <span className={styles.headingLineMask}>
              <span className={styles.headingLine}>Lately We&apos;ve Been</span>
            </span>
            <span className={styles.headingLineMask}>
              <span className={styles.headingLine}>Turning These Over</span>
            </span>
          </h1>
        </header>

        <div className={styles.subbar}>
          <p className={styles.subbarLeft}>Thinking About</p>
          <p className={styles.subbarCenter}>Short thoughts and longer pieces.</p>
          {categories.length > 2 && (
            <button
              type="button"
              className={styles.viewAllButton}
              onClick={handleViewAllClick}
              aria-expanded={showFilters}
            >
              {activeCategory !== 'ALL' ? 'View all' : showFilters ? 'Hide topics' : 'View all'}
            </button>
          )}
        </div>

        <AnimatePresence initial={false}>
          {showFilters && categories.length > 2 && (
            <motion.div
              className={styles.filterBar}
              role="group"
              aria-label="Filter articles by topic"
              initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            >
              {categories.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    className={`${styles.filterPill} ${isActive ? styles.filterPillActive : ''}`}
                    aria-pressed={isActive}
                    onClick={() => setActiveCategory(category)}
                  >
                    {category === 'ALL' ? 'All' : category}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {visiblePosts.length === 0 ? (
          <section className={styles.emptyState} aria-label="Blog status">
            <p>No articles are published yet. New ones are on the way.</p>
          </section>
        ) : (
          <section className={styles.grid} aria-label="Featured articles">
            {visiblePosts.map((post, index) => (
              <EditorialCard
                key={post.id}
                post={post}
                index={index}
                prefersReducedMotion={prefersReducedMotion}
              />
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
