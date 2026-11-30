import type { Testimonial } from '@/features/reviews/domain/testimonials';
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
