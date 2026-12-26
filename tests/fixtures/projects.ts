import type { Project } from '@/features/work/domain/project';

// Test data only. Never imported by application source or seeded into a live project.
export const publishedProjects: Project[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'A clearer point of view.',
    description: 'Brand project fixture.',
    category: 'Brand',
    images: [{ url: '/favicon.svg', alt: 'Brand project visual' }],
    slug: 'brand-project',
    displayOrder: 0,
    status: 'published',
    revision: 1,
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    title: 'Ideas with momentum.',
    description: 'Creative project fixture.',
    category: 'Creative',
    images: [{ url: '/favicon.svg', alt: 'Creative project visual' }],
    slug: 'creative-project',
    displayOrder: 1,
    status: 'published',
    revision: 1,
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    title: 'Less friction. More action.',
    description: 'Digital project fixture.',
    category: 'Digital',
    images: [{ url: '/favicon.svg', alt: 'Digital project visual' }],
    slug: 'digital-project',
    displayOrder: 2,
    status: 'published',
    revision: 1,
  },
];
export const draftProject: Project = {
  ...publishedProjects[0],
  id: '44444444-4444-4444-8444-444444444444',
  title: 'Private draft never expose',
  description: 'Confidential draft details',
  slug: 'private-draft',
  status: 'draft',
  images: [],
};
