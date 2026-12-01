import { handleGetAvailability } from '@/features/contact';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  return handleGetAvailability(request);
}
