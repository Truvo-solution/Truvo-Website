import { z } from 'zod';

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const themeRow = z.object({
  _id: z.string().min(1),
  enabled: z.literal(true),
  style: z.enum(['snow', 'pongal', 'deepavali', 'vesak', 'greeting']),
  startDate: isoDay,
  endDate: isoDay,
  greeting: z.string().trim().max(80).nullish(),
  bannerText: z.string().trim().max(80).nullish(),
});

export const DEFAULT_CHRISTMAS_BANNER_TEXT = 'MERRY CHRISTMAS & HAPPY NEW YEAR';

export type FestiveStyle = z.infer<typeof themeRow>['style'];

export interface FestiveTheme {
  id: string;
  style: FestiveStyle;
  startDate: string;
  endDate: string;
  greeting: string;
  bannerText: string;
}

/** The calendar day in Sri Lanka, where the festivals are counted. */
export function festiveDay(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function isThemeActive(theme: Pick<FestiveTheme, 'startDate' | 'endDate'>, now: Date) {
  const day = festiveDay(now);
  return theme.startDate <= day && day <= theme.endDate;
}

/** The theme for today. When two overlap, the one that started last wins. */
export function resolveFestiveTheme(rows: unknown, now: Date): FestiveTheme | null {
  if (!Array.isArray(rows)) return null;
  const active = rows.flatMap((row) => {
    const parsed = themeRow.safeParse(row);
    if (!parsed.success || !isThemeActive(parsed.data, now)) return [];
    const { _id, style, startDate, endDate, greeting, bannerText } = parsed.data;
    return [
      {
        id: _id,
        style,
        startDate,
        endDate,
        greeting: greeting ?? '',
        bannerText: bannerText ?? '',
      },
    ];
  });
  active.sort((a, b) => b.startDate.localeCompare(a.startDate));
  return active[0] ?? null;
}
