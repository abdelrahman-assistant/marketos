import { resend, FROM } from './client'
import { VerifyEmailTemplate } from './templates/verify-email'
import { ResetPasswordTemplate } from './templates/reset-password'
import { WorkspaceInviteTemplate } from './templates/workspace-invite'
import { WelcomeTemplate } from './templates/welcome'
import { SubscriptionExpiringTemplate } from './templates/subscription-expiring'
import { SubscriptionConfirmedTemplate } from './templates/subscription-confirmed'
import { OwnerNewUserTemplate } from './templates/owner-new-user'
import { OwnerPaymentTemplate } from './templates/owner-payment'
import { PublishFailedTemplate } from './templates/publish-failed'
import { ClientApprovalTemplate } from './templates/client-approval'
import { ChannelExpiryTemplate, type ChannelExpiryStage } from './templates/channel-expiry'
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

export async function sendSubscriptionExpiring(to: string, name: string, endsAt: string, upgradeUrl: string) {
  const lang = await getUserLangByEmail(to)
  return resend.emails.send({
    from: FROM,
    to,
    subject: lang === 'en' ? 'Your subscription ends soon — MarketOS' : 'اشتراكك هيخلص قريب — MarketOS',
    react: SubscriptionExpiringTemplate({ name, endsAt: dd(lang, endsAt), upgradeUrl, lang }),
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


export async function sendPublishFailedEmail(to: string, props: { workspaceName: string; snippet: string; error: string; reconnect: boolean; url: string }) {
  const lang = await getUserLangByEmail(to)
  const en = lang === 'en'
  const subject = props.reconnect
    ? (en ? 'Action needed: reconnect your account — MarketOS' : 'مطلوب إجراء: أعد ربط حسابك — MarketOS')
    : (en ? 'A scheduled post failed to publish — MarketOS' : 'منشور مجدول فشل نشره — MarketOS')
  return resend.emails.send({
    from: FROM,
    to,
    subject,
    react: PublishFailedTemplate({ ...props, lang }),
  })
}

export async function sendChannelExpiryEmail(to: string, props: { workspaceName: string; channel: string; stage: ChannelExpiryStage; graceDays: number; url: string }) {
  const lang = await getUserLangByEmail(to)
  const en = lang === 'en'
  const subject = props.stage === 'five'
    ? (en ? `Your ${props.channel} pass ends in 5 days — MarketOS` : `اشتراك ${props.channel} هيخلص كمان 5 أيام — MarketOS`)
    : props.stage === 'one'
      ? (en ? `Your ${props.channel} pass ends tomorrow — MarketOS` : `اشتراك ${props.channel} بيخلص بكرة — MarketOS`)
      : (en ? `Your ${props.channel} pass ended, renew to keep publishing — MarketOS` : `اشتراك ${props.channel} خلص، جدد عشان النشر يكمل — MarketOS`)
  return resend.emails.send({ from: FROM, to, subject, react: ChannelExpiryTemplate({ ...props, lang }) })
}

export async function sendClientApprovalEmail(to: string, props: { workspaceName: string; title: string; url: string; reminder: boolean; autoApproveHours: number | null; lang?: 'ar' | 'en' }) {
  const en = (props.lang ?? 'ar') === 'en'
  const subject = props.reminder
    ? (en ? `Reminder: ${props.workspaceName} is waiting for your approval` : `تذكير: ${props.workspaceName} في انتظار موافقتك`)
    : (en ? `${props.workspaceName} sent you a post to approve` : `${props.workspaceName} بعتلك منشور للموافقة`)
  return resend.emails.send({
    from: FROM,
    to,
    subject,
    react: ClientApprovalTemplate({
      workspaceName: props.workspaceName,
      title: props.title,
      url: props.url,
      autoApproveHours: props.autoApproveHours,
      lang: props.lang ?? 'ar',
    }),
  })
}
