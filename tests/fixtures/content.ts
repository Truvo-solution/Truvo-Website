import { z } from 'astro/zod';
import approachStagesJson from '@/content/data/approach-stages.json';
import principlesJson from '@/content/data/principles.json';
import servicesJson from '@/content/data/services.json';
import siteJson from '@/content/data/site.json';
import testimonialsJson from '@/content/data/testimonials.json';
import workConceptsJson from '@/content/data/work-concepts.json';
import {
  approachStageTextSchema,
  principleSchema,
  serviceSchema,
  siteSchema,
  testimonialSchema,
  workConceptSchema,
} from '@/content/schemas';
import { buildSiteContent, type SiteContent } from '@/content/site-content';
import { buildApproachStages } from '@/features/approach/stages';

/** The real site content, parsed with the same schemas Astro applies at build time. */
export function loadRawContent(): SiteContent {
  return {
    site: z.array(siteSchema).length(1).parse(siteJson)[0]!,
    services: z.array(serviceSchema).parse(servicesJson),
    workConcepts: z.array(workConceptSchema).parse(workConceptsJson),
    approachStages: z.array(approachStageTextSchema).parse(approachStagesJson),
    principles: z.array(principleSchema).parse(principlesJson),
    testimonials: z.array(testimonialSchema).parse(testimonialsJson),
  };
}

export const siteContent = buildSiteContent(loadRawContent());
export const approachStages = buildApproachStages(siteContent.approachStages);
