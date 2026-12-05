'use client'

import { useRef, useCallback, useEffect, useState } from 'react'
import { Loader2, MessageCircle, Hash, Plug, Plus, Link2, Copy, Check, Share2, Store, X as XIcon } from 'lucide-react'
import { PlatformTile } from '@/components/platform-icons'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { getSocialState, disconnectSocialAccount, getFacebookPage, setFacebookPage, getLinkedinPage, setLinkedinPage, type SocialState, type FacebookPageState, type LinkedinPageState } from '@/lib/actions/social'
import { createConnectLink, listConnectLinks, revokeConnectLink, type ConnectLinkRow } from '@/lib/actions/connect-links'

// Networks a client can connect through a Request Access link.
const LINKABLE = new Set(['linkedin', 'linkedin_page', 'mastodon', 'slack', 'discord', 'telegram', 'bluesky', 'facebook', 'instagram', 'tiktok', 'threads', 'youtube', 'pinterest', 'reddit', 'twitch', 'wordpress', 'hashnode', 'devto', 'lemmy'])

function MastodonIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="#6364ff" aria-hidden="true">
      <path d="M21.3 13.6c-.3 1.6-2.8 3.3-5.7 3.7-1.5.2-3 .3-4.6.2-2.6-.1-4.6-.6-4.6-.6 0 .3 0 .5.1.7.3 2 2 2.1 3.700 2.200 1.700.1 3.200-.4 3.200-.4l.1 1.500s-1.200.6-3.300.7c-1.200.1-2.600 0-4.300-.5-3.600-1-4.200-5-4.300-9 0-1.200 0-2.300 0-3.200 0-4 2.600-5.200 2.600-5.200C6.600 2 8.800 1.700 11.100 1.700h.1c2.300 0 4.500.3 5.800.9 0 0 2.600 1.200 2.600 5.200 0 0 .1 3-.3 5.800zM17.500 8.400v4.900h-2V8.600c0-1-.4-1.500-1.200-1.500-.9 0-1.300.6-1.300 1.800v2.600h-2V8.900c0-1.200-.4-1.800-1.300-1.800-.8 0-1.200.5-1.200 1.500v4.700h-2V8.400c0-1 .3-1.800.8-2.400.5-.6 1.200-.9 2.100-.9 1 0 1.800.4 2.300 1.200l.5.8.5-.8c.5-.8 1.300-1.200 2.300-1.200.9 0 1.600.3 2.100.9.5.6.8 1.400.8 2.400z" />
    </svg>
  )
}

function BlueskyIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 530" className={className} fill="#1185fe" aria-hidden="true">
      <path d="M135.7 44.3C202.2 94.2 273.6 195.4 300 249.7c26.4-54.3 97.8-155.5 164.3-205.4C512.3 8.3 590-19.5 590 69.2c0 17.7-10.2 148.8-16.1 170.1-20.7 74-96.1 92.9-163.2 81.5 117.3 20 147.1 86.1 82.7 152.2-122.4 125.6-175.9-31.5-189.6-71.8-2.5-7.4-3.7-10.8-3.7-7.9 0-2.9-1.2.5-3.7 7.9-13.7 40.3-67.2 197.4-189.6 71.8-64.4-66.1-34.6-132.2 82.7-152.2-67.1 11.4-142.5-7.5-163.2-81.5C20.2 218 10 86.9 10 69.2 10-19.5 87.700 8.3 135.7 44.3z" />
    </svg>
  )
}

const DESC: Record<string, string> = {
  bluesky: 'Publish posts to your Bluesky profile',
  linkedin: 'Publish posts to your LinkedIn profile',
  x: 'Publish posts to your X profile',
  linkedin_page: 'Publish posts to your LinkedIn company page',
  telegram: 'Publish posts to your Telegram channel',
  mastodon: 'Publish posts to your Mastodon account',
  discord: 'Send posts to a Discord channel',
  slack: 'Send posts to a Slack channel',
  facebook: 'Publish posts to your Facebook page',
  instagram: 'Publish posts to your Instagram account',
}

// Networks on the roadmap: shown with a Coming soon tag, never hidden.
const MORE_SOON: { id: string; name: string }[] = [
  { id: 'nostr', name: 'Nostr' },
  { id: 'whop', name: 'Whop' },
  { id: 'listmonk', name: 'Listmonk' },
]

const SUB: Record<string, string> = {
  bluesky: 'Profile',
  mastodon: 'Account on any server',
  linkedin: 'Personal profile',
  linkedin_page: 'Company page',
  telegram: 'Channel or group',
  discord: 'Server channel',
  slack: 'Workspace channel',
  x: 'Profile',
  reddit: 'Profile or subreddit',
  twitch: 'Channel',
  wordpress: 'Site',
  hashnode: 'Blog',
  devto: 'Profile',
  lemmy: 'Community',
  whatsapp: 'Inbox only - not a publishing destination',
  facebook: 'Page',
  instagram: 'Business or creator',
  tiktok: 'Creator or business',
  threads: 'Profile',
  google_business: 'Local business posts',
}

function NetIcon({ id }: { id: string }) {
  // Brand tiles carry the real logo for every platform we have a mark for.
  if (['tiktok', 'threads', 'youtube', 'pinterest', 'reddit', 'twitch', 'wordpress', 'hashnode', 'devto', 'lemmy'].includes(id)) return <PlatformTile platform={id} className="h-6 w-6 rounded-[6px]" />
  if (id === 'google_business') return <PlatformTile platform="googlebusiness" className="h-6 w-6 rounded-[6px]" />
  if (id === 'whatsapp') return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="#25D366" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.05-.52-.099-.148-.669-1.611-.916-2.206-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
  )
  if (id === 'nostr' || id === 'whop' || id === 'listmonk') {
    const letter = id === 'nostr' ? 'N' : id === 'whop' ? 'W' : 'L'
    return (
      <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[var(--color-surface-secondary)] text-[11px] font-bold text-[var(--color-text-secondary)]" aria-hidden="true">{letter}</span>
    )
  }
  if (id === 'bluesky') return <BlueskyIcon />
  if (id === 'x') return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.59l5.24 6.93 6.07-6.93zm-1.29 19.5h2.04L6.48 3.24H4.3l13.31 17.41z" /></svg>
  if (id === 'telegram') return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="#229ED9" aria-hidden="true"><path d="M11.94 0C5.34 0 0 5.34 0 11.94c0 6.6 5.34 11.94 11.94 11.94 6.6 0 11.94-5.34 11.94-11.94C23.88 5.34 18.54 0 11.94 0zm5.85 8.12l-1.97 9.3c-.15.66-.54.82-1.09.51l-3.01-2.22-1.45 1.4c-.16.16-.3.3-.61.3l.22-3.06 5.57-5.03c.24-.22-.05-.34-.38-.12l-6.88 4.33-2.96-.93c-.64-.2-.66-.64.14-.95l11.57-4.46c.54-.2 1.01.13.85.93z"/></svg>
  if (id === 'linkedin' || id === 'linkedin_page') return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="#0A66C2" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z" /></svg>
  if (id === 'mastodon') return <MastodonIcon />
  if (id === 'discord') return <MessageCircle className="h-6 w-6 text-[#5865F2]" />
  if (id === 'slack') return <Hash className="h-6 w-6 text-[#E01E5A]" />
  if (id === 'facebook') return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="#1877F2" aria-hidden="true"><path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.69.24 2.69.24v2.97h-1.52c-1.49 0-1.96.93-1.96 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" /></svg>
  return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="#E4405F" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="#E4405F" stroke="none" /></svg>
}

export function ConnectAccounts({ workspaceId }: { workspaceId: string }) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [state, setState] = useState<SocialState | null>(null)
  const [flash, setFlash] = useState<'error' | 'connected' | null>(null)
  const [flashMsg, setFlashMsg] = useState('')
  const [busyNet, setBusyNet] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [pendingDisconnect, setPendingDisconnect] = useState<{ netId: string; netName: string; accountIds: string[] } | null>(null)
  const [paywallNet, setPaywallNet] = useState<string | null>(null)
  const [tgOpen, setTgOpen] = useState<'' | 'telegram' | 'discord'>('')
  const [tgChat, setTgChat] = useState('')
  const [tgBusy, setTgBusy] = useState(false)
  const [payBusy, setPayBusy] = useState(false)
  const [billing, setBilling] = useState<{
    enabled: boolean
    pricesKnown: boolean
    prices: { default: number; networks: Record<string, number> }
    credits: string[]
    channels: { accountId: string; network: string; handle: string; status: string; paid: boolean; priceEgp: number; daysLeft?: number | null; inGrace?: boolean; expired?: boolean }[]
  } | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [reqNet, setReqNet] = useState<{ id: string; name: string } | null>(null)
  const [reqBusy, setReqBusy] = useState(false)
  const [reqLink, setReqLink] = useState<{ url: string; expiresAt: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [links, setLinks] = useState<ConnectLinkRow[]>([])
  const [paidFlash, setPaidFlash] = useState(false)
  const [resumeNet, setResumeNet] = useState('')
  const [resumeTriesTick, setResumeTriesTick] = useState(0)
  const [fb, setFb] = useState<FacebookPageState | null>(null)
  const [fbPage, setFbPage] = useState('')
  const [fbBusy, setFbBusy] = useState(false)
  const [li, setLi] = useState<LinkedinPageState | null>(null)
  const [liPage, setLiPage] = useState('')
  const [liBusy, setLiBusy] = useState(false)
  const resumeTries = useRef(0)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    /* eslint-disable react-hooks/set-state-in-effect */
    if (q.get('error')) {
      setFlash('error')
      const why = q.get('msg')
      if (why) setFlashMsg(why)
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    else if (q.get('connected')) setFlash('connected')
    const pw = q.get('paywall')
    if (pw) {
      setSelected(new Set([`net:${pw}`]))
      setPaywallNet(pw)
      try { sessionStorage.setItem('pendingConnect', pw) } catch { /* ignore */ }
    }
    if (q.get('paid')) setPaidFlash(true)
    const resume = q.get('paid') ? (() => { try { return sessionStorage.getItem('pendingConnect') || '' } catch { return '' } })() : ''
    if (resume) {
      try { sessionStorage.removeItem('pendingConnect') } catch { /* ignore */ }
      setResumeNet(resume)
    }
  }, [])

  useEffect(() => {
    let alive = true
    fetch(`/api/channel-billing?workspaceId=${encodeURIComponent(workspaceId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive || !d || typeof d !== 'object') return
        const credits = Array.isArray(d?.credits) ? (d.credits as string[]) : []
        if (resumeNet) {
          if (credits.includes(resumeNet)) {
            setResumeNet('')
            if (resumeNet === 'telegram' || resumeNet === 'discord') { setTgChat(''); setTgOpen(resumeNet) }
            else window.location.assign(`/api/social/${resumeNet}/start?workspaceId=${encodeURIComponent(workspaceId)}`)
            return
          }
          // Webhook may lag the redirect; retry a few times before giving up.
          resumeTries.current += 1
          if (resumeTries.current < 8) {
            setTimeout(() => { if (alive) setResumeTriesTick((n) => n + 1) }, 1500)
          } else {
            setResumeNet('')
          }
        }
        setBilling({
          enabled: !!d.enabled,
          pricesKnown: !!d.pricesKnown,
          prices: { default: Number(d?.prices?.default) || 0, networks: (d?.prices?.networks as Record<string, number>) || {} },
          credits: Array.isArray(d?.credits) ? (d.credits as string[]) : [],
          channels: Array.isArray(d?.channels) ? d.channels : [],
        })
      })
      .catch(() => {})
    return () => { alive = false }
  }, [workspaceId, resumeNet, resumeTriesTick])

  const billableNow = !!billing?.enabled && !!billing?.pricesKnown

  // Sheet rows: connected-but-unpaid channels first, then every available
  // network not yet connected (pay-before-connect).
  const prospectiveRows = (state?.networks || [])
    .filter((n) => n.available && !(state?.accounts || []).some((a) => a.network === n.id) && !(billing?.credits || []).includes(n.id))
    .map((n) => ({ key: `net:${n.id}`, label: n.name, sub: DESC[n.id] || '', price: billing ? (billing.prices.networks[n.id] ?? billing.prices.default) : 0, network: n.id as string | undefined, accountId: undefined as string | undefined }))
  const renewalRows = (billing?.channels || [])
    .filter((c) => c.status === 'active' && !c.paid)
    .map((c) => ({ key: `acc:${c.accountId}`, label: c.network, sub: `@${c.handle}`, price: c.priceEgp, network: undefined as string | undefined, accountId: c.accountId as string | undefined }))
  const sheetRows = [...renewalRows, ...prospectiveRows]
  const effectiveSelected = sheetRows.filter((r) => selected.has(r.key))
  const selectedCount = effectiveSelected.length
  const totalEgp = effectiveSelected.reduce((sum, r) => sum + r.price, 0)

  const toggleSelect = (key: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const paySelected = async () => {
    if (payBusy) return
    const networks = sheetRows.filter((r) => selected.has(r.key) && r.network).map((r) => r.network as string)
    const accountIds = sheetRows.filter((r) => selected.has(r.key) && r.accountId).map((r) => r.accountId as string)
    if (!networks.length && !accountIds.length) return
    setPayBusy(true)
    try {
      const res = await fetch('/api/channel-billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId, networks, accountIds }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.checkoutUrl) { window.location.assign(data.checkoutUrl); return }
      toast('error', data.error || t('Could not start the payment. Please try again.'))
    } catch {
      toast('error', t('Could not start the payment. Please try again.'))
    }
    setPayBusy(false)
  }

  const load = useCallback(async () => {
    const r = await getSocialState(workspaceId)
    if (r.ok) setState(r.data)
    else toast('error', r.error)
  }, [workspaceId, toast])
  const loadLinks = useCallback(async () => {
    const r = await listConnectLinks(workspaceId)
    if (r.ok) setLinks(r.data)
  }, [workspaceId])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); void loadLinks() }, [load, loadLinks])

  // Facebook publishes to a Page, so a connected Facebook needs one chosen.
  const hasFacebook = !!state?.accounts.some((a) => a.network === 'facebook')
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (!hasFacebook) return
    getFacebookPage(workspaceId).then((r) => {
      if (r.ok && r.data.served) {
        setFb(r.data)
        setFbPage(r.data.selectedPageId || '')
      }
    })
  }, [hasFacebook, workspaceId])

  // LinkedIn through Upload-Post posts as the member unless a company Page is pinned.
  const hasLinkedin = !!state?.accounts.some((a) => a.network === 'linkedin')
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (!hasLinkedin) return
    getLinkedinPage(workspaceId).then((r) => {
      if (r.ok && r.data.served) {
        setLi(r.data)
        setLiPage(r.data.selectedPageId || '')
      }
    })
  }, [hasLinkedin, workspaceId])

  const saveLiPage = async () => {
    if (liBusy) return
    setLiBusy(true)
    const r = await setLinkedinPage(workspaceId, liPage || null)
    setLiBusy(false)
    if (!r.ok) {
      toast('error', r.error)
      return
    }
    setLi((prev) => (prev ? { ...prev, selectedPageId: r.data.selectedPageId, selectedPageName: r.data.selectedPageName } : prev))
    toast('success', t('Saved'))
  }

  const openRequest = async (id: string, name: string) => {
    setReqNet({ id, name })
    setReqLink(null)
    setCopied(false)
    setReqBusy(true)
    const r = await createConnectLink(workspaceId, id)
    setReqBusy(false)
    if (r.ok) { setReqLink({ url: r.data.url, expiresAt: r.data.expiresAt }); void loadLinks() }
    else { setReqNet(null); toast('error', r.error || t('Could not create the link.')) }
  }
  const copyLink = async () => {
    if (!reqLink) return
    try { await navigator.clipboard.writeText(reqLink.url); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { toast('error', t('Could not copy the link.')) }
  }
  const revokeLink = async (id: string) => {
    const r = await revokeConnectLink(workspaceId, id)
    if (r.ok) { toast('success', t('Link revoked')); void loadLinks() } else toast('error', r.error || t('Could not revoke the link.'))
  }

  if (!state) return <Card className="p-6"><Loader2 className="h-5 w-5 animate-spin" /></Card>

  const connectedNets = state.networks.filter((n) => state.accounts.some((a) => a.network === n.id))
  const unconnectedNets = state.networks.filter((n) => !state.accounts.some((a) => a.network === n.id))

  const connect = (netId: string) => {
    const net = state?.networks.find((n) => n.id === netId)
    // Upload-Post serves these networks: one hosted connect page for every platform.
    if (net?.via === 'uploadpost') {
      window.location.assign(`/api/social/uploadpost/start?workspaceId=${encodeURIComponent(workspaceId)}&network=${encodeURIComponent(netId)}`)
      return
    }
    if (netId === 'telegram' || netId === 'discord') { setTgChat(''); setTgOpen(netId); return }
    window.location.assign(`/api/social/${netId}/start?workspaceId=${encodeURIComponent(workspaceId)}`)
  }

  const submitTelegram = async () => {
    if (tgBusy || !tgChat.trim()) return
    setTgBusy(true)
    try {
      const res = await fetch(`/api/social/${tgOpen}/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId, chat: tgChat.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setTgOpen('')
        setFlash('connected')
        void load()
        return
      }
      if (res.status === 402) {
        const net = tgOpen
        setTgOpen('')
        setSelected(new Set([`net:${net}`]))
        setPaywallNet(net)
        return
      }
      toast('error', data.error || t('Could not connect the account. Please try again.'))
    } catch {
      toast('error', t('Could not connect the account. Please try again.'))
    }
    setTgBusy(false)
  }

  const toggle = (netId: string, netName: string, on: boolean, accountIds: string[]) => {
    if (!on) { connect(netId); return }
    setPendingDisconnect({ netId, netName, accountIds })
  }

  const confirmDisconnect = async () => {
    if (!pendingDisconnect) return
    const { netId, accountIds } = pendingDisconnect
    setBusyNet(netId)
    for (const id of accountIds) {
      const r = await disconnectSocialAccount(workspaceId, id)
      if (!r.ok) { toast('error', r.error || 'Failed'); break }
    }
    await load()
    setBusyNet('')
    setPendingDisconnect(null)
  }

  const saveFbPage = async () => {
    if (!fbPage || fbBusy) return
    setFbBusy(true)
    const r = await setFacebookPage(workspaceId, fbPage)
    setFbBusy(false)
    if (!r.ok) {
      toast('error', r.error)
      return
    }
    setFb((prev) => (prev ? { ...prev, selectedPageId: r.data.selectedPageId, selectedPageName: r.data.selectedPageName } : prev))
    toast('success', t('Saved'))
  }

  return (
    <div className="space-y-6">
      {flash === 'error' && (
        <div role="alert" className="rounded-[14px] border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 p-4 text-sm text-[var(--color-danger)]">{flashMsg || t('Could not connect the account. Please try again.')}</div>
      )}
      {flash === 'connected' && (
        <div role="status" className="rounded-[14px] border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 p-4 text-sm text-[var(--color-success)]">{t('Account connected')}</div>
      )}
      {(billing?.channels || []).some((c) => c.status === 'active' && (c.inGrace || c.expired || (c.paid && c.daysLeft != null && c.daysLeft <= 5))) && billableNow && (
        <div role="status" className="rounded-[14px] border border-[var(--color-warning,#d97706)]/40 bg-[var(--color-warning,#d97706)]/10 p-4 text-sm text-[var(--color-text-primary)]">
          {(billing?.channels || []).filter((c) => c.status === 'active' && (c.inGrace || c.expired || (c.paid && c.daysLeft != null && c.daysLeft <= 5))).map((c) => (
            <p key={c.accountId}>{c.network} @{c.handle}: {c.expired ? t('Publishing paused. Renew to resume. Your content is kept.') : c.inGrace ? t('Pass ended. Still publishing for a few days. Renew now.') : t('Pass ends soon. Renew to keep publishing.')}</p>
          ))}
        </div>
      )}
      {fb?.served && (
        <div className="flex flex-col gap-3 rounded-[18px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:flex-row sm:items-center sm:gap-4" data-qa="facebook-page-card">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1877F2]" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="#fff"><path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.69.24 2.69.24v2.97h-1.52c-1.49 0-1.96.93-1.96 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" /></svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Facebook Page')}</p>
            <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
              {t('Facebook posts publish to a Page. Choose the Page they should go to.')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <select
              value={fbPage}
              onChange={(e) => setFbPage(e.target.value)}
              className="min-w-[200px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-sm"
              data-qa="facebook-page-select"
            >
              <option value="">{t('Choose a Page')}</option>
              {(fb.pages || []).map((pg) => (
                <option key={pg.id} value={pg.id}>{pg.name}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={!fbPage || fbBusy}
              onClick={saveFbPage}
              className="cursor-pointer rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              data-qa="facebook-page-save"
            >
              {fbBusy ? t('Saving') : t('Save')}
            </button>
            {fb.selectedPageName && (
              <span className="text-xs text-[var(--color-text-secondary)]">{t('Current Page')}: {fb.selectedPageName}</span>
            )}
          </div>
        </div>
      )}
      {li?.served && (
        <div className="flex flex-col gap-3 rounded-[18px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:flex-row sm:items-center sm:gap-4" data-qa="linkedin-page-card">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0A66C2]" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="#fff"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z" /></svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">{t('LinkedIn: profile or company Page')}</p>
            <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
              {t('Choose where LinkedIn posts go: your own profile, or one company Page you manage.')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <select
              value={liPage}
              onChange={(e) => setLiPage(e.target.value)}
              className="min-w-[200px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-sm"
              data-qa="linkedin-page-select"
            >
              <option value="">{t('Personal profile')}</option>
              {(li.pages || []).map((pg) => (
                <option key={pg.id} value={pg.id}>{pg.name}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={liBusy || liPage === (li.selectedPageId || '')}
              onClick={saveLiPage}
              className="cursor-pointer rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              data-qa="linkedin-page-save"
            >
              {liBusy ? t('Saving') : t('Save')}
            </button>
            <span className="text-xs text-[var(--color-text-secondary)]">{t('Posting as')}: {li.selectedPageName || t('Personal profile')}</span>
          </div>
          {li.pages.length === 0 && <p className="mt-2 text-xs text-[var(--color-text-muted)]">{t('No company Pages found. You need an admin role on the Page in LinkedIn.')}</p>}
        </div>
      )}
      {paidFlash && (
        <div role="status" className="rounded-[14px] border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 p-4 text-sm text-[var(--color-success)]">{t('Payment received. Connect your channels now.')}</div>
      )}
      {paywallNet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={t('Channel pass')}>
          <Card className="w-full max-w-md p-6">
            <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Channel pass')}</h3>
            <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{t('Every channel publishes with its own monthly pass. Plans only set limits.')}</p>
            <p className="mt-4 text-sm font-medium text-[var(--color-text-primary)]">{t('Select the channels you want to pay for')}</p>
            <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
              {sheetRows.map((r) => (
                <li key={r.key}>
                  <button
                    type="button"
                    onClick={() => toggleSelect(r.key)}
                    className="flex w-full items-center gap-3 rounded-xl border border-[var(--color-border)] px-3.5 py-2.5 text-start transition-colors hover:bg-[var(--color-surface-secondary)]/40 cursor-pointer"
                  >
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${selected.has(r.key) ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white' : 'border-[var(--color-border)]'}`}>
                      {selected.has(r.key) && <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M2 6.5 4.8 9 10 3.5" /></svg>}
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)]"><NetIcon id={r.network || r.label} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold capitalize text-[var(--color-text-primary)]">{r.label}</span>
                      {r.sub && <span className="block truncate text-xs text-[var(--color-text-muted)]" dir="auto">{t(r.sub)}</span>}
                    </span>
                    <span className="shrink-0 text-sm font-bold tabular-nums text-[var(--color-text-primary)]">{r.price} {t('EGP')}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 px-4 py-3">
              <span className="text-sm font-medium text-[var(--color-text-muted)]">{t('Total')}</span>
              <span className="text-lg font-bold tabular-nums text-[var(--color-text-primary)]">{totalEgp} {t('EGP / month')}</span>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button type="button" onClick={() => setPaywallNet(null)} className="rounded-full px-4 py-2 text-sm font-medium text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)] cursor-pointer">
                {t('Not now')}
              </button>
              <button
                type="button"
                onClick={() => void paySelected()}
                disabled={payBusy || selectedCount === 0}
                className="flex items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                {payBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('Pay selected')}{selectedCount > 0 ? ` (${selectedCount})` : ''}
              </button>
            </div>
          </Card>
        </div>
      )}
      <Card className="p-0">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] p-6">
          <div>
            <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Connected Apps')}</h3>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">{t('These accounts belong to this workspace only. Every other workspace connects its own.')}</p>
            {!state.canManage && (
              <p className="mt-2 text-xs text-[var(--color-warning)]">{t('Only the workspace owner or a manager can connect or change accounts.')}</p>
            )}
          </div>
          {state.canManage && (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              aria-expanded={showAdd}
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 px-3.5 text-xs font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-secondary)] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {t('Add channel')}
            </button>
          )}
        </div>

        {showAdd && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={t('Connect a New Channel')} data-qa="add-app-panel" onClick={(e) => { if (e.target === e.currentTarget) setShowAdd(false) }}>
            <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[24px] bg-[var(--color-surface)] shadow-xl sm:rounded-[24px]">
              <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] px-6 py-5">
                <div>
                  <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{t('Connect a New Channel')}</h3>
                  <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{t('Pick a network. You sign in on its own page.')}</p>
                </div>
                <button type="button" onClick={() => setShowAdd(false)} aria-label={t('Close')} className="cursor-pointer rounded-full p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"><XIcon className="h-5 w-5" /></button>
              </div>
              <div className="overflow-y-auto p-4 sm:p-6">
                {unconnectedNets.length === 0 && (
                  <p className="pb-4 text-xs text-[var(--color-text-muted)]">{t('All available apps are connected.')}</p>
                )}
                <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3">
                  {[...unconnectedNets, ...MORE_SOON.filter((m) => !state.networks.some((n) => n.id === m.id)).map((m) => ({ ...m, available: false }))].map((n) => {
                    const hasCredit = !!billing?.credits?.includes(n.id)
                    const selectable = billableNow && n.available && !hasCredit
                    const rowKey = `net:${n.id}`
                    const isSel = selected.has(rowKey)
                    return (
                      <div key={n.id} className={`relative flex flex-col rounded-[16px] border p-3.5 transition-colors ${isSel ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5' : 'border-[var(--color-border)]'} ${n.available ? 'hover:bg-[var(--color-surface-secondary)]/40' : 'border-dashed opacity-70'}`}>
                        <button
                          type="button"
                          disabled={!n.available || busyNet === n.id}
                          onClick={() => (selectable ? toggleSelect(rowKey) : connect(n.id))}
                          aria-label={`${t('Connect')} ${n.name}`}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-start disabled:cursor-not-allowed"
                        >
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)]"><NetIcon id={n.id} /></span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">{n.name}</span>
                              {!n.available && <span className="rounded-md border border-[var(--color-border)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-text-muted)]">{t('Coming soon')}</span>}
                              {hasCredit && <span className="rounded-md border border-[var(--color-success)]/50 px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-success)]">{t('Paid')}</span>}
                            </span>
                            <span className="mt-0.5 block text-xs text-[var(--color-text-muted)]" dir="auto">{t(SUB[n.id] || DESC[n.id] || '')}</span>
                          </span>
                          {busyNet === n.id && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--color-primary)]" />}
                          {selectable && (
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${isSel ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white' : 'border-[var(--color-border)]'}`}>
                              {isSel && <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M2 6.5 4.8 9 10 3.5" /></svg>}
                            </span>
                          )}
                        </button>
                        {(selectable && billing) || (state.canManage && n.available && LINKABLE.has(n.id) && (hasCredit || !billableNow)) ? (
                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3">
                            {selectable && billing ? (
                              <span className="text-sm font-bold tabular-nums text-[var(--color-text-primary)]">{billing.prices.networks[n.id] ?? billing.prices.default} {t('EGP')}</span>
                            ) : <span />}
                            {state.canManage && n.available && LINKABLE.has(n.id) && (hasCredit || !billableNow) && (
                              <button
                                type="button"
                                onClick={() => void openRequest(n.id, n.name)}
                                aria-label={`${t('Request access')} ${n.name}`}
                                data-qa={`request-access-${n.id}`}
                                className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 px-3 text-xs font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/20"
                              >
                                <Link2 className="h-3.5 w-3.5" />
                                {t('Request access')}
                              </button>
                            )}
                          </div>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              </div>
              {billableNow && selectedCount > 0 && (
                <div className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30 px-6 py-4" data-qa="pay-selected-bar">
                  <span className="text-sm font-medium text-[var(--color-text-muted)]">{selectedCount} {t('selected')} · {totalEgp} {t('EGP / month')}</span>
                  <button
                    type="button"
                    onClick={() => setPaywallNet('multi')}
                    className="flex items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
                  >
                    {t('Pay selected')} ({selectedCount})
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {connectedNets.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center" data-qa="no-accounts">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)]"><Plug className="h-6 w-6" /></span>
            <p className="text-base font-semibold text-[var(--color-text-primary)]">{t('Connect your first channel')}</p>
            <p className="max-w-sm text-sm text-[var(--color-text-muted)]">{t('Link a social account so MarketOS can publish your posts. Bluesky and Mastodon need no approval.')}</p>
            {state.canManage && (
              <button type="button" onClick={() => setShowAdd(true)} className="mt-1 flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90">
                <Plus className="h-4 w-4" />{t('Connect a New Channel')}
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {connectedNets.map((n) => {
              const mine = state.accounts.filter((a) => a.network === n.id)
              const on = mine.length > 0
              const canToggle = n.available && state.canManage && busyNet !== n.id
              return (
                <li key={n.id} className="flex items-center gap-4 px-6 py-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]"><NetIcon id={n.id} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[15px] font-semibold text-[var(--color-text-primary)]">{n.name}</p>
                      {on && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 px-2 py-0.5 text-[11px] font-medium text-[var(--color-success)]">
                          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 6.4 4.7 9 10 3.4" /></svg>
                          {t('Connected')}
                        </span>
                      )}
                      {mine.some((a) => a.status !== 'active') && <span className="rounded-md border border-[var(--color-warning)]/50 px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-warning)]">{t('Reconnect needed')}</span>}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">
                      <span dir="ltr" className="inline-block">{mine.map((a) => `@${a.handle}`).join(', ')}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-label={`${on ? t('Disconnect') : t('Connect')} ${n.name}`}
                    disabled={!canToggle}
                    onClick={() => void toggle(n.id, n.name, on, mine.map((a) => a.id))}
                    className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${on ? 'bg-[var(--color-success)]' : 'bg-[var(--color-border)]'}`}
                  >
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'start-[22px]' : 'start-0.5'}`} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
      {state.canManage && links.length > 0 && (
        <Card className="p-0" data-qa="access-links">
          <div className="border-b border-[var(--color-border)] p-6">
            <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Client access links')}</h3>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">{t('Each link works once and expires after 24 hours. Revoke one any time.')}</p>
          </div>
          <ul className="divide-y divide-[var(--color-border)]">
            {links.map((l) => (
              <li key={l.id} className="flex items-center gap-3 px-6 py-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)]"><NetIcon id={l.network} /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold capitalize text-[var(--color-text-primary)]">{l.network.replace('_', ' ')}{l.connectedHandle ? <span className="font-normal text-[var(--color-text-muted)]" dir="auto"> · {l.connectedHandle}</span> : null}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">{new Date(l.usedAt || l.expiresAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</p>
                </div>
                <span className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${l.status === 'active' ? 'border-[var(--color-primary)]/50 text-[var(--color-primary)]' : l.status === 'used' ? 'border-[var(--color-success)]/50 text-[var(--color-success)]' : 'border-[var(--color-border)] text-[var(--color-text-muted)]'}`}>
                  {l.status === 'active' ? t('Active') : l.status === 'used' ? t('Used') : l.status === 'expired' ? t('Expired') : t('Revoked')}
                </span>
                {l.status === 'active' && (
                  <button type="button" onClick={() => void revokeLink(l.id)} className="cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium text-[var(--color-danger)] transition-colors hover:bg-[var(--color-danger)]/10">{t('Revoke')}</button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
      {reqNet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={t('Request access')} data-qa="request-access-dialog">
          <Card className="w-full max-w-md p-6">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{t('Request access')} · {reqNet.name}</h3>
              <button type="button" onClick={() => setReqNet(null)} aria-label={t('Close')} className="cursor-pointer rounded-full p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"><XIcon className="h-5 w-5" /></button>
            </div>
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">{t('Send this link to your client. They connect their own channel without a MarketOS account.')}</p>
            {reqBusy || !reqLink ? (
              <div className="mt-6 flex justify-center"><Loader2 className="h-5 w-5 animate-spin" /></div>
            ) : (
              <>
                <input readOnly value={reqLink.url} dir="ltr" onFocus={(e) => e.currentTarget.select()} aria-label={t('Link')} data-qa="request-access-url" className="mt-4 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 px-4 py-2.5 text-xs text-[var(--color-text-primary)] outline-none" />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => void copyLink()} className="flex cursor-pointer items-center gap-2 rounded-full bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90">
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? t('Copied') : t('Copy link')}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${t('Please connect your {network} so we can publish for you. The link works once and expires in 24 hours:', { network: reqNet.name })} ${reqLink.url}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-full border border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-secondary)]"
                  >
                    <Share2 className="h-4 w-4" />{t('Share on WhatsApp')}
                  </a>
                </div>
                <p className="mt-4 text-xs leading-relaxed text-[var(--color-text-muted)]">{t('Works once and expires in 24 hours. It dies the moment your client connects. You will be notified.')}</p>
              </>
            )}
          </Card>
        </div>
      )}
      {tgOpen !== '' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={tgOpen === 'discord' ? t('Connect Discord') : t('Connect Telegram')}>
          <Card className="w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{tgOpen === 'discord' ? t('Connect Discord') : t('Connect Telegram')}</h3>
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">{tgOpen === 'discord' ? t('Invite the MarketOS bot to your server, then paste the channel link (right-click the channel, Copy Link) or channel ID here.') : t('Add @marketosapp_bot as an admin to your channel or group, then paste its @username or t.me link here.')}</p>
            <input
              type="text"
              value={tgChat}
              onChange={(e) => setTgChat(e.target.value)}
              placeholder={tgOpen === 'discord' ? 'https://discord.com/channels/...' : '@mychannel'}
              dir="ltr"
              className="mt-4 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2.5 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
            />
            <div className="mt-5 flex items-center justify-end gap-2">
              <button type="button" onClick={() => setTgOpen('')} className="rounded-full px-4 py-2 text-sm font-medium text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)] cursor-pointer">
                {t('Cancel')}
              </button>
              <button
                type="button"
                disabled={tgBusy || !tgChat.trim()}
                onClick={() => void submitTelegram()}
                className="flex items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                {tgBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('Connect channel')}
              </button>
            </div>
          </Card>
        </div>
      )}
      <ConfirmDialog
        open={pendingDisconnect !== null}
        onClose={() => setPendingDisconnect(null)}
        onConfirm={() => void confirmDisconnect()}
        title={pendingDisconnect ? `${t('Disconnect')} ${pendingDisconnect.netName}?` : ''}
        message={t('Posts will no longer be published to this account. You can reconnect it anytime.')}
        confirmLabel={t('Disconnect')}
        variant="danger"
        loading={pendingDisconnect !== null && busyNet === pendingDisconnect.netId}
      />
    </div>
  )
}
