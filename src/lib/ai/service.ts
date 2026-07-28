import type { AiInput, AiOutput, AiProvider } from './types'
import { MockAiProvider } from './mock'

let provider: AiProvider | null = null

async function getNaraRouterProvider(): Promise<AiProvider | null> {
  try {
    const { createNaraRouterProvider } = await import('./nara')
    return createNaraRouterProvider()
  } catch {
    return null
  }
}

async function getProvider(): Promise<AiProvider> {
  if (provider) return provider

  const naraRouter = await getNaraRouterProvider()
  if (naraRouter) {
    provider = naraRouter
    return provider
  }

  provider = new MockAiProvider()
  return provider
}

export async function generateAiSuggestions(input: AiInput): Promise<AiOutput> {
  const p = await getProvider()
  return p.generate(input)
}
