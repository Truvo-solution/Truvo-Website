import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import {
  approachStageTextSchema,
  principleSchema,
  serviceSchema,
  siteSchema,
  testimonialSchema,
  workConceptSchema,
} from '@/content/schemas';

// Editable business content lives in src/content/data/*.json and is validated at build time.
// Entries need `status: "approved"` to be published (see src/content/site-content.ts).
const data = (name: string) => `src/content/data/${name}.json`;

export const collections = {
  site: defineCollection({ loader: file(data('site')), schema: siteSchema }),
  services: defineCollection({ loader: file(data('services')), schema: serviceSchema }),
  workConcepts: defineCollection({
    loader: file(data('work-concepts')),
    schema: workConceptSchema,
  }),
  approachStages: defineCollection({
    loader: file(data('approach-stages')),
    schema: approachStageTextSchema,
  }),
  principles: defineCollection({ loader: file(data('principles')), schema: principleSchema }),
  testimonials: defineCollection({ loader: file(data('testimonials')), schema: testimonialSchema }),
};
