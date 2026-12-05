'use client'

import { useState } from 'react'
import { AlertTriangle, ArrowRight, Loader2, LockKeyhole, ShieldCheck, TimerReset } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { PlatformTile } from '@/components/platform-icons'
import { ConnectShell } from '../ConnectShell'

export type LinkInfo =
  | { valid: false; limited?: boolean }
  | { valid: true; via?: 'uploadpost' | 'native'; network: string; networkName: string; workspaceName: string; expiresAt: string }

const TILE: Record<string, string> = { linkedin: 'linkedin', linkedin_page: 'linkedin', mastodon: 'mastodon', slack: 'slack', discord: 'discord', telegram: 'telegram', bluesky: 'bluesky' }
const PASTE = new Set(['telegram', 'discord', 'bluesky'])

const field = 'mt-1.5 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-page)] px-4 py-3 text-sm text-[var(--color-text-primary)] outline-none transition-colors focus:border-[var(--color-primary)]'

export function ConnectClient({ token, info }: { token: string; info: LinkInfo }) {
  const { lang } = useI18n()
  const ar = lang === 'ar'
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [instance, setInstance] = useState('')
  const [chat, setChat] = useState('')
  const [handle, setHandle] = useState('')
  const [appPassword, setAppPassword] = useState('')

  if (!info.valid) {
    return (
      <ConnectShell>
        <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-lg)] sm:p-10" data-qa="connect-invalid">
          <LockKeyhole className="mx-auto h-12 w-12 text-[var(--color-text-muted)]" />
          <h1 className="mt-5 text-2xl font-bold">{info.limited ? (ar ? 'محاولات كتير' : 'Too many attempts') : (ar ? 'اللينك ده مبقاش صالح' : 'This link is not valid')}</h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[var(--color-text-muted)]">
            {info.limited
              ? (ar ? 'استنى شوية وجرّب تاني.' : 'Please wait a few minutes and try again.')
              : (ar ? 'اللينكات دي بتشتغل مرة واحدة ولمدة يوم بس. اطلب لينك جديد من الشخص اللي بعتهولك.' : 'These links work once and only for one day. Ask the person who sent it for a new one.')}
          </p>
        </div>
      </ConnectShell>
    )
  }

  const { network, networkName, workspaceName } = info
  const viaUp = info.valid && info.via === 'uploadpost'
  const paste = PASTE.has(network) && !viaUp
  const expires = new Date(info.expiresAt)
  const expiresText = expires.toLocaleString(ar ? 'ar-EG-u-nu-latn' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })

  const fail = (code?: string, message?: string) => {
    if (code === 'limited') setErr(ar ? 'محاولات كتير. استنى شوية وجرّب تاني.' : 'Too many attempts. Wait a few minutes and try again.')
    else if (code === 'instance') setErr(ar ? 'اكتب عنوان السيرفر صح، زي mastodon.social' : 'Enter your server address, for example mastodon.social')
    else if (code === 'verify') setErr(message || (ar ? 'ماقدرناش نتأكد من البيانات. راجعها وجرّب تاني.' : 'We could not verify these details. Check them and try again.'))
    else if (code === 'capacity') setErr(ar ? 'الربط مش متاح دلوقتي. بلّغنا صاحب المساحة وهيبعتلك لينك جديد قريب.' : 'Connecting is not available right now. We told the workspace owner and they will send you a new link soon.')
    else if (code === 'invalid') setErr(ar ? 'اللينك مبقاش صالح. اطلب لينك جديد.' : 'This link is no longer valid. Ask for a new one.')
    else setErr(ar ? 'حصلت مشكلة. جرّب تاني بعد شوية.' : 'Something went wrong. Please try again shortly.')
    setBusy(false)
  }

  const start = async () => {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      const res = await fetch('/api/connect-link/start', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, instance }) })
      const d = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
      if (res.ok && d.url) { window.location.assign(d.url); return }
      fail(d.error)
    } catch { fail() }
  }

  const submit = async () => {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      const res = await fetch('/api/connect-link/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, chat, handle, appPassword }) })
      const d = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; message?: string }
      if (res.ok && d.ok) { window.location.assign('/connect/done?s=ok'); return }
      fail(d.error, d.message)
    } catch { fail() }
  }

  const bullets = [
    { icon: ShieldCheck, t: paste ? (ar ? 'بتدخل البيانات هنا بس عشان نتأكد منها ونحفظها مشفّرة.' : 'You enter the details here only so we can verify them. They are stored encrypted.') : (ar ? `هتسجّل دخول على ${networkName} نفسه. ماركت أو أس مش بيشوف الباسورد بتاعك أبدًا.` : `You sign in on ${networkName} itself. MarketOS never sees your password.`) },
    { icon: LockKeyhole, t: ar ? 'الصلاحية للنشر بس. مفيش حاجة تانية من حسابك بتتفتح.' : 'The access is for publishing posts only. Nothing else in your account is opened.' },
    { icon: TimerReset, t: ar ? `اللينك ده بيشتغل مرة واحدة وبيتقفل أول ما تربط. صالح لحد ${expiresText}.` : `This link works once and closes as soon as you connect. Valid until ${expiresText}.` },
  ]

  return (
    <ConnectShell>
      <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-lg)] sm:p-9" data-qa="connect-valid">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl shadow-[var(--shadow-md)]"><PlatformTile platform={TILE[network] || network} className="h-full w-full rounded-2xl" /></div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{ar ? 'طلب ربط قناة' : 'Channel request'}</p>
            <p className="truncate text-sm font-semibold" dir="auto">{workspaceName}</p>
          </div>
        </div>
        <h1 className="mt-6 text-2xl font-bold leading-snug sm:text-[28px]">
          {ar ? <>بيطلب منك تربط {networkName}</> : <>Connect your {networkName}</>}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
          {ar
            ? <><span dir="auto" className="font-semibold text-[var(--color-text-primary)]">{workspaceName}</span> عايز ينشر لك بوستات على {networkName}. الربط بياخد حوالي دقيقة.</>
            : <><span dir="auto" className="font-semibold text-[var(--color-text-primary)]">{workspaceName}</span> would like to publish posts to your {networkName}. It takes about a minute.</>}
        </p>

        <ul className="mt-6 space-y-3">
          {bullets.map((b, i) => (
            <li key={i} className="flex items-start gap-3 rounded-2xl bg-[var(--color-surface-secondary)]/60 px-4 py-3 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
              <b.icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]" />
              <span>{b.t}</span>
            </li>
          ))}
        </ul>

        {network === 'bluesky' && !viaUp && (
          <div role="alert" className="mt-5 rounded-2xl border border-[var(--color-warning,#d97706)]/50 bg-[var(--color-warning,#d97706)]/10 p-4 text-[13px] leading-relaxed" data-qa="bluesky-warning">
            <p className="flex items-center gap-2 font-semibold text-[var(--color-warning,#d97706)]"><AlertTriangle className="h-4 w-4" />{ar ? 'تنبيه مهم عن بلو سكاي' : 'Important about Bluesky'}</p>
            <p className="mt-1.5 text-[var(--color-text-secondary)]">
              {ar
                ? 'بلو سكاي مفيهوش زرار دخول رسمي هنا، فبنستخدم App Password. ماتكتبش الباسورد الأساسي بتاعك أبدًا. اعمل App Password جديد اسمه MarketOS من bsky.app/settings/app-passwords، والصقه هنا، وتقدر تمسحه من نفس الصفحة في أي وقت عشان تقفل الوصول.'
                : 'Bluesky has no sign-in button for this, so we use an App Password. Never enter your main password. Create a new App Password named MarketOS at bsky.app/settings/app-passwords, paste it here, and delete it from the same page any time to cut the access.'}
            </p>
          </div>
        )}

        <div className="mt-6 space-y-4">
          {network === 'mastodon' && !viaUp && (
            <label className="block text-[13px] font-medium">
              {ar ? 'سيرفر ماستودون بتاعك' : 'Your Mastodon server'}
              <input value={instance} onChange={(e) => setInstance(e.target.value)} placeholder="mastodon.social" dir="ltr" autoComplete="off" className={field} />
            </label>
          )}
          {(network === 'telegram' || network === 'discord') && !viaUp && (
            <>
              <p className="text-[13px] leading-relaxed text-[var(--color-text-muted)]">
                {network === 'telegram'
                  ? (ar ? 'ضيف @marketosapp_bot كأدمن في قناتك أو جروبك، وبعدين الصق الـ @username أو لينك t.me هنا.' : 'Add @marketosapp_bot as an admin to your channel or group, then paste its @username or t.me link here.')
                  : (ar ? 'ضيف بوت ماركت أو أس لسيرفرك، وبعدين الصق لينك القناة (كليك يمين على القناة، Copy Link) أو الـ ID هنا.' : 'Invite the MarketOS bot to your server, then paste the channel link (right-click the channel, Copy Link) or channel ID here.')}
              </p>
              <label className="block text-[13px] font-medium">
                {network === 'telegram' ? (ar ? 'القناة' : 'Channel') : (ar ? 'لينك القناة' : 'Channel link')}
                <input value={chat} onChange={(e) => setChat(e.target.value)} placeholder={network === 'telegram' ? '@mychannel' : 'https://discord.com/channels/...'} dir="ltr" autoComplete="off" className={field} />
              </label>
            </>
          )}
          {network === 'bluesky' && !viaUp && (
            <>
              <label className="block text-[13px] font-medium">
                {ar ? 'اسم الحساب (Handle)' : 'Handle'}
                <input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="name.bsky.social" dir="ltr" autoComplete="off" className={field} />
              </label>
              <label className="block text-[13px] font-medium">
                App Password
                <input type="password" value={appPassword} onChange={(e) => setAppPassword(e.target.value)} placeholder="xxxx-xxxx-xxxx-xxxx" dir="ltr" autoComplete="off" className={field} />
              </label>
            </>
          )}
        </div>

        {err && <p role="alert" className="mt-4 rounded-xl border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 px-4 py-3 text-[13px] text-[var(--color-danger)]" data-qa="connect-error">{err}</p>}

        <button
          type="button"
          onClick={() => void (paste ? submit() : start())}
          disabled={busy || (!viaUp && network === 'mastodon' && !instance.trim()) || (!viaUp && network === 'bluesky' && (!handle.trim() || !appPassword.trim())) || (!viaUp && (network === 'telegram' || network === 'discord') && !chat.trim())}
          className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--color-primary)] text-[15px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          data-qa="connect-go"
        >
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
          {paste ? (ar ? 'ربط القناة' : 'Connect channel') : (ar ? `كمّل مع ${networkName}` : `Continue with ${networkName}`)}
          {!busy && <ArrowRight className="h-4 w-4 rtl:rotate-180" />}
        </button>
        <p className="mt-4 text-center text-xs text-[var(--color-text-muted)]">{ar ? 'لو مكنتش مستني اللينك ده، اقفل الصفحة وماتعملش حاجة.' : 'If you were not expecting this link, just close the page.'}</p>
      </div>
    </ConnectShell>
  )
}
