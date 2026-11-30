export function VerifyEmailTemplate({ name, url, lang = 'ar' }: { name: string; url: string; lang?: 'ar' | 'en' }) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  return (
    <div dir={lang === 'en' ? 'ltr' : 'rtl'} style={{ fontFamily: 'Arial, sans-serif', maxWidth: 560, margin: '0 auto', backgroundColor: '#ffffff' }}>
      {/* Header */}
      <div style={{ backgroundColor: '#0f172a', padding: '32px 40px', textAlign: 'center' }}>
        <h1 style={{ color: '#ffffff', fontSize: 24, margin: 0 }}>MarketOS</h1>
      </div>

      {/* Body */}
      <div style={{ padding: '40px', backgroundColor: '#f8fafc' }}>
        <h2 style={{ color: '#0f172a', fontSize: 20, marginBottom: 16 }}>
          {L(`أهلاً ${name} 👋`, `Hi ${name} 👋`)}
        </h2>
        <p style={{ color: '#475569', fontSize: 16, lineHeight: 1.6 }}>
          {L(`شكراً لتسجيلك في MarketOS. اضغط على الزرار اللي تحت عشان تأكد بريدك الإلكتروني وتكمل إعداد حسابك.`, `Thanks for signing up for MarketOS. Tap the button below to verify your email and finish setting up your account.`)}
        </p>

        {/* CTA */}
        <div style={{ textAlign: 'center', margin: '32px 0' }}>
          <a href={url} style={{
            backgroundColor: '#3b82f6',
            color: '#ffffff',
            padding: '14px 32px',
            borderRadius: 8,
            textDecoration: 'none',
            fontSize: 16,
            fontWeight: 'bold',
            display: 'inline-block'
          }}>
            {L(`تأكيد البريد الإلكتروني ←`, `Verify email →`)}
          </a>
        </div>

        <p style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center' }}>
          {L(`الرابط ده صالح لمدة 24 ساعة. لو مش أنت اللي سجّل، تجاهل الإيميل ده.`, `This link is valid for 24 hours. If you did not sign up, ignore this email.`)}
        </p>
      </div>

      {/* Footer */}
      <div style={{ padding: '24px 40px', textAlign: 'center', borderTop: '1px solid #e2e8f0' }}>
        <p style={{ color: '#94a3b8', fontSize: 12, margin: 0 }}>
          {L(`© 2026 MarketOS · تنظيم شغلك مع عملائك في اشتراك واحد`, `© 2026 MarketOS · Organize your work with your clients in one subscription`)}
        </p>
      </div>
    </div>
  )
}
