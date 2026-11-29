import type { MetadataRoute } from 'next'
import { rpcPublic } from '@/lib/api-client'
import { getAppUrl } from '@/lib/urls'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppUrl()

  const entries: MetadataRoute.Sitemap = [
    { url: baseUrl, changeFrequency: 'monthly', priority: 1 },
    { url: `${baseUrl}/register`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/login`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/plans`, changeFrequency: 'monthly', priority: 0.7 },
  ]

  try {
    const links = await rpcPublic<{ slug: string; createdAt: string }[]>('app', 'sitemapLinks')

    for (const link of links) {
      entries.push({
        url: `${baseUrl}/share/${link.slug}`,
        changeFrequency: 'daily',
        priority: 0.6,
        lastModified: new Date(link.createdAt),
      })
    }
  } catch {
    // sitemap should still work without DB access
  }

  return entries
}
