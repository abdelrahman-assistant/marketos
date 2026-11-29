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

const OWNER_EMAIL = process.env.OWNER_EMAIL || 'abdulrhmanhassanisc@gmail.com'

function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
}

export async function sendVerifyEmail(to: string, name: string, url: string) {
  return resend.emails.send({
    from: FROM,
    to,
    subject: 'أكّد بريدك الإلكتروني — MarketOS',
    react: VerifyEmailTemplate({ name, url }),
  })
}

export async function sendResetPassword(to: string, name: string, url: string) {
  return resend.emails.send({
    from: FROM,
    to,
    subject: 'إعادة تعيين كلمة المرور — MarketOS',
    react: ResetPasswordTemplate({ name, url }),
  })
}

export async function sendWorkspaceInvite(to: string, props: {
  inviteeName: string; inviterName: string; workspaceName: string; role: string; url: string
}) {
  return resend.emails.send({
    from: FROM,
    to,
    subject: `دعوة للانضمام لـ ${props.workspaceName} — MarketOS`,
    react: WorkspaceInviteTemplate(props),
  })
}

export async function sendWelcomeEmail(to: string, name: string, workspaceUrl: string) {
  return resend.emails.send({
    from: FROM,
    to,
    subject: 'أهلاً بيك في MarketOS 🎉',
    react: WelcomeTemplate({ name, workspaceUrl }),
  })
}

export async function sendTrialStarted(to: string, name: string, trialEndsAt: string, upgradeUrl: string) {
  return resend.emails.send({
    from: FROM,
    to,
    subject: 'تجربتك المجانية لـ Pro بدأت — MarketOS',
    react: TrialStartedTemplate({ name, trialEndsAt, upgradeUrl }),
  })
}

export async function sendTrialExpiring(to: string, name: string, trialEndsAt: string, upgradeUrl: string) {
  return resend.emails.send({
    from: FROM,
    to,
    subject: 'تجربتك المجانية هتخلص في 3 أيام — MarketOS',
    react: TrialExpiringTemplate({ name, trialEndsAt, upgradeUrl }),
  })
}

export async function sendSubscriptionConfirmed(to: string, props: {
  name: string; plan: string; amount: string; nextBillingDate: string
}) {
  return resend.emails.send({
    from: FROM,
    to,
    subject: 'اشتراكك في Pro اتأكد — MarketOS',
    react: SubscriptionConfirmedTemplate({ ...props, accountUrl: `${appUrl()}/workspace` }),
  })
}

export async function sendOwnerNewUser(props: {
  userName: string; userEmail: string; registeredAt: string
}) {
  return resend.emails.send({
    from: FROM,
    to: OWNER_EMAIL,
    subject: 'مستخدم جديد سجّل في MarketOS',
    react: OwnerNewUserTemplate({ ...props, adminUrl: `${appUrl()}/admin` }),
  })
}

export async function sendOwnerPayment(props: {
  userName: string; userEmail: string; amount: string; plan: string; paidAt: string
}) {
  return resend.emails.send({
    from: FROM,
    to: OWNER_EMAIL,
    subject: 'دفعة جديدة وصلت — MarketOS',
    react: OwnerPaymentTemplate({ ...props, adminUrl: `${appUrl()}/admin` }),
  })
}
