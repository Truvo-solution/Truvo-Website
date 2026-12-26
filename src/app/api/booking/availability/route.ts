import { handleGetAvailability } from '@/features/contact';

export const dynamic = 'force-dynamic';
export const maxDuration = 90;

export async function GET(request: Request) {
  return handleGetAvailability(request);
}
