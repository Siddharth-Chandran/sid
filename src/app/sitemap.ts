import type { MetadataRoute } from 'next';
import { getAllProjectSlugs } from '@/lib/content';

export const dynamic = 'force-static';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://karthicchandran.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ['', '/work', '/lab', '/about', '/art', '/playing', '/contact'].map(
    (path) => ({
      url: `${SITE_URL}${path}`,
      lastModified: new Date('2026-12-13'),
      changeFrequency: 'monthly' as const,
      priority: path === '' ? 1.0 : path === '/work' || path === '/about' ? 0.9 : 0.7,
    })
  );

  const projectRoutes = getAllProjectSlugs().map((slug) => ({
    url: `${SITE_URL}/work/${slug}`,
    lastModified: new Date('2026-12-13'),
    changeFrequency: 'monthly' as const,
    priority: 0.85,
  }));

  return [...staticRoutes, ...projectRoutes];
}
