import { DEMO_PROFILE, DEMO_APPEARANCE } from '../../[username]/templates/types'
import ClassicDarkTemplate from '../../[username]/templates/ClassicDark'
import MinimalLightTemplate from '../../[username]/templates/MinimalLight'
import ArabicProTemplate from '../../[username]/templates/ArabicPro'

export const dynamic = 'force-dynamic'

export default async function TemplatePreviewPage({
  params,
}: {
  params: Promise<{ template: string }>
}) {
  const { template } = await params

  const visibleSections = DEMO_APPEARANCE.sections
    .filter((s) => s.visible)
    .map((s) => s.key)

  const props = {
    profile: DEMO_PROFILE,
    appearance: DEMO_APPEARANCE,
    isPro: true,
    visibleSections,
    lang: 'ar' as const,
    theme: 'dark' as const,
  }

  switch (template) {
    case 'minimal-light':
      return <MinimalLightTemplate {...props} />
    case 'arabic-pro':
      return <ArabicProTemplate {...props} />
    case 'classic-dark':
    default:
      return <ClassicDarkTemplate {...props} />
  }
}
