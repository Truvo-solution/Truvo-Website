export interface BlogPostImage {
  url: string;
  alt: string;
}

export interface PortableTextSpan {
  _type: 'span';
  _key: string;
  text: string;
  marks?: string[];
}

export interface PortableTextBlock {
  _type: 'block';
  _key: string;
  style?: string;
  listItem?: string;
  level?: number;
  markDefs?: Array<{ _key: string; _type: string; href?: string }>;
  children: PortableTextSpan[];
}

export interface BlogPostSummary {
  id: string;
  slug: string;
  number: string;
  category: string;
  readTime: string;
  publishedAt?: string;
  title: string;
  summary: string;
  profileImage?: BlogPostImage;
  coverImage?: BlogPostImage;
}

export interface BlogPostDetail extends BlogPostSummary {
  body: PortableTextBlock[];
}

export function formatPostNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}

export function formatPublishedDate(iso?: string): string | undefined {
  if (!iso) return undefined;
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return undefined;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(parsed));
}
