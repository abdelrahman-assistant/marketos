export function WelcomeTemplate({ name, workspaceUrl, lang = 'ar' }: { name: string; workspaceUrl: string; lang?: 'ar' | 'en' }) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  const steps = lang === 'en'
    ? [
        'Complete your profile: add your photo, name and bio',
        'Create a workspace: organize your first client',
        'Start planning and writing content, and share it with your client by link',
      ]
    : [
        'أكمل بروفايلك — حط صورتك واسمك وبيو',
        'اعمل ورك سبيس — نظّم أول عميل ليك',
        'ابدأ خطط واكتب محتوى — وشاركه مع عميلك برابط',
      ]
  return (
    <div dir={lang === 'en' ? 'ltr' : 'rtl'} style={{ fontFamily: 'Arial, sans-serif', maxWidth: 560, margin: '0 auto', backgroundColor: '#ffffff' }}>
      {/* Header */}
      <div style={{ backgroundColor: '#0f172a', padding: '32px 40px', textAlign: 'center' }}>
        <h1 style={{ color: '#ffffff', fontSize: 24, margin: 0 }}>MarketOS</h1>
      </div>

      {/* Body */}
      <div style={{ padding: '40px', backgroundColor: '#f8fafc' }}>
        <h2 style={{ color: '#0f172a', fontSize: 20, marginBottom: 16 }}>
          {L(`أهلاً بيك ${name}، يلا نبدأ! 🚀`, `Welcome ${name}, let us get started! 🚀`)}
        </h2>
        <p style={{ color: '#475569', fontSize: 16, lineHeight: 1.6 }}>
          {L(`حسابك اتأكد وجاهز. دلوقتي تقدر تبدأ تنظّم شغلك مع عملاءك.`, `Your account is verified and ready. You can now start organizing your work with your clients.`)}
        </p>

        <ol style={{ color: '#0f172a', fontSize: 15, lineHeight: 2, paddingInlineStart: 20 }}>
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        {/* CTA */}
        <div style={{ textAlign: 'center', margin: '32px 0' }}>
          <a href={workspaceUrl} style={{
            backgroundColor: '#3b82f6',
            color: '#ffffff',
            padding: '14px 32px',
            borderRadius: 8,
            textDecoration: 'none',
            fontSize: 16,
            fontWeight: 'bold',
            display: 'inline-block'
          }}>
            {L(`ابدأ دلوقتي ←`, `Get started →`)}
          </a>
        </div>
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
