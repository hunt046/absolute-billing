import { SITE_URL } from '@/lib/club-constants';

export default function sitemap() {
  return [
    {
      url: `${SITE_URL}/`,
      lastModified: new Date('2026-12-28T00:00:00.000Z'),
      changeFrequency: 'weekly',
      priority: 1.0
    }
  ];
}
