import { z } from 'zod';

export const projectCategories = ['Brand', 'Creative', 'Digital'] as const;
export const MAX_PROJECTS = 500;
export const projectIdSchema = z.uuid({ version: 'v4' });
export const projectImageSchema = z
  .object({
    url: z
      .string()
      .trim()
      .max(1024)
      .refine((value) => {
        if (/^\/[A-Za-z0-9][A-Za-z0-9/_.-]*$/.test(value)) return !value.includes('..');
        try {
          const url = new URL(value);
          return (
            url.protocol === 'https:' &&
            !url.username &&
            !url.password &&
            !url.hash &&
            /^[a-zA-Z0-9.-]+$/.test(url.hostname) &&
            !/\s/.test(value)
          );
        } catch {
          return false;
        }
      }, 'Use a public HTTPS image URL or a local /path without traversal.'),
    alt: z.string().trim().max(250),
  })
  .strict();

export const projectWebsiteUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    if (value === '') return true;
    if (!/^https:\/\/[A-Za-z0-9.-]+([/?#][^\s]*)?$/.test(value)) return false;
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password;
    } catch {
      return false;
    }
  }, 'Enter a full HTTPS website URL, such as https://example.com/demo.');

export const projectSchema = z
  .object({
    id: projectIdSchema,
    title: z.string().trim().min(1, 'Enter a title.').max(120),
    description: z.string().trim().max(2000),
    category: z.enum(projectCategories),
    images: z.array(projectImageSchema).max(6),
    slug: z
      .string()
      .max(80)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use a lowercase slug with words separated by hyphens.'),
    websiteUrl: projectWebsiteUrlSchema.optional(),
    displayOrder: z.number().int().min(0).max(999999),
    status: z.enum(['draft', 'published', 'archived']),
    revision: z.number().int().min(0).max(2147483646),
  })
  .strict()
  .superRefine((project, context) => {
    if (project.status !== 'published') return;
    if (!project.description)
      context.addIssue({
        code: 'custom',
        path: ['description'],
        message: 'A published project needs a description.',
      });
    if (!project.images.length)
      context.addIssue({
        code: 'custom',
        path: ['images'],
        message: 'A published project needs at least one image.',
      });
    project.images.forEach((image, index) => {
      if (!image.alt)
        context.addIssue({
          code: 'custom',
          path: ['images', index, 'alt'],
          message: 'Every published image needs alternative text.',
        });
    });
  });
export type Project = z.infer<typeof projectSchema>;
export type ProjectCategory = Project['category'];
export type PublicProject = Omit<Project, 'status' | 'revision'>;
export interface ProjectDocument {
  id: string;
  data: unknown;
}
export interface ProjectReadGateway {
  listPublished(): Promise<ProjectDocument[]>;
}
export interface ProjectEditGateway {
  list(): Promise<Project[]>;
  save(project: Project): Promise<Project>;
  remove(project: Project): Promise<void>;
}

/** A second publication boundary, including for privileged console writes that bypass rules. */
export function selectPublishedProjects(documents: readonly ProjectDocument[]): Project[] {
  const valid: Project[] = [];
  for (const entry of documents) {
    if (!entry || typeof entry.id !== 'string') continue;
    const parsed = projectSchema.safeParse(entry.data);
    if (
      parsed.success &&
      parsed.data.status === 'published' &&
      parsed.data.revision >= 1 &&
      parsed.data.id === entry.id
    )
      valid.push(parsed.data);
  }
  const counts = new Map<string, number>();
  for (const project of valid) counts.set(project.slug, (counts.get(project.slug) || 0) + 1);
  return valid
    .filter((project) => counts.get(project.slug) === 1)
    .sort((a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id, 'en'));
}
export function toPublicProject({
  status: _status,
  revision: _revision,
  ...project
}: Project): PublicProject {
  return project;
}
