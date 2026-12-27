import type { ServiceSource } from '@/features/services/domain/ServiceSource';
import { fetchSanity } from '@/shared/lib/sanity/fetchSanity.server';

const SERVICES_QUERY = /* groq */ `
  *[_type == "service"] | order(_createdAt asc) {
    slug, title, description, detail, tags,
    metaTitle, metaDescription, heading, intro,
    signsTitle, signs, buildsTitle,
    builds[]{ title, text },
    steps[]{ title, text },
    questions[]{ question, answer }
  }
`;

export const sanityServiceSource: ServiceSource = {
  listServices: () => fetchSanity(SERVICES_QUERY),
};
