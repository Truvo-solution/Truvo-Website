import type {
  ApproachStageText,
  Principle,
  Service,
  Site,
  Testimonial,
  WorkConcept,
} from './schemas';

/** Serializable content passed from Astro pages into React islands. */
export interface SiteContent {
  site: Site;
  services: Service[];
  workConcepts: WorkConcept[];
  approachStages: ApproachStageText[];
  principles: Principle[];
  testimonials: Testimonial[];
}

export type RawContent = SiteContent;

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;
const APPROACH_ORDER: ApproachStageText['id'][] = ['discover', 'define', 'create', 'improve'];

export function isPublishable(entry: { status: string }): boolean {
  return entry.status === 'approved';
}

/** A testimonial is public only when approved AND the client gave written permission. */
export function isPublishableTestimonial(t: Testimonial): boolean {
  return isPublishable(t) && t.permissionGranted;
}

/**
 * Applies the publication rules: only approved entries, in their configured order.
 * Sections whose list ends up empty are not rendered (see `hasContent`).
 */
export function buildSiteContent(raw: RawContent): SiteContent {
  return {
    site: raw.site,
    services: raw.services.filter(isPublishable).sort(byOrder),
    workConcepts: raw.workConcepts.filter(isPublishable).sort(byOrder),
    approachStages: raw.approachStages
      .filter(isPublishable)
      .sort((a, b) => APPROACH_ORDER.indexOf(a.id) - APPROACH_ORDER.indexOf(b.id)),
    principles: raw.principles.filter(isPublishable).sort(byOrder),
    testimonials: raw.testimonials.filter(isPublishableTestimonial),
  };
}

export function hasContent<T>(list: readonly T[] | undefined): list is readonly [T, ...T[]] {
  return Array.isArray(list) && list.length > 0;
}
