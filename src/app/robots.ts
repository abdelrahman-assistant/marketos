import type { MetadataRoute } from 'next'
import { getAppUrl } from '@/lib/urls'

/** Private app surfaces no crawler should index, AI or classic. */
const PRIVATE = ['/content', '/calendar', '/settings', '/api/', '/connect/', '/workspace', '/admin', '/uploads/']

/** Answer engines get the public pages on purpose: they are how people find us. */
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
]

export default function robots(): MetadataRoute.Robots {
  const base = getAppUrl()
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/share/', '/register', '/login', '/what-is-marketos', '/llms.txt'],
        disallow: PRIVATE,
      },
      {
        userAgent: AI_CRAWLERS,
        allow: ['/', '/share/', '/register', '/login', '/what-is-marketos', '/llms.txt'],
        disallow: PRIVATE,
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}
