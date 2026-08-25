import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { MediaPageClient } from './MediaPageClient'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


export default async function MediaPage() {
  const t = makeServerT(await getServerLang())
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
      <div>
        <h1 className="text-xl font-bold text-[var(--color-text-primary)] mb-6">{t('Media')}</h1>
        <div className="flex flex-col items-center justify-center py-16">
          <p className="text-sm text-[var(--color-text-muted)]">{t('No workspace found. Create one first.')}</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Media')}</h1>
      </div>
      <MediaPageClient workspaceId={workspaceId} />
    </div>
  )
}
