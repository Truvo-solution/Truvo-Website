import { z } from 'astro/zod';

/**
 * Publication workflow shared by every content entry. Only `approved` entries reach the
 * public site; everything else is excluded at build time (BR-10: no placeholder content).
 */
export const statusSchema = z.enum(['draft', 'pending_approval', 'approved']);

export const ICON_NAMES = [
  'compass',
  'clapperboard',
  'sparkles',
  'panels-top-left',
  'bar-chart',
  'aperture',
  'mouse-pointer',
  'target',
  'layers',
  'scan-search',
  'arrow-up-right',
] as const;
export const iconNameSchema = z.enum(ICON_NAMES);
export type IconName = z.infer<typeof iconNameSchema>;

const nonEmpty = z.string().trim().min(1);

export const siteSchema = z.object({
  id: z.literal('site'),
  name: z.literal('TRUVO'),
  /** Verified description used for metadata (Company Profile). */
  description: nonEmpty,
  /** Short descriptive title suffix; not a brand line. */
  titleSuffix: nonEmpty,
  locale: z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/),
  /** Unverified values stay null and their UI is hidden (never invented). */
  legalName: nonEmpty.nullable(),
  brandLine: nonEmpty.nullable(),
  contact: z.object({
    email: z.email().nullable(),
    phone: nonEmpty.nullable(),
  }),
  social: z.array(z.object({ label: nonEmpty, url: z.url({ protocol: /^https$/ }) })),
});
export type Site = z.infer<typeof siteSchema>;

export const serviceSchema = z.object({
  id: nonEmpty,
  order: z.number().int().positive(),
  status: statusSchema,
  title: nonEmpty,
  description: nonEmpty,
  detail: nonEmpty,
  icon: iconNameSchema,
  /** Official service pillars covered by this card (Brand Guidelines). */
  pillars: z.array(nonEmpty).min(1),
});
export type Service = z.infer<typeof serviceSchema>;

export const workConceptSchema = z.object({
  id: nonEmpty,
  order: z.number().int().positive(),
  status: statusSchema,
  /** Concept studies are illustrative directions, never presented as client work. */
  kind: z.literal('concept'),
  category: z.enum(['Brand', 'Creative', 'Digital']),
  eyebrow: nonEmpty,
  title: nonEmpty,
  description: nonEmpty,
  art: z.enum(['art-brand', 'art-campaign', 'art-digital']),
  icon: iconNameSchema,
});
export type WorkConcept = z.infer<typeof workConceptSchema>;

export const approachStageTextSchema = z.object({
  id: z.enum(['discover', 'define', 'create', 'improve']),
  status: statusSchema,
  title: nonEmpty,
  subtitle: nonEmpty,
});
export type ApproachStageText = z.infer<typeof approachStageTextSchema>;

export const principleSchema = z.object({
  id: nonEmpty,
  order: z.number().int().positive(),
  status: statusSchema,
  icon: iconNameSchema,
  title: nonEmpty,
  text: nonEmpty,
});
export type Principle = z.infer<typeof principleSchema>;

export const testimonialSchema = z.object({
  id: nonEmpty,
  status: statusSchema,
  /** Written client consent to publish name, company, quote and optional photo. */
  permissionGranted: z.boolean(),
  name: nonEmpty,
  role: nonEmpty,
  company: nonEmpty.optional(),
  location: nonEmpty.optional(),
  quote: nonEmpty,
  /** Approved client portrait: same-origin path or https URL only. */
  image: z.union([z.string().regex(/^\/[^/]/), z.url({ protocol: /^https$/ })]).optional(),
  initials: z.string().trim().max(2).default(''),
  featured: z.boolean().default(false),
});
export type Testimonial = z.infer<typeof testimonialSchema>;
