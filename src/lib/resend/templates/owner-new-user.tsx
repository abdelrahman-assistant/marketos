import { EmailLayout, emailStyles as s } from './layout'

export function OwnerNewUserTemplate({ userName, userEmail, registeredAt, adminUrl, lang = 'ar' }: {
  userName: string
  userEmail: string
  registeredAt: string
  adminUrl: string
  lang?: 'ar' | 'en'
}) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>{L(`مستخدم جديد 👤`, `New user 👤`)}</h2>
      <div style={s.box}>
        <div>{L(`الاسم:`, `Name:`)} <strong>{userName}</strong></div>
        <div>{L(`الإيميل:`, `Email:`)} <strong>{userEmail}</strong></div>
        <div>{L(`وقت التسجيل:`, `Signed up:`)} <strong>{registeredAt}</strong></div>
      </div>
      <div style={s.ctaWrap}>
        <a href={adminUrl} style={s.cta}>{L(`افتح لوحة التحكم ←`, `Open the admin panel →`)}</a>
      </div>
    </EmailLayout>
  )
}
