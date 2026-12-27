import type { LegalPage, LegalSlug } from '@/features/legal/domain/legalPages';
import type { LegalSource } from '@/features/legal/domain/LegalSource';
import { resolveLegalPage } from '@/features/legal/domain/resolveLegalPage';

export async function getLegalPage(slug: LegalSlug, source: LegalSource): Promise<LegalPage> {
  return resolveLegalPage(slug, await source.listPages());
}
