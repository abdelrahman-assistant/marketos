import { MediaPageClient } from '@/app/(dashboard)/media/MediaPageClient'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceMediaPage({ params }: PageProps) {
  const t = makeServerT(await getServerLang())
  const { id } = await params

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Media')}</h1>
      </div>
      <MediaPageClient workspaceId={id} />
    </div>
  )
}