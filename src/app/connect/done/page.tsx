import type { Metadata } from 'next'
import { DoneClient } from './DoneClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Connect your channel', robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default async function ConnectDonePage({ searchParams }: { searchParams: Promise<{ s?: string; n?: string }> }) {
  const sp = await searchParams
  return <DoneClient ok={sp.s === 'ok'} />
}
