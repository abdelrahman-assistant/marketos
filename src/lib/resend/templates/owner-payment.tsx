import { EmailLayout, emailStyles as s } from './layout'

export function OwnerPaymentTemplate({ userName, userEmail, amount, plan, paidAt, adminUrl, lang = 'ar' }: {
  userName: string
  userEmail: string
  amount: string
  plan: string
  paidAt: string
  adminUrl: string
  lang?: 'ar' | 'en'
}) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>{L(`دفعة جديدة 💰`, `New payment 💰`)}</h2>
      <div style={s.box}>
        <div>{L(`الاسم:`, `Name:`)} <strong>{userName}</strong></div>
        <div>{L(`الإيميل:`, `Email:`)} <strong>{userEmail}</strong></div>
        <div>{L(`المبلغ:`, `Amount:`)} <strong>{amount}</strong></div>
        <div>{L(`الباقة:`, `Plan:`)} <strong>{plan}</strong></div>
        <div>{L(`التوقيت:`, `Paid at:`)} <strong>{paidAt}</strong></div>
      </div>
      <div style={s.ctaWrap}>
        <a href={adminUrl} style={s.cta}>{L(`عرض في Admin Panel ←`, `View in Admin Panel →`)}</a>
      </div>
    </EmailLayout>
  )
}
