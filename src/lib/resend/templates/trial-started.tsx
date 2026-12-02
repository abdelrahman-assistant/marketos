import { EmailLayout, emailStyles as s } from './layout'

export function TrialStartedTemplate({ name, trialEndsAt, upgradeUrl, lang = 'ar' }: {
  name: string
  trialEndsAt: string
  upgradeUrl: string
  lang?: 'ar' | 'en'
}) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>{L(`تجربتك المجانية بدأت! 🎯`, `Your free trial has started! 🎯`)}</h2>
      <p style={s.p}>
        {L(`أهلاً ${name}، عندك 14 يوم تجرب فيهم كل مميزات Pro — 10 ورك سبيس، محتوى غير محدود، وكل الأدوات.`, `Hi ${name}, you have 14 days to try every Pro feature: 10 workspaces, unlimited content and all the tools.`)}
      </p>
      <p style={s.highlight}>{L(`تجربتك بتنتهي في: ${trialEndsAt}`, `Your trial ends on: ${trialEndsAt}`)}</p>
      <div style={s.ctaWrap}>
        <a href={upgradeUrl} style={s.cta}>{L(`استكشف مميزات Pro ←`, `Explore Pro features →`)}</a>
      </div>
    </EmailLayout>
  )
}
