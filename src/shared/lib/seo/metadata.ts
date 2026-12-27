import type { Metadata } from 'next';
import { AppConfig } from '@/shared/config/AppConfig';

const defaultImage = {
  url: '/assets/truvo-share.png',
  width: 1200,
  height: 630,
  alt: 'Truvo — software, automation and websites. Jaffna, Sri Lanka.',
};

export interface PageMetadataInput {
  title: string;
  description: string;
  /** Site-relative path. Every page names its own canonical address. */
  path: string;
  image?: { url: string; alt: string };
  publishedAt?: string;
}

/** Complete metadata for one page. Next.js replaces nested fields instead of merging them. */
export function createPageMetadata({
  title,
  description,
  path,
  image,
  publishedAt,
}: PageMetadataInput): Metadata {
  const images = [image ?? defaultImage];
  const shared = {
    title,
    description,
    siteName: AppConfig.name,
    locale: 'en_US',
    images,
    ...(AppConfig.siteUrl ? { url: path } : {}),
  };
  return {
    title,
    description,
    ...(AppConfig.siteUrl ? { alternates: { canonical: path } } : {}),
    openGraph: publishedAt
      ? { ...shared, type: 'article', publishedTime: publishedAt }
      : { ...shared, type: 'website' },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
