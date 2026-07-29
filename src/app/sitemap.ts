import type { MetadataRoute } from 'next'
import { createClient } from '@supabase/supabase-js'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://marketos.com'

  const entries: MetadataRoute.Sitemap = [
    { url: baseUrl, changeFrequency: 'monthly', priority: 1 },
    { url: `${baseUrl}/register`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/login`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/plans`, changeFrequency: 'monthly', priority: 0.7 },
  ]

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    )

    const { data: links } = await supabase
      .from('shared_links')
      .select('slug, created_at')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(50)

    if (links) {
      for (const link of links) {
        entries.push({
          url: `${baseUrl}/share/${link.slug}`,
          changeFrequency: 'daily',
          priority: 0.6,
          lastModified: link.created_at ? new Date(link.created_at) : undefined,
        })
      }
    }
  } catch {
    // sitemap should still work without DB access
  }

  return entries
}
