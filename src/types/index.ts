export interface Workspace {
  id: string
  name: string
  owner_id: string
  settings: Record<string, unknown>
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface Profile {
  id: string
  display_name: string | null
  avatar_url: string | null
  created_at: string
}

export interface Content {
  id: string
  workspace_id: string
  title: string
  caption: string
  platform: 'instagram' | 'facebook' | 'linkedin' | 'tiktok' | 'x' | 'threads'
  status: 'idea' | 'draft' | 'ready' | 'scheduled' | 'published' | 'archived'
  campaign: string
  tags: string[]
  media_urls: string[]
  scheduled_at: string | null
  published_at: string | null
  metadata: Record<string, unknown>
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface SharedLink {
  id: string
  workspace_id: string
  slug: string
  is_active: boolean
  created_at: string
}

export interface Strategy {
  id: string
  workspace_id: string
  brand_name: string
  industry: string
  description: string
  website: string
  logo_url: string
  goals: Record<string, unknown>
  audience: Record<string, unknown>
  brand_voice: Record<string, unknown>
  content_pillars: Record<string, unknown>[]
  competitors: Record<string, unknown>[]
  is_complete: boolean
  created_at: string
  updated_at: string
}
