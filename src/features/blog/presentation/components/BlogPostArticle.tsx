'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { PortableText, type PortableTextComponents } from '@portabletext/react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { formatPublishedDate, type BlogPostDetail, type BlogPostSummary } from '../../domain/blog';
import styles from './BlogPostArticle.module.css';

export interface BlogPostArticleProps {
  post: BlogPostDetail;
  relatedPosts?: BlogPostSummary[];
}

// The article title is the page's only h1, whatever heading level the CMS text uses
const bodyComponents: PortableTextComponents = {
  block: { h1: ({ children }) => <h2>{children}</h2> },
};

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const FALLBACK_PLATES = [styles.plateWarm, styles.plateMonochrome, styles.plateMagenta];

function getPlateClass(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  }
  return FALLBACK_PLATES[Math.abs(hash) % FALLBACK_PLATES.length];
}

export function BlogPostArticle({ post, relatedPosts = [] }: BlogPostArticleProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const articleRef = useRef<HTMLElement>(null);

  const { scrollYProgress: pageProgress } = useScroll({
    target: articleRef,
    offset: ['start start', 'end end'],
  });
  const readingScaleX = useSpring(pageProgress, {
    stiffness: 160,
    damping: 30,
    mass: 0.2,
  });

  const publishedLabel = formatPublishedDate(post.publishedAt);
  const heroPlateClass = getPlateClass(post.slug);
  const heroImage = post.coverImage ?? post.profileImage;

  return (
    <article ref={articleRef} className={`section-dark ${styles.article}`}>
      <div className={styles.progressTrack} aria-hidden="true">
        <motion.div className={styles.progressBar} style={{ scaleX: readingScaleX }} />
      </div>

      <div className="container">
        <div className={styles.topBar}>
          <Link href="/blog" className={styles.backLink}>
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to TRUVO Journal</span>
          </Link>
        </div>

        <header className={styles.header}>
          <span className={styles.titleMask}>
            <h1 className={styles.title}>{post.title}</h1>
          </span>

          {post.summary && <p className={styles.excerpt}>{post.summary}</p>}
        </header>

        <div className={styles.metaSubbar}>
          <span className={styles.metaLeft}>{post.category}</span>
          <div className={styles.metaCenter}>
            {publishedLabel && <time dateTime={post.publishedAt}>{publishedLabel}</time>}
            {publishedLabel && <span className={styles.metaDot} aria-hidden="true" />}
            <span>{post.readTime}</span>
          </div>
          <span className={styles.metaRight}>TRUVO Journal</span>
        </div>

        <div className={`${styles.coverFrame} ${heroImage ? '' : styles.coverFramePlate}`}>
          <div className={styles.curtain} aria-hidden="true" />

          <div className={styles.coverInner}>
            {heroImage ? (
              <img
                src={heroImage.url}
                alt={heroImage.alt}
                className={styles.coverImage}
                fetchPriority="high"
              />
            ) : (
              <div
                className={`${styles.editorialPlate} ${heroPlateClass}`}
                role="img"
                aria-label={`${post.title} editorial artwork`}
              >
                <span className={styles.plateGrain} aria-hidden="true" />
                <span className={styles.plateCaption} aria-hidden="true">
                  TRUVO · {post.category}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className={styles.bodyColumn}>
          {post.body.length > 0 ? (
            <PortableText value={post.body} components={bodyComponents} />
          ) : (
            <p>Full article content will appear here once published in Sanity Studio.</p>
          )}
        </div>

        {relatedPosts.length > 0 && (
          <section className={styles.relatedSection} aria-label="More articles">
            <motion.div
              className={styles.relatedSubbar}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.56, ease: EDITORIAL_EASE }}
            >
              <p className={styles.relatedLeft}>Keep Reading</p>
              <p className={styles.relatedCenter}>Short thoughts and longer pieces.</p>
              <Link href="/blog" className={styles.relatedViewAll}>
                View all
              </Link>
            </motion.div>

            <div className={styles.relatedGrid}>
              {relatedPosts.map((item, index) => {
                const plateClass = FALLBACK_PLATES[index % FALLBACK_PLATES.length];
                const delay = index * 0.09;

                return (
                  <motion.div
                    key={item.id}
                    className={styles.relatedCardWrap}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={{ duration: 0.64, delay, ease: EDITORIAL_EASE }}
                  >
                    <Link
                      href={`/blog/${encodeURIComponent(item.slug)}`}
                      className={styles.relatedCard}
                    >
                      <div className={styles.relatedMediaFrame}>
                        <motion.div
                          className={styles.curtain}
                          initial={prefersReducedMotion ? false : { scaleY: 1 }}
                          whileInView={{ scaleY: 0 }}
                          viewport={{ once: true, amount: 'some' }}
                          transition={{ duration: 0.78, delay, ease: EDITORIAL_EASE }}
                          aria-hidden="true"
                        />
                        {item.profileImage || item.coverImage ? (
                          <img
                            src={(item.profileImage ?? item.coverImage)!.url}
                            alt={(item.profileImage ?? item.coverImage)!.alt}
                            className={styles.relatedImage}
                          />
                        ) : (
                          <div
                            className={`${styles.relatedPlate} ${plateClass}`}
                            role="img"
                            aria-label={`${item.title} editorial artwork`}
                          >
                            <span className={styles.plateGrain} aria-hidden="true" />
                            <span className={styles.plateCaption} aria-hidden="true">
                              TRUVO · {item.number}
                            </span>
                          </div>
                        )}
                        <span className={styles.readBadge} aria-hidden="true">
                          Read <ArrowUpRight size={12} />
                        </span>
                      </div>

                      <div className={styles.relatedBody}>
                        <span className={styles.relatedCategory}>{item.category}</span>
                        <h2 className={styles.relatedTitle}>{item.title}</h2>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
