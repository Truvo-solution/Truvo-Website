import {
  availabilityQuerySchema,
  type AvailabilityQuery,
  type AvailabilityResult,
} from '@/features/contact/domain/booking';
import type { BookingGateway } from '@/features/contact/domain/BookingGateway';

export async function getAvailability(
  query: AvailabilityQuery,
  gateway: BookingGateway,
): Promise<AvailabilityResult> {
  const parsed = availabilityQuerySchema.parse(query);
  return gateway.getAvailability(parsed);
}
