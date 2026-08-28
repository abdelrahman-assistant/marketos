import type { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'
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
    const links = await prisma.sharedLink.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: { slug: true, createdAt: true },
    })

    for (const link of links) {
      entries.push({
        url: `${baseUrl}/share/${link.slug}`,
        changeFrequency: 'daily',
        priority: 0.6,
        lastModified: link.createdAt,
      })
    }
  } catch {
    // sitemap should still work without DB access
  }

  return entries
}
