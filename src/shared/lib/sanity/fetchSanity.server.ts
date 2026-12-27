import { createClient } from '@sanity/client';
import { env } from '@/shared/config/env';

const SANITY_API_VERSION = '2026-02-01';

/** Reads published content. Returns null when Sanity is not configured or cannot be reached. */
export async function fetchSanity(query: string): Promise<unknown> {
  const projectId = env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  if (!projectId) return null;

  const isProd = process.env.NODE_ENV === 'production';
  try {
    const client = createClient({
      projectId,
      dataset: env.NEXT_PUBLIC_SANITY_DATASET ?? 'production',
      apiVersion: SANITY_API_VERSION,
      useCdn: isProd,
    });
    return await client.fetch(
      query,
      {},
      isProd ? { next: { revalidate: 60 } } : { cache: 'no-store' },
    );
  } catch {
    return null;
  }
}
