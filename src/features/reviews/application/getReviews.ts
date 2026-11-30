import { getVisibleTestimonials, type Testimonial } from '@/features/reviews/domain/testimonials';
export function getReviews(source: readonly Testimonial[], isProduction: boolean) {
  return getVisibleTestimonials(source, { isProd: isProduction });
}
