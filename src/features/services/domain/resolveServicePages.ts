import { z } from 'zod';
import { servicePages, type ServicePage } from './servicePages';

// Invalid or empty fields become undefined, so one bad field never hides the rest.
const text = z.string().trim().min(1).optional().catch(undefined);
const texts = z.array(z.string().trim().min(1)).min(1).optional().catch(undefined);
const titled = z
  .array(z.object({ title: z.string().trim().min(1), text: z.string().trim().min(1) }))
  .min(1)
  .optional()
  .catch(undefined);

const serviceRow = z.object({
  slug: z.string(),
  title: text,
  description: text,
  detail: text,
  tags: texts,
  metaTitle: text,
  metaDescription: text,
  heading: text,
  intro: text,
  signsTitle: text,
  signs: texts,
  buildsTitle: text,
  builds: titled,
  steps: titled,
  questions: z
    .array(z.object({ question: z.string().trim().min(1), answer: z.string().trim().min(1) }))
    .min(1)
    .optional()
    .catch(undefined),
});

/** The five pages and their addresses are fixed; published text replaces theirs field by field. */
export function resolveServicePages(rows: unknown): readonly ServicePage[] {
  if (!Array.isArray(rows)) return servicePages;
  const edits = rows.flatMap((row) => {
    const parsed = serviceRow.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });

  return servicePages.map((page) => {
    const edit = edits.find(({ slug }) => slug === page.service.slug);
    if (!edit) return page;
    return {
      path: page.path,
      service: {
        ...page.service,
        title: edit.title ?? page.service.title,
        description: edit.description ?? page.service.description,
        detail: edit.detail ?? page.service.detail,
        tags: edit.tags ?? page.service.tags,
      },
      metaTitle: edit.metaTitle ?? page.metaTitle,
      metaDescription: edit.metaDescription ?? page.metaDescription,
      heading: edit.heading ?? page.heading,
      intro: edit.intro ?? page.intro,
      signsTitle: edit.signsTitle ?? page.signsTitle,
      signs: edit.signs ?? page.signs,
      buildsTitle: edit.buildsTitle ?? page.buildsTitle,
      builds: edit.builds ?? page.builds,
      steps: edit.steps ?? page.steps,
      questions: edit.questions ?? page.questions,
    };
  });
}
