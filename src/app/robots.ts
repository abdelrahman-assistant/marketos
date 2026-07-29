import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/share/', '/register', '/login'],
        disallow: ['/content', '/calendar', '/settings', '/owner/', '/api/'],
      },
    ],
    sitemap: `${process.env.NEXT_PUBLIC_APP_URL || 'https://marketos.com'}/sitemap.xml`,
  }
}
