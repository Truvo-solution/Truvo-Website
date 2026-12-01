import { handleReleaseReservation, handleReserveSlot } from '@/features/contact';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  return handleReserveSlot(request);
}

export async function DELETE(request: Request) {
  return handleReleaseReservation(request);
}
