import { env } from '@/shared/config/env';

export const AppConfig = {
  name: 'Truvo',
  copyrightYear: new Date().getFullYear(),
  title: 'Truvo — Strategy. Creativity. Growth.',
  email: 'truvosolution@gmail.com',
  siteUrl: env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, ''),
  bookingUrl: env.NEXT_PUBLIC_BOOKING_URL,
  navigation: [
    { label: 'Services', href: '#services' },
    { label: 'Work', href: '#work' },
    { label: 'Approach', href: '#approach' },
    { label: 'About', href: '#about' },
    { label: 'Contact', href: '#contact' },
  ],
} as const;
