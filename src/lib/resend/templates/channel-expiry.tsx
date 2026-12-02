import { EmailLayout, emailStyles as s } from './layout'

export type ChannelExpiryStage = 'five' | 'one' | 'grace'

export function ChannelExpiryTemplate({ workspaceName, channel, stage, graceDays, url, lang = 'ar' }: {
  workspaceName: string
  channel: string
  stage: ChannelExpiryStage
  graceDays: number
  url: string
  lang?: 'ar' | 'en'
}) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  const title = stage === 'five'
    ? L('اشتراك قناتك هيخلص كمان 5 أيام', 'Your channel pass ends in 5 days')
    : stage === 'one'
      ? L('اشتراك قناتك بيخلص بكرة', 'Your channel pass ends tomorrow')
      : L('اشتراك قناتك خلص', 'Your channel pass has ended')
  const body = stage === 'grace'
    ? L(
        `النشر على ${channel} لسه شغال ${graceDays} أيام كمان، وبعدها هيتوقف. ربطك ومحتواك وبوستاتك المجدولة كلها محفوظة ومش هتتمسح. جدد وكل حاجة تكمل لوحدها.`,
        `Publishing to ${channel} keeps working for ${graceDays} more days, then pauses. Your connection, content and scheduled posts stay saved and are never deleted. Renew and everything continues on its own.`,
      )
    : L(
        `جدد اشتراك ${channel} عشان النشر يكمل من غير توقف. لو ما جددتش، النشر هيتوقف بعد فترة سماح 5 أيام، ومحتواك يفضل محفوظ.`,
        `Renew your ${channel} pass so publishing continues without a break. If you don't, publishing pauses after a 5-day grace period, and your content stays saved.`,
      )
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>{title}</h2>
      <p style={s.p}>{workspaceName}</p>
      <div style={s.box}>{body}</div>
      <div style={s.ctaWrap}>
        <a href={url} style={s.cta}>{L('جدد الآن ←', 'Renew now →')}</a>
      </div>
    </EmailLayout>
  )
}
