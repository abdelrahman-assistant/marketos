import type { MetadataRoute } from 'next'
import { getAppUrl } from '@/lib/urls'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/share/', '/register', '/login'],
        disallow: ['/content', '/calendar', '/settings', '/api/', '/connect/'],
      },
    ],
    sitemap: `${getAppUrl()}/sitemap.xml`,
  }
}
