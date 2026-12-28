import type { FestiveSource } from '@/features/festive/domain/FestiveSource';
import { fetchSanity } from '@/shared/lib/sanity/fetchSanity.server';

const THEMES_QUERY = /* groq */ `
  *[_type == "festiveTheme" && enabled == true]
    { _id, enabled, style, startDate, endDate, greeting, bannerText }
`;

export const sanityFestiveSource: FestiveSource = {
  listThemes: () => fetchSanity(THEMES_QUERY),
};
