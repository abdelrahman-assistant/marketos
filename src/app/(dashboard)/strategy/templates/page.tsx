import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { StrategyTemplatesGallery } from '@/components/strategy-studio/StrategyTemplatesGallery'
import '@/styles/strategy-editor.css'

export const metadata = {
  title: 'قوالب الاستراتيجيات | MarketOS',
  description: 'ابدأ استراتيجيتك من قالب جاهز بالعربية: السوشيال ميديا، المحتوى، العلامة، المطاعم، العقارات والمزيد.',
}

export default async function StrategyTemplatesPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: workspaces } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user?.id)
    .is('deleted_at', null)
    .limit(1)

  const workspaceId = workspaces?.[0]?.id || null

  if (!workspaceId) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">
          أنشئ مساحة عمل أولاً للبدء.
        </p>
      </div>
    )
  }

  return <StrategyTemplatesGallery workspaceId={workspaceId} />
}
