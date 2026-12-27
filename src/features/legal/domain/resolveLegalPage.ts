import { z } from 'zod';
import { legalPages, type LegalPage, type LegalSlug } from './legalPages';

const text = z.string().trim().min(1);

const block = z.object({
  _type: z.literal('block'),
  _key: z.string(),
  style: z.string().catch('normal'),
  listItem: z.string().optional().catch(undefined),
  level: z.number().optional().catch(undefined),
  markDefs: z
    .array(z.object({ _key: z.string(), _type: z.string(), href: z.string().optional() }))
    .catch([]),
  children: z.array(
    z.object({
      _type: z.literal('span'),
      _key: z.string(),
      text: z.string(),
      marks: z.array(z.string()).catch([]),
    }),
  ),
});

const legalRow = z.object({
  page: z.string(),
  title: text,
  updatedAt: z.iso.date(),
  intro: text,
  metaDescription: text,
  body: z.array(block).min(1),
});

/**
 * Published text replaces the built-in page as a whole. Mixing the two could show
 * a visitor rules that nobody approved together.
 */
export function resolveLegalPage(slug: LegalSlug, rows: unknown): LegalPage {
  const page = legalPages.find((item) => item.slug === slug)!;
  if (!Array.isArray(rows)) return page;
  for (const row of rows) {
    const parsed = legalRow.safeParse(row);
    if (parsed.success && parsed.data.page === slug) {
      const { title, updatedAt, intro, metaDescription, body } = parsed.data;
      return { slug, path: page.path, title, updatedAt, intro, metaDescription, body };
    }
  }
  return page;
}
