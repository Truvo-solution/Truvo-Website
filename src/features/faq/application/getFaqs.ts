import type { FaqSource } from '@/features/faq/domain/FaqSource';
import type { FaqItem } from '@/features/faq/domain/faqs';
import { resolveFaqs } from '@/features/faq/domain/resolveFaqs';

export async function getFaqs(source: FaqSource): Promise<readonly FaqItem[]> {
  return resolveFaqs(await source.listFaqs());
}
