import { EmailLayout, emailStyles as s } from './layout'

export function TrialExpiringTemplate({ name, trialEndsAt, upgradeUrl, lang = 'ar' }: {
  name: string
  trialEndsAt: string
  upgradeUrl: string
  lang?: 'ar' | 'en'
}) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>{L(`تجربتك Pro هتخلص قريب ⏰`, `Your Pro trial ends soon ⏰`)}</h2>
      <p style={s.p}>
        {L(`أهلاً ${name}، باقي 3 أيام بس على تجربتك المجانية (بتنتهي في ${trialEndsAt}). اشترك في Pro عشان تفضل معاك كل المميزات.`, `Hi ${name}, only 3 days left on your free trial (ends ${trialEndsAt}). Subscribe to Pro to keep every feature.`)}
      </p>
      <p style={s.highlight}>{L(`150 ج.م/شهر أو 999 ج.م/سنة (وفّر 44%)`, `150 EGP/month or 999 EGP/year (save 44%)`)}</p>
      <div style={s.ctaWrap}>
        <a href={upgradeUrl} style={s.cta}>{L(`اشترك في Pro دلوقتي ←`, `Subscribe to Pro now →`)}</a>
      </div>
    </EmailLayout>
  )
}
