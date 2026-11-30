export type TestimonialStatus = 'demo' | 'draft' | 'pending_approval' | 'approved';

export interface Testimonial {
  id: string;
  /** Full name of the client. */
  name: string;
  /** Professional role / job title. */
  role: string;
  /** Company or business name (optional for illustrative demo profiles). */
  company?: string;
  /** Approved client location (e.g., "Colombo, Sri Lanka"). */
  location?: string;
  /** Client feedback quote. */
  quote: string;
  /** Approved client portrait URL (plain URL string only; never stock photos). */
  image?: string;
  /** Circular monogram initials used when no approved client photograph is available. */
  initials: string;
  /** Marks the primary editorial anchor card in the asymmetric desktop grid. */
  featured: boolean;
  /**
   * Publication workflow status:
   * - 'demo': Illustrative placeholder visible ONLY in local development previews (development only). Excluded from production builds.
   * - 'draft': Incomplete or internal template; always hidden.
   * - 'pending_approval': Awaiting written client sign-off; always hidden.
   * - 'approved': Signed off for publication (requires `permissionGranted: true`).
   */
  status: TestimonialStatus;
  /** Explicit client consent to publish identifiable name, company, quote, and optional photo. */
  permissionGranted: boolean;
}

export interface TestimonialVisibilityResult {
  items: Testimonial[];
  showingDemo: boolean;
}

/**
 * Returns only verified, client-approved testimonials eligible for public production display.
 */
export function getApprovedTestimonials(source: readonly Testimonial[]): Testimonial[] {
  return source.filter(
    (item) =>
      item.status === 'approved' &&
      item.permissionGranted === true &&
      item.name.trim().length > 0 &&
      item.quote.trim().length > 0,
  );
}

/**
 * Filters testimonials for rendering:
 * - Production (`process.env.NODE_ENV === 'production'`): ONLY `approved` + `permissionGranted === true` entries.
 * - Development (`process.env.NODE_ENV !== 'production'`): `approved` entries if any exist; otherwise illustrative `demo` entries.
 * - `draft` and `pending_approval` entries always remain hidden.
 */
export function getVisibleTestimonials(
  source: readonly Testimonial[],
  options: { isProd: boolean },
): TestimonialVisibilityResult {
  const isProd = options.isProd;
  const approved = getApprovedTestimonials(source);

  if (isProd || approved.length > 0) {
    return { items: approved, showingDemo: false };
  }

  const demos = source.filter(
    (item) => item.status === 'demo' && item.name.trim().length > 0 && item.quote.trim().length > 0,
  );
  return { items: demos, showingDemo: demos.length > 0 };
}
