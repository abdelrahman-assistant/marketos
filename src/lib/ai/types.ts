export type AiActionType =
  | 'caption'
  | 'hashtags'
  | 'hook'
  | 'improve'
  | 'analytics'
  | 'strategy'

export interface AiInput {
  brandContext: string
  contentDraft: string
  title: string
  platform: string
  actionType: AiActionType
  language?: string
}

export interface AiOutput {
  suggestions: string[]
  model: string
  latencyMs: number
}

export interface AiProvider {
  generate(input: AiInput): Promise<AiOutput>
}
