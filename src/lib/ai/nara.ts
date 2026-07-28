import type { AiInput, AiOutput, AiProvider } from './types'

const NARA_ROUTER_URL = process.env.NEXT_PUBLIC_NARA_ROUTER_URL || ''

export function createNaraRouterProvider(): AiProvider | null {
  if (!NARA_ROUTER_URL) return null

  return {
    async generate(input: AiInput): Promise<AiOutput> {
      const start = Date.now()

      const response = await fetch(`${NARA_ROUTER_URL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand_context: input.brandContext,
          content_draft: input.contentDraft,
          title: input.title,
          platform: input.platform,
          action_type: input.actionType,
        }),
      })

      if (!response.ok) {
        throw new Error(`NaraRouter returned ${response.status}`)
      }

      const data = await response.json()

      return {
        suggestions: data.suggestions || [],
        model: data.model || 'nara-v1',
        latencyMs: Date.now() - start,
      }
    },
  }
}
