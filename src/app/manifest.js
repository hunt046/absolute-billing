import { PLATFORM_BRAND } from '@/lib/club-constants';

export default function manifest() {
  return {
    name: `${PLATFORM_BRAND.name} — Gym Billing & PT Operating System`,
    short_name: PLATFORM_BRAND.name,
    description:
      'White-label gym billing, PT 50/50 split tracking, 1-day walk-in pass, inquiry conversion & Excel report software for Indian fitness studios.',
    start_url: '/',
    display: 'standalone',
    background_color: '#05070B',
    theme_color: '#2563EB',
    icons: [
      {
        src: '/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png'
      },
      {
        src: '/images/fitledger-logo.jpg',
        sizes: '1024x1024',
        type: 'image/jpeg'
      }
    ]
  };
}
