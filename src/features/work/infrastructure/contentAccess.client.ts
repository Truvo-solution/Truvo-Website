'use client';
import { ProjectEditError } from './firebaseProjects.client';
export async function verifyContentAdministrator(idToken: string): Promise<void> {
  try {
    const response = await fetch('/api/content/access', {
      method: 'GET',
      cache: 'no-store',
      credentials: 'omit',
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok || (await response.json()).authorized !== true)
      throw new Error('Not authorized');
  } catch {
    throw new ProjectEditError(
      'The server could not authorize content access. Check your administrator allowlist and server Firebase configuration, then sign in again.',
    );
  }
}
