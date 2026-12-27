import type { FaqSource } from '@/features/faq/domain/FaqSource';
import { fetchSanity } from '@/shared/lib/sanity/fetchSanity.server';

const FAQS_QUERY = /* groq */ `
  *[_type == "faq"] | order(coalesce(order, 999) asc, _createdAt asc) { _id, question, answer }
`;

export const sanityFaqSource: FaqSource = {
  listFaqs: () => fetchSanity(FAQS_QUERY),
};
