import type { ServiceSource } from '@/features/services/domain/ServiceSource';
import { resolveServicePages } from '@/features/services/domain/resolveServicePages';
import type { ServicePage } from '@/features/services/domain/servicePages';

export async function getServicePages(source: ServiceSource): Promise<readonly ServicePage[]> {
  return resolveServicePages(await source.listServices());
}
