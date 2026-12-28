import { env } from '@/shared/config/env';

export const AppConfig = {
  name: 'Truvo',
  // The name on the Google Business Profile; keep both the same.
  businessName: 'Truvo Solutions',
  copyrightYear: new Date().getFullYear(),
  title: 'Website & Software Company in Jaffna, Sri Lanka | Truvo',
  description:
    'Truvo is an IT company in Jaffna, Sri Lanka. We build websites, custom software, management systems and automation that make your business run smoother.',
  location: {
    city: 'Jaffna',
    region: 'Northern Province',
    country: 'Sri Lanka',
    countryCode: 'LK',
  },
  email: 'hello@truvosolutions.com',
  siteUrl: env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, ''),
  bookingUrl: env.NEXT_PUBLIC_BOOKING_URL,
  socialProfiles: [
    { label: 'Facebook', href: 'https://www.facebook.com/people/Truvo/61597254118767/' },
    { label: 'Instagram', href: 'https://www.instagram.com/truvohq/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/truvosolution' },
  ],
  navigation: [
    { label: 'Services', href: '#services' },
    { label: 'Approach', href: '#approach' },
    { label: 'About', href: '#about' },
    { label: 'Contact', href: '#contact' },
  ],
} as const;
