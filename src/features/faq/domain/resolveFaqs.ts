import { z } from 'zod';
import { faqItems, type FaqItem } from './faqs';

const faqRow = z.object({
  _id: z.string().min(1),
  question: z.string().trim().min(1),
  answer: z.string().trim().min(1),
});

/** Published questions replace the built-in list; without any, the built-in list stays. */
export function resolveFaqs(rows: unknown): readonly FaqItem[] {
  if (!Array.isArray(rows)) return faqItems;
  const items = rows.flatMap((row) => {
    const parsed = faqRow.safeParse(row);
    if (!parsed.success) return [];
    const { _id, question, answer } = parsed.data;
    return [{ id: `faq-${_id}`, question, answer }];
  });
  return items.length > 0 ? items : faqItems;
}
