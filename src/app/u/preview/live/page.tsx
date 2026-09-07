'use client'

import { useEffect, useState } from 'react'
import ClassicDarkTemplate from '../../[username]/templates/ClassicDark'
import { DEMO_PROFILE, DEMO_APPEARANCE, type TemplateProps } from '../../[username]/templates/types'

export const dynamic = 'force-dynamic'

interface LiveDraft {
  template: string
  profile: typeof DEMO_PROFILE
  appearance: typeof DEMO_APPEARANCE
  visibleSections: string[]
  isPro: boolean
}

const DEMO_DRAFT: LiveDraft = {
  template: 'classic-dark',
  profile: DEMO_PROFILE,
  appearance: DEMO_APPEARANCE,
  visibleSections: ['hero', ...DEMO_APPEARANCE.sections.filter((s) => s.visible && s.key !== 'hero' && s.key !== 'contact').map((s) => s.key), 'contact'],
  isPro: true,
}

export default function LivePreviewPage() {
  const [draft, setDraft] = useState<LiveDraft | null>(null)
  const [view, setView] = useState<{ lang: 'ar' | 'en'; theme: 'light' | 'dark' }>({ lang: 'ar', theme: 'light' })

  useEffect(() => {
    let parsed: LiveDraft | null = null
    try {
      const raw = sessionStorage.getItem('marketos-live-draft:v1')
      if (raw) {
        const v = JSON.parse(raw) as LiveDraft
        if (v && typeof v === 'object' && v.profile && Array.isArray(v.visibleSections)) parsed = v
      }
    } catch {
      parsed = null
    }
    setDraft(parsed ?? DEMO_DRAFT)

    try {
      const sp = new URLSearchParams(window.location.search)
      setView({
        lang: sp.get('lang') === 'en' ? 'en' : 'ar',
        theme: sp.get('theme') === 'dark' ? 'dark' : 'light',
      })
    } catch {
      // ignore
    }
  }, [])

  if (!draft) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif', color: '#6b7280', background: '#ffffff' }}>
        جارٍ تحميل المعاينة…
      </div>
    )
  }

  const props: TemplateProps = {
    profile: draft.profile,
    appearance: draft.appearance,
    isPro: draft.isPro,
    visibleSections: draft.visibleSections,
    lang: view.lang,
    theme: view.theme,
  }

  return <ClassicDarkTemplate {...props} />
}
