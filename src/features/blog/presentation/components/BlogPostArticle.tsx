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
    <article ref={articleRef} className={styles.article}>
      <div className={styles.progressTrack} aria-hidden="true">
        <motion.div className={styles.progressBar} style={{ scaleX: readingScaleX }} />
      </div>

      <div className={styles.inner}>
        <motion.div
          className={styles.topBar}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
        >
          <Link href="/blog" className={styles.backLink}>
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to TRUVO Journal</span>
          </Link>
        </motion.div>

        <header className={styles.header}>
          <span className={styles.titleMask}>
            <motion.h1
              className={styles.title}
              initial={prefersReducedMotion ? false : { y: '108%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              transition={{ duration: 0.74, delay: 0.05, ease: EDITORIAL_EASE }}
            >
              {post.title}
            </motion.h1>
          </span>

          {post.summary && (
            <motion.p
              className={styles.excerpt}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.62, delay: 0.16, ease: EDITORIAL_EASE }}
            >
              {post.summary}
            </motion.p>
          )}
        </header>

        <motion.div
          className={styles.metaSubbar}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.58, delay: 0.22, ease: EDITORIAL_EASE }}
        >
          <span className={styles.metaLeft}>{post.category}</span>
          <div className={styles.metaCenter}>
            {publishedLabel && <time dateTime={post.publishedAt}>{publishedLabel}</time>}
            {publishedLabel && <span className={styles.metaDot} aria-hidden="true" />}
            <span>{post.readTime}</span>
          </div>
          <span className={styles.metaRight}>TRUVO Journal</span>
        </motion.div>

        <div className={`${styles.coverFrame} ${heroImage ? '' : styles.coverFramePlate}`}>
          <motion.div
            className={styles.curtain}
            initial={prefersReducedMotion ? false : { scaleY: 1 }}
            animate={{ scaleY: 0 }}
            transition={{ duration: 0.86, delay: 0.22, ease: EDITORIAL_EASE }}
            aria-hidden="true"
          />

          <motion.div
            className={styles.coverInner}
            initial={prefersReducedMotion ? false : { opacity: 0.92, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.92, delay: 0.22, ease: EDITORIAL_EASE }}
          >
            {heroImage ? (
              <img src={heroImage.url} alt={heroImage.alt} className={styles.coverImage} />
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
          </motion.div>
        </div>

        <motion.div
          className={styles.bodyColumn}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.28, ease: EDITORIAL_EASE }}
        >
          {post.body.length > 0 ? (
            <PortableText value={post.body} components={bodyComponents} />
          ) : (
            <p>Full article content will appear here once published in Sanity Studio.</p>
          )}
        </motion.div>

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
