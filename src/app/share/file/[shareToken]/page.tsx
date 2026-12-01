import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getMediaFileByShareToken } from '@/lib/actions/mediaFile'
import { getPlatformName } from '@/lib/platform'
import { getServerLang, makeServerT } from '@/lib/i18n/server'
import { FileShareClient } from './FileShareClient'

// Public page: cache the rendered route for 60s (ISR) instead of
// rendering on every hit; content edits reappear within a minute.
export const revalidate = 60

interface Props {
  params: Promise<{ shareToken: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { shareToken } = await params
  const [file, platformName, lang] = await Promise.all([
    getMediaFileByShareToken(shareToken).then((r) => r.data ?? null),
    getPlatformName(),
    getServerLang(),
  ])
  const t = makeServerT(lang)

  if (!file) return { title: t('File not found') }

  return {
    title: `${file.filename} — ${platformName}`,
    description: `${t('View and download')} ${file.filename} ${t('shared via')} ${platformName}.`,
    openGraph: {
      title: `${file.filename} — ${platformName}`,
      description: `${t('View and download')} ${file.filename}`,
      type: 'website',
      images: file.mimeType.startsWith('image/') ? [{ url: file.publicUrl }] : undefined,
    },
  }
}

export default async function FileSharePage({ params }: Props) {
  const { shareToken } = await params
  const [file, platformName] = await Promise.all([
    getMediaFileByShareToken(shareToken).then((r) => r.data ?? null),
    getPlatformName(),
  ])

  if (!file) return notFound()

  return (
    <FileShareClient
      file={file}
      platformName={platformName}
      registerUrl="/register"
    />
  )
}
