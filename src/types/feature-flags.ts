export interface FeatureFlag {
  id: string
  key: string
  value: boolean
  description: string | null
  created_at: string
  updated_at: string
}

export interface FeatureFlagCreateData {
  key: string
  value: boolean
  description?: string
}

export interface FeatureFlagUpdateData {
  value?: boolean
  description?: string
}
