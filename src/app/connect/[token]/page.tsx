import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { rpcPublic } from '@/lib/api-client'
import { connectLinkIp } from '@/lib/connect-link-client-ip'
import { ConnectClient, type LinkInfo } from './ConnectClient'

// Private by design: never cached, never indexed, never leaks the token as a referrer.
export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Connect your channel',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
}

export default async function ConnectLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const ip = connectLinkIp(await headers())
  let info: LinkInfo = { valid: false }
  try {
    info = await rpcPublic<LinkInfo>('connect-links', 'connectLinkInfo', String(token).slice(0, 80), ip)
  } catch {
    info = { valid: false }
  }
  return <ConnectClient token={String(token).slice(0, 80)} info={info} />
}
