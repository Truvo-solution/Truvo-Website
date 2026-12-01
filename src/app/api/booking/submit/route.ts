import { handleSubmitBooking } from '@/features/contact';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  return handleSubmitBooking(request);
}
