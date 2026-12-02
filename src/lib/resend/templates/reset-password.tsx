import { EmailLayout, emailStyles as s } from './layout'

export function ResetPasswordTemplate({ name, url, lang = 'ar' }: { name: string; url: string; lang?: 'ar' | 'en' }) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>{L(`إعادة تعيين كلمة المرور 🔐`, `Reset your password 🔐`)}</h2>
      <p style={s.p}>
        {L(`أهلاً ${name}، وصلنا طلب إعادة تعيين كلمة المرور بتاعتك. اضغط على الزرار اللي تحت عشان تحدد كلمة مرور جديدة.`, `Hi ${name}, we received a request to reset your password. Tap the button below to choose a new one.`)}
      </p>
      <div style={s.ctaWrap}>
        <a href={url} style={s.cta}>{L(`تعيين كلمة مرور جديدة ←`, `Set a new password →`)}</a>
      </div>
      <p style={s.note}>
        {L(`الرابط ده صالح لمدة ساعة واحدة بس. لو مش أنت اللي طلب ده، تجاهل الإيميل.`, `This link is valid for one hour only. If you did not request this, ignore this email.`)}
      </p>
    </EmailLayout>
  )
}
