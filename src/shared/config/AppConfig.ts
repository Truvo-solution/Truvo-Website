import { env } from '@/shared/config/env';

export const AppConfig = {
  name: 'Nexus Lab',
  copyrightYear: new Date().getFullYear(),
  title: 'Nexus Lab — Strategy. Creativity. Growth.',
  email: 'hello@nexuslab.agency',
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
