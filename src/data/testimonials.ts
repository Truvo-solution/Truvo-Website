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
   * - 'demo': Illustrative placeholder visible ONLY in local development previews (`import.meta.env.DEV`). Excluded from production builds.
   * - 'draft': Incomplete or internal template; always hidden.
   * - 'pending_approval': Awaiting written client sign-off; always hidden.
   * - 'approved': Signed off for publication (requires `permissionGranted: true`).
   */
  status: TestimonialStatus;
  /** Explicit client consent to publish identifiable name, company, quote, and optional photo. */
  permissionGranted: boolean;
}

/**
 * Nexus Lab Client Reviews data source.
 *
 * All entries currently marked `status: 'demo'` are illustrative placeholders for
 * local development preview only and are automatically excluded from production builds.
 * Add verified Sri Lankan client reviews with `status: 'approved'` and
 * `permissionGranted: true` when signed off for publication.
 */
export const TESTIMONIALS: Testimonial[] = [
  {
    id: 'demo-review-01',
    name: 'Sample Client 01',
    role: 'Brand Lead · Illustrative profile',
    company: '',
    location: '',
    quote:
      'Nexus Lab helped us bring our marketing activities into one clear direction. The strategy, creative and execution finally felt connected.',
    initials: '01',
    featured: true,
    status: 'demo',
    permissionGranted: false,
  },
  {
    id: 'demo-review-02',
    name: 'Sample Client 02',
    role: 'Marketing Manager · Illustrative profile',
    company: '',
    location: '',
    quote:
      'The creative direction gave us a much clearer way to communicate our brand. The whole process felt thoughtful and collaborative.',
    initials: '02',
    featured: false,
    status: 'demo',
    permissionGranted: false,
  },
  {
    id: 'demo-review-03',
    name: 'Sample Client 03',
    role: 'Growth Lead · Illustrative profile',
    company: '',
    location: '',
    quote:
      'What stood out was the focus on meaningful performance rather than vanity metrics. The priorities and next steps were always clear.',
    initials: '03',
    featured: false,
    status: 'demo',
    permissionGranted: false,
  },
  {
    id: 'demo-review-04',
    name: 'Sample Client 04',
    role: 'Founder · Illustrative profile',
    company: '',
    location: '',
    quote:
      'From the first conversation, the team asked the right questions. We came away with a sharper message and a much clearer direction.',
    initials: '04',
    featured: false,
    status: 'demo',
    permissionGranted: false,
  },
  {
    id: 'demo-review-05',
    name: 'Sample Client 05',
    role: 'Commercial Lead · Illustrative profile',
    company: '',
    location: '',
    quote:
      'The website and campaign thinking felt connected. It helped us look at the complete customer journey rather than isolated activities.',
    initials: '05',
    featured: false,
    status: 'demo',
    permissionGranted: false,
  },
  {
    id: 'demo-review-06',
    name: 'Sample Client 06',
    role: 'Project Lead · Illustrative profile',
    company: '',
    location: '',
    quote:
      'Nexus Lab brought structure to a complicated brief and kept the work moving with clear communication throughout.',
    initials: '06',
    featured: false,
    status: 'demo',
    permissionGranted: false,
  },
];

export interface TestimonialVisibilityResult {
  items: Testimonial[];
  showingDemo: boolean;
}

/**
 * Returns only verified, client-approved testimonials eligible for public production display.
 */
export function getApprovedTestimonials(source: Testimonial[] = TESTIMONIALS): Testimonial[] {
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
 * - Production (`import.meta.env.PROD`): ONLY `approved` + `permissionGranted === true` entries.
 * - Development (`import.meta.env.DEV`): `approved` entries if any exist; otherwise illustrative `demo` entries.
 * - `draft` and `pending_approval` entries always remain hidden.
 */
export function getVisibleTestimonials(
  source: Testimonial[] = TESTIMONIALS,
  options?: { isProd?: boolean },
): TestimonialVisibilityResult {
  const isProd = options?.isProd ?? import.meta.env.PROD;
  const approved = getApprovedTestimonials(source);

  if (isProd || approved.length > 0) {
    return { items: approved, showingDemo: false };
  }

  const demos = source.filter(
    (item) =>
      item.status === 'demo' &&
      item.name.trim().length > 0 &&
      item.quote.trim().length > 0,
  );
  return { items: demos, showingDemo: demos.length > 0 };
}
