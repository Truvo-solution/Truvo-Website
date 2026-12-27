import type { LegalSource } from '@/features/legal/domain/LegalSource';
import { fetchSanity } from '@/shared/lib/sanity/fetchSanity.server';

const LEGAL_QUERY = /* groq */ `
  *[_type == "legalPage"] | order(updatedAt desc)
    { page, title, updatedAt, intro, metaDescription, body }
`;

export const sanityLegalSource: LegalSource = {
  listPages: () => fetchSanity(LEGAL_QUERY),
};
