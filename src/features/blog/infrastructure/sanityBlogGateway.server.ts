import { createClient } from '@sanity/client';
import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';
import { env } from '@/shared/config/env';
import type { BlogGateway } from '@/features/blog/domain/BlogGateway';
import {
  formatPostNumber,
  type BlogPostDetail,
  type BlogPostSummary,
  type PortableTextBlock,
} from '@/features/blog/domain/blog';

const SANITY_API_VERSION = '2026-02-01';

const POSTS_LIST_QUERY = /* groq */ `
  *[_type == "post" && defined(slug.current)]
  | order(coalesce(publishedAt, _createdAt) desc) {
    _id,
    title,
    "slug": slug.current,
    category,
    readTime,
    publishedAt,
    excerpt,
    profileImage {
      asset,
      hotspot,
      crop,
      alt
    },
    mainImage {
      asset,
      hotspot,
      crop,
      alt
    }
  }
`;

const POST_BY_SLUG_QUERY = /* groq */ `
  *[_type == "post" && (slug.current == $slug || lower(slug.current) == lower($slug))][0] {
    _id,
    title,
    "slug": slug.current,
    category,
    readTime,
    publishedAt,
    excerpt,
    profileImage {
      asset,
      hotspot,
      crop,
      alt
    },
    mainImage {
      asset,
      hotspot,
      crop,
      alt
    },
    body[]{
      _key,
      _type,
      style,
      listItem,
      level,
      markDefs,
      children
    }
  }
`;

interface RawSanityImage {
  asset?: { _ref?: string; _id?: string };
  hotspot?: unknown;
  crop?: unknown;
  alt?: string;
}

interface RawSanityPost {
  _id: string;
  title?: string;
  slug?: string;
  category?: string;
  readTime?: string;
  publishedAt?: string;
  excerpt?: string;
  profileImage?: RawSanityImage;
  mainImage?: RawSanityImage;
  body?: PortableTextBlock[];
}

function hasImageAsset(image?: RawSanityImage): image is RawSanityImage & SanityImageSource {
  return Boolean(image?.asset && (image.asset._ref || image.asset._id));
}

function safeDecodeSlug(rawSlug: string): string {
  try {
    return decodeURIComponent(rawSlug).trim();
  } catch {
    return rawSlug.trim();
  }
}

export interface SanityBlogConfig {
  projectId?: string;
  dataset?: string;
}

export function createSanityBlogGateway(config?: SanityBlogConfig): BlogGateway {
  const projectId = config?.projectId ?? env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  const dataset = config?.dataset ?? env.NEXT_PUBLIC_SANITY_DATASET ?? 'production';

  if (!projectId) {
    return {
      async listPosts() {
        return [];
      },
      async getPostBySlug() {
        return null;
      },
    };
  }

  const isProd = process.env.NODE_ENV === 'production';

  const cdnClient = createClient({
    projectId,
    dataset,
    apiVersion: SANITY_API_VERSION,
    useCdn: isProd,
  });

  const freshClient = createClient({
    projectId,
    dataset,
    apiVersion: SANITY_API_VERSION,
    useCdn: false,
  });

  const imageBuilder = createImageUrlBuilder(cdnClient);

  const mapSummary = (raw: RawSanityPost, index: number): BlogPostSummary | null => {
    if (!raw.slug || !raw.title) return null;

    const cardSource = hasImageAsset(raw.profileImage)
      ? raw.profileImage
      : hasImageAsset(raw.mainImage)
        ? raw.mainImage
        : undefined;

    const coverSource = hasImageAsset(raw.mainImage)
      ? raw.mainImage
      : hasImageAsset(raw.profileImage)
        ? raw.profileImage
        : undefined;

    const profileImage = cardSource
      ? {
          url: imageBuilder
            .image(cardSource)
            .width(960)
            .height(960)
            .fit('crop')
            .auto('format')
            .url(),
          alt: cardSource.alt || raw.title,
        }
      : undefined;

    const coverImage = coverSource
      ? {
          url: imageBuilder.image(coverSource).width(1800).fit('max').auto('format').url(),
          alt: coverSource.alt || raw.title,
        }
      : undefined;

    return {
      id: raw._id,
      slug: raw.slug,
      number: formatPostNumber(index),
      category: raw.category || 'TRUVO Journal',
      readTime: raw.readTime || '4 min read',
      publishedAt: raw.publishedAt,
      title: raw.title,
      summary: raw.excerpt || '',
      profileImage,
      coverImage,
    };
  };

  const fetchOptions = isProd ? { next: { revalidate: 60 } } : { cache: 'no-store' as const };

  return {
    async listPosts(): Promise<BlogPostSummary[]> {
      try {
        const rows = await cdnClient.fetch<RawSanityPost[]>(POSTS_LIST_QUERY, {}, fetchOptions);
        return (rows ?? [])
          .map((row: RawSanityPost, index: number) => mapSummary(row, index))
          .filter((item: BlogPostSummary | null): item is BlogPostSummary => item !== null);
      } catch {
        return [];
      }
    },

    async getPostBySlug(slug: string): Promise<BlogPostDetail | null> {
      const normalizedSlug = safeDecodeSlug(slug);
      if (!normalizedSlug) return null;

      try {
        let row = await cdnClient.fetch<RawSanityPost | null>(
          POST_BY_SLUG_QUERY,
          { slug: normalizedSlug },
          fetchOptions,
        );

        // If CDN returns null (e.g. newly published or renamed post), retry directly against Sanity API
        if (!row && isProd) {
          row = await freshClient.fetch<RawSanityPost | null>(
            POST_BY_SLUG_QUERY,
            { slug: normalizedSlug },
            { cache: 'no-store' },
          );
        }

        if (!row) return null;
        const summary = mapSummary(row, 0);
        if (!summary) return null;
        return {
          ...summary,
          body: Array.isArray(row.body) ? row.body : [],
        };
      } catch {
        return null;
      }
    },
  };
}
