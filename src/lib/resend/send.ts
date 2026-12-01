import { resend, FROM } from './client'
import { VerifyEmailTemplate } from './templates/verify-email'
import { ResetPasswordTemplate } from './templates/reset-password'
import { WorkspaceInviteTemplate } from './templates/workspace-invite'
import { WelcomeTemplate } from './templates/welcome'
import { TrialStartedTemplate } from './templates/trial-started'
import { TrialExpiringTemplate } from './templates/trial-expiring'
import { SubscriptionConfirmedTemplate } from './templates/subscription-confirmed'
import { OwnerNewUserTemplate } from './templates/owner-new-user'
import { OwnerPaymentTemplate } from './templates/owner-payment'
import { getUserLangByEmail } from '@/lib/i18n/user-lang'
import { latinDigits } from '@/lib/format-date'
const dd = (lang: string, v: string) => (lang === 'en' ? latinDigits(v) : v)

const OWNER_EMAIL = process.env.OWNER_EMAIL || 'abdulrhmanhassanisc@gmail.com'

function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
}

export async function sendVerifyEmail(to: string, name: string, url: string) {
  const lang = await getUserLangByEmail(to)
  return resend.emails.send({
    from: FROM,
    to,
    subject: lang === 'en' ? 'Verify your email — MarketOS' : 'أكّد بريدك الإلكتروني — MarketOS',
    react: VerifyEmailTemplate({ name, url, lang }),
  })
}

export async function sendResetPassword(to: string, name: string, url: string) {
  const lang = await getUserLangByEmail(to)
  return resend.emails.send({
    from: FROM,
    to,
    subject: lang === 'en' ? 'Reset your password — MarketOS' : 'إعادة تعيين كلمة المرور — MarketOS',
    react: ResetPasswordTemplate({ name, url, lang }),
  })
}

export async function sendWorkspaceInvite(to: string, props: {
  inviteeName: string; inviterName: string; workspaceName: string; role: string; url: string
}) {
  const lang = await getUserLangByEmail(to)
  return resend.emails.send({
    from: FROM,
    to,
    subject: lang === 'en' ? `Invitation to join ${props.workspaceName} — MarketOS` : `دعوة للانضمام لـ ${props.workspaceName} — MarketOS`,
    react: WorkspaceInviteTemplate({ ...props, lang }),
  })
}

export async function sendWelcomeEmail(to: string, name: string, workspaceUrl: string) {
  const lang = await getUserLangByEmail(to)
  return resend.emails.send({
    from: FROM,
    to,
    subject: lang === 'en' ? 'Welcome to MarketOS 🎉' : 'أهلاً بيك في MarketOS 🎉',
    react: WelcomeTemplate({ name, workspaceUrl, lang }),
  })
}

export async function sendTrialStarted(to: string, name: string, trialEndsAt: string, upgradeUrl: string) {
  const lang = await getUserLangByEmail(to)
  return resend.emails.send({
    from: FROM,
    to,
    subject: lang === 'en' ? 'Your Pro free trial has started — MarketOS' : 'تجربتك المجانية لـ Pro بدأت — MarketOS',
    react: TrialStartedTemplate({ name, trialEndsAt: dd(lang, trialEndsAt), upgradeUrl, lang }),
  })
}

export async function sendTrialExpiring(to: string, name: string, trialEndsAt: string, upgradeUrl: string) {
  const lang = await getUserLangByEmail(to)
  return resend.emails.send({
    from: FROM,
    to,
    subject: lang === 'en' ? 'Your free trial ends in 3 days — MarketOS' : 'تجربتك المجانية هتخلص في 3 أيام — MarketOS',
    react: TrialExpiringTemplate({ name, trialEndsAt: dd(lang, trialEndsAt), upgradeUrl, lang }),
  })
}

export async function sendSubscriptionConfirmed(to: string, props: {
  name: string; plan: string; amount: string; nextBillingDate: string
}) {
  const lang = await getUserLangByEmail(to)
  return resend.emails.send({
    from: FROM,
    to,
    subject: lang === 'en' ? 'Your Pro subscription is confirmed — MarketOS' : 'اشتراكك في Pro اتأكد — MarketOS',
    react: SubscriptionConfirmedTemplate({ ...props, nextBillingDate: dd(lang, props.nextBillingDate), accountUrl: `${appUrl()}/workspace`, lang }),
  })
}

export async function sendOwnerNewUser(props: {
  userName: string; userEmail: string; registeredAt: string
}) {
  const lang = await getUserLangByEmail(OWNER_EMAIL)
  return resend.emails.send({
    from: FROM,
    to: OWNER_EMAIL,
    subject: lang === 'en' ? 'New user signed up on MarketOS' : 'مستخدم جديد سجّل في MarketOS',
    react: OwnerNewUserTemplate({ ...props, registeredAt: dd(lang, props.registeredAt), adminUrl: `${appUrl()}/admin`, lang }),
  })
}

export async function sendOwnerPayment(props: {
  userName: string; userEmail: string; amount: string; plan: string; paidAt: string
}) {
  const lang = await getUserLangByEmail(OWNER_EMAIL)
  return resend.emails.send({
    from: FROM,
    to: OWNER_EMAIL,
    subject: lang === 'en' ? 'New payment received — MarketOS' : 'دفعة جديدة وصلت — MarketOS',
    react: OwnerPaymentTemplate({ ...props, paidAt: dd(lang, props.paidAt), adminUrl: `${appUrl()}/admin`, lang }),
  })
}

const esc = (v: string) => v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string))

export async function sendPublishFailedEmail(to: string, props: { workspaceName: string; snippet: string; error: string; reconnect: boolean; url: string }) {
  const lang = await getUserLangByEmail(to)
  const en = lang === 'en'
  const subject = props.reconnect
    ? (en ? 'Action needed: reconnect your account — MarketOS' : 'مطلوب إجراء: أعد ربط حسابك — MarketOS')
    : (en ? 'A scheduled post failed to publish — MarketOS' : 'منشور مجدول فشل نشره — MarketOS')
  const head = props.reconnect
    ? (en ? 'Your social account needs to be reconnected' : 'حسابك على السوشيال محتاج إعادة ربط')
    : (en ? 'A scheduled post could not be published' : 'منشور مجدول ماتنشرش')
  const cta = props.reconnect ? (en ? 'Reconnect now' : 'أعد الربط الآن') : (en ? 'Review and retry' : 'راجع وأعد المحاولة')
  const html = `<div dir="${en ? 'ltr' : 'rtl'}" style="font-family:system-ui,Segoe UI,Tahoma,sans-serif;max-width:520px;margin:auto;padding:24px;color:#111">` +
    `<h2 style="margin:0 0 12px">${esc(head)}</h2>` +
    `<p style="margin:0 0 8px;color:#555">${esc(props.workspaceName)}</p>` +
    `<blockquote style="margin:12px 0;padding:10px 14px;background:#f5f5f5;border-radius:8px">${esc(props.snippet)}</blockquote>` +
    `<p style="margin:0 0 16px;color:#b42318">${esc(props.error)}</p>` +
    `<a href="${esc(props.url)}" style="display:inline-block;background:#111;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">${esc(cta)}</a></div>`
  return resend.emails.send({ from: FROM, to, subject, html })
}

export async function sendClientApprovalEmail(to: string, props: { workspaceName: string; title: string; url: string; reminder: boolean; autoApproveHours: number | null; lang?: 'ar' | 'en' }) {
  const en = (props.lang ?? 'ar') === 'en'
  const subject = props.reminder
    ? (en ? `Reminder: ${props.workspaceName} is waiting for your approval` : `تذكير: ${props.workspaceName} في انتظار موافقتك`)
    : (en ? `${props.workspaceName} sent you a post to approve` : `${props.workspaceName} بعتلك منشور للموافقة`)
  const note = props.autoApproveHours
    ? (en ? `If we don't hear back within ${props.autoApproveHours} hours of the first request, it will be approved automatically.` : `لو مفيش رد خلال ${props.autoApproveHours} ساعة من أول طلب، هيتم اعتماده تلقائيا.`)
    : ''
  const cta = en ? 'Review and approve' : 'راجع ووافق'
  const html = `<div dir="${en ? 'ltr' : 'rtl'}" style="font-family:system-ui,Segoe UI,Tahoma,sans-serif;max-width:520px;margin:auto;padding:24px;color:#111">` +
    `<h2 style="margin:0 0 12px">${esc(en ? 'A post is ready for your approval' : 'منشور جاهز لموافقتك')}</h2>` +
    `<p style="margin:0 0 8px;color:#555">${esc(props.workspaceName)}</p>` +
    `<blockquote style="margin:12px 0;padding:10px 14px;background:#f5f5f5;border-radius:8px">${esc(props.title)}</blockquote>` +
    (note ? `<p style="margin:0 0 16px;color:#555">${esc(note)}</p>` : '') +
    `<a href="${esc(props.url)}" style="display:inline-block;background:#111;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">${esc(cta)}</a></div>`
  return resend.emails.send({ from: FROM, to, subject, html })
}
