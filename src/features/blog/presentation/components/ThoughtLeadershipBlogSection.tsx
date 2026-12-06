'use client';

import { useMemo, useRef, useState } from 'react';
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
import type { BlogPostSummary } from '../../domain/blog';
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

  const plateClass = FALLBACK_PLATES[index % FALLBACK_PLATES.length];
  const staggerDelay = (index % 3) * 0.09;

  return (
    <motion.article
      ref={cardRef}
      layout={!prefersReducedMotion}
      className={styles.cardWrap}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: 0.68,
        delay: 0.08 + staggerDelay,
        ease: EDITORIAL_EASE,
        layout: { duration: 0.45, ease: EDITORIAL_EASE },
      }}
    >
      <Link href={`/blog/${encodeURIComponent(post.slug)}`} className={styles.card}>
        <div className={styles.mediaFrame}>
          <motion.div
            className={styles.curtain}
            initial={prefersReducedMotion ? false : { scaleY: 1 }}
            whileInView={{ scaleY: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{
              duration: 0.82,
              delay: 0.06 + staggerDelay,
              ease: EDITORIAL_EASE,
            }}
            aria-hidden="true"
          />

          <motion.div
            className={styles.mediaParallax}
            style={prefersReducedMotion ? undefined : { y: parallaxY }}
          >
            <motion.div
              className={styles.mediaInner}
              initial={prefersReducedMotion ? false : { scale: 1.08 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{
                duration: 0.96,
                delay: 0.06 + staggerDelay,
                ease: EDITORIAL_EASE,
              }}
            >
              {post.profileImage || post.coverImage ? (
                <img
                  src={(post.profileImage ?? post.coverImage)!.url}
                  alt={(post.profileImage ?? post.coverImage)!.alt}
                  className={styles.mediaImage}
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
            </motion.div>
          </motion.div>

          <span className={styles.readBadge} aria-hidden="true">
            Read <ArrowUpRight size={12} />
          </span>
        </div>

        <motion.div
          className={styles.cardBody}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{
            duration: 0.56,
            delay: 0.2 + staggerDelay,
            ease: EDITORIAL_EASE,
          }}
        >
          <span className={styles.category}>{post.category}</span>
          <h2 className={styles.cardTitle}>{post.title}</h2>
        </motion.div>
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
    <main id="main" className={styles.section}>
      <div className={styles.inner}>
        <header className={styles.headlineBlock}>
          <h1 className={styles.heading}>
            <span className={styles.headingLineMask}>
              <motion.span
                className={styles.headingLine}
                initial={prefersReducedMotion ? false : { y: '108%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.72, ease: EDITORIAL_EASE }}
              >
                Lately We&apos;ve Been
              </motion.span>
            </span>
            <span className={styles.headingLineMask}>
              <motion.span
                className={styles.headingLine}
                initial={prefersReducedMotion ? false : { y: '108%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.72, delay: 0.09, ease: EDITORIAL_EASE }}
              >
                Turning These Over
              </motion.span>
            </span>
          </h1>
        </header>

        <motion.div
          className={styles.subbar}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.58, delay: 0.18, ease: EDITORIAL_EASE }}
        >
          <p className={styles.subbarLeft}>Thinking About</p>
          <p className={styles.subbarCenter}>Short thoughts and longer pieces.</p>
          <button
            type="button"
            className={styles.viewAllButton}
            onClick={handleViewAllClick}
            aria-expanded={showFilters}
          >
            {activeCategory !== 'ALL' ? 'View all' : showFilters ? 'Hide topics' : 'View all'}
          </button>
        </motion.div>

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
            <p>
              No articles are published yet. Publish your first post in Sanity Studio to see it
              here.
            </p>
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
