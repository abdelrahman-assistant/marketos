import { EmailLayout, emailStyles as s } from './layout'

export function SubscriptionExpiringTemplate({ name, endsAt, upgradeUrl, lang = 'ar' }: {
  name: string
  endsAt: string
  upgradeUrl: string
  lang?: 'ar' | 'en'
}) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>{L(`اشتراكك في Pro هيخلص قريب ⏰`, `Your Pro subscription ends soon ⏰`)}</h2>
      <p style={s.p}>
        {L(`أهلاً ${name}، اشتراكك الحالي بينتهي في ${endsAt}. جدّد اشتراكك عشان تفضل معاك كل المميزات.`, `Hi ${name}, your current subscription ends on ${endsAt}. Renew to keep every feature.`)}
      </p>
      <p style={s.highlight}>{L(`150 ج.م/شهر أو 999 ج.م/سنة (وفّر 44%)`, `150 EGP/month or 999 EGP/year (save 44%)`)}</p>
      <div style={s.ctaWrap}>
        <a href={upgradeUrl} style={s.cta}>{L(`جدّد اشتراكك دلوقتي ←`, `Renew your subscription now →`)}</a>
      </div>
    </EmailLayout>
  )
}
