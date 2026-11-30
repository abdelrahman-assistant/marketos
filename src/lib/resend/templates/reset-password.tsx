export function ResetPasswordTemplate({ name, url, lang = 'ar' }: { name: string; url: string; lang?: 'ar' | 'en' }) {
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
          {L(`إعادة تعيين كلمة المرور 🔐`, `Reset your password 🔐`)}
        </h2>
        <p style={{ color: '#475569', fontSize: 16, lineHeight: 1.6 }}>
          {L(`أهلاً ${name}، وصلنا طلب إعادة تعيين كلمة المرور بتاعتك. اضغط على الزرار اللي تحت عشان تحدد كلمة مرور جديدة.`, `Hi ${name}, we received a request to reset your password. Tap the button below to choose a new one.`)}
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
            {L(`تعيين كلمة مرور جديدة ←`, `Set a new password →`)}
          </a>
        </div>

        <p style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center' }}>
          {L(`الرابط ده صالح لمدة ساعة واحدة بس. لو مش أنت اللي طلب ده، تجاهل الإيميل.`, `This link is valid for one hour only. If you did not request this, ignore this email.`)}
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
