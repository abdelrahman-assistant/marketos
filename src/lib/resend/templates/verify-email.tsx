import { EmailLayout, emailStyles as s } from './layout'

export function VerifyEmailTemplate({ name, url, lang = 'ar' }: { name: string; url: string; lang?: 'ar' | 'en' }) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>{L(`أهلاً ${name} 👋`, `Hi ${name} 👋`)}</h2>
      <p style={s.p}>
        {L(`شكراً لتسجيلك في MarketOS. اضغط على الزرار اللي تحت عشان تأكد بريدك الإلكتروني وتكمل إعداد حسابك.`, `Thanks for signing up for MarketOS. Tap the button below to verify your email and finish setting up your account.`)}
      </p>
      <div style={s.ctaWrap}>
        <a href={url} style={s.cta}>{L(`تأكيد البريد الإلكتروني ←`, `Verify email →`)}</a>
      </div>
      <p style={s.note}>
        {L(`الرابط ده صالح لمدة 24 ساعة. لو مش أنت اللي سجّل، تجاهل الإيميل ده.`, `This link is valid for 24 hours. If you did not sign up, ignore this email.`)}
      </p>
    </EmailLayout>
  )
}
