'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'

const initialFlags: { key: string; label: string; description: string; enabled: boolean }[] = [
  { key: 'ai_content', label: 'AI Content Generation', description: 'Enable AI-powered content generation for all workspaces', enabled: true },
  { key: 'team_collab', label: 'Team Collaboration', description: 'Allow workspace member invites and role management', enabled: true },
  { key: 'analytics', label: 'Advanced Analytics', description: 'Show detailed analytics dashboards', enabled: true },
  { key: 'publishing', label: 'Social Publishing', description: 'Enable direct publishing to social platforms', enabled: true },
  { key: 'monetization', label: 'Monetization', description: 'Allow subscription-based monetization features', enabled: true },
  { key: 'media_library', label: 'Media Library', description: 'Enable Cloudinary media upload and management', enabled: true },
  { key: 'referrals', label: 'Referral System', description: 'Enable user referral and acquisition features', enabled: false },
  { key: 'dark_mode', label: 'Dark Mode', description: 'Allow theme switching to dark mode', enabled: true },
]

export default function OwnerFeatureFlagsPage() {
  const [flags, setFlags] = useState(initialFlags)

  return (
    <div>
      <OwnerPageHeader title="Feature Flags" description="Toggle platform features on or off." />
      <div className="space-y-3">
        {flags.map((f) => (
          <Card key={f.key}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[var(--color-text-primary)]">{f.label}</p>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{f.description}</p>
              </div>
              <button
                onClick={() => setFlags((prev) => prev.map((ff) => ff.key === f.key ? { ...ff, enabled: !ff.enabled } : ff))}
                className={`relative w-10 h-5 rounded-full transition-colors ${f.enabled ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${f.enabled ? 'translate-x-5' : ''}`} />
              </button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
