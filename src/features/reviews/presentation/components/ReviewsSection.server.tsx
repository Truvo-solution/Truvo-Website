import { getReviews } from '@/features/reviews/application/getReviews';
import type { Testimonial } from '@/features/reviews/domain/testimonials';
import { TESTIMONIALS } from '@/features/reviews/infrastructure/testimonials';
import { ReviewsView } from './ReviewsSection';
export function ReviewsSection({
  testimonials = TESTIMONIALS,
}: { testimonials?: Testimonial[] } = {}) {
  const { items, showingDemo } = getReviews(testimonials, process.env.NODE_ENV === 'production');
  return <ReviewsView testimonials={items} showingDemo={showingDemo} />;
}
