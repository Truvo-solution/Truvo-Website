import type { FestiveSource } from '@/features/festive/domain/FestiveSource';
import { resolveFestiveTheme, type FestiveTheme } from '@/features/festive/domain/festiveTheme';

export async function getFestiveTheme(
  source: FestiveSource,
  now: () => Date = () => new Date(),
): Promise<FestiveTheme | null> {
  return resolveFestiveTheme(await source.listThemes(), now());
}
