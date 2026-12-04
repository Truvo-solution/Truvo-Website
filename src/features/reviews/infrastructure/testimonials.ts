import type { Testimonial } from '@/features/reviews/domain/testimonials';
/**
 * TRUVO Client Reviews data source.
 *
 * All entries currently marked `status: 'demo'` are illustrative placeholders for
 * local development preview only and are automatically excluded from production builds.
 * Add verified Sri Lankan client reviews with `status: 'approved'` and
 * `permissionGranted: true` when signed off for publication.
 */
export const TESTIMONIALS: Testimonial[] = [
  {
    id: 'demo-review-01',
    name: 'Kavindu Perera',
    role: 'Founder · Demo profile',
    company: '',
    location: '',
    quote:
      'TRUVO rebuilt our web platform and digital marketing into one cohesive system. From custom software to paid growth, everything finally worked together.',
    initials: 'KP',
    featured: true,
    status: 'demo',
    permissionGranted: false,
  },
  {
    id: 'demo-review-02',
    name: 'Niroshan Sivakumar',
    role: 'Managing Director · Demo profile',
    company: '',
    location: '',
    quote:
      'Their software engineering and web team delivered a fast, reliable customer portal that simplified our daily operations.',
    initials: 'NS',
    featured: false,
    status: 'demo',
    permissionGranted: false,
  },
  {
    id: 'demo-review-03',
    name: 'Nadeesha Fernando',
    role: 'Marketing Manager · Demo profile',
    company: '',
    location: '',
    quote:
      'TRUVO focused on qualified leads and measurable conversion growth rather than vanity numbers. Every sprint had clear priorities.',
    initials: 'NF',
    featured: false,
    status: 'demo',
    permissionGranted: false,
  },
  {
    id: 'demo-review-04',
    name: 'Tharindu Jayasinghe',
    role: 'Business Owner · Demo profile',
    company: '',
    location: '',
    quote:
      'From our initial strategy session, the team understood our market quickly and turned our website into a consistent source of enquiries.',
    initials: 'TJ',
    featured: false,
    status: 'demo',
    permissionGranted: false,
  },
  {
    id: 'demo-review-05',
    name: 'Tharshini Rajendran',
    role: 'Marketing Manager · Demo profile',
    company: '',
    location: '',
    quote:
      'Connecting our brand campaigns with a custom-built landing flow gave us better visibility across the entire buyer journey.',
    initials: 'TR',
    featured: false,
    status: 'demo',
    permissionGranted: false,
  },
  {
    id: 'demo-review-06',
    name: 'Hasini Wickramasinghe',
    role: 'Business Owner · Demo profile',
    company: '',
    location: '',
    quote:
      'TRUVO brought structure to a complex web and digital growth brief, delivering every milestone on schedule with clear communication.',
    initials: 'HW',
    featured: false,
    status: 'demo',
    permissionGranted: false,
  },
];
