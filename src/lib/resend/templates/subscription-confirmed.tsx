import { EmailLayout, emailStyles as s } from './layout'

export function SubscriptionConfirmedTemplate({ name, plan, amount, nextBillingDate, accountUrl, lang = 'ar' }: {
  name: string
  plan: string
  amount: string
  nextBillingDate: string
  accountUrl: string
  lang?: 'ar' | 'en'
}) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>{L(`اشتراكك اتفعّل! 🎉`, `Your subscription is active! 🎉`)}</h2>
      <p style={s.p}>
        {L(`أهلاً ${name}، تم تأكيد اشتراكك في ${plan} بنجاح. دلوقتي عندك وصول كامل لكل المميزات.`, `Hi ${name}, your ${plan} subscription is confirmed. You now have full access to every feature.`)}
      </p>
      <div style={s.box}>
        <div>{L(`الباقة:`, `Plan:`)} <strong>{plan}</strong></div>
        <div>{L(`المبلغ:`, `Amount:`)} <strong>{amount}</strong></div>
        <div>{L(`تاريخ التجديد:`, `Renewal date:`)} <strong>{nextBillingDate}</strong></div>
      </div>
      <div style={s.ctaWrap}>
        <a href={accountUrl} style={s.cta}>{L(`افتح حسابك ←`, `Open your account →`)}</a>
      </div>
    </EmailLayout>
  )
}
