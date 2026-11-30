export function TrialStartedTemplate({ name,
  trialEndsAt,
  upgradeUrl, lang = 'ar' }: { name: string
  trialEndsAt: string
  upgradeUrl: string; lang?: 'ar' | 'en' }) {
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
          {L(`تجربتك المجانية بدأت! 🎯`, `Your free trial has started! 🎯`)}
        </h2>
        <p style={{ color: '#475569', fontSize: 16, lineHeight: 1.6 }}>
          {L(`أهلاً ${name}، عندك 14 يوم تجرب فيهم كل مميزات Pro — 10 ورك سبيس، محتوى غير محدود، وكل الأدوات.`, `Hi ${name}, you have 14 days to try every Pro feature: 10 workspaces, unlimited content and all the tools.`)}
        </p>

        <p style={{
          backgroundColor: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: 8,
          color: '#1d4ed8',
          fontSize: 15,
          fontWeight: 'bold',
          padding: '12px 16px',
          textAlign: 'center',
        }}>
          {L(`تجربتك بتنتهي في: ${trialEndsAt}`, `Your trial ends on: ${trialEndsAt}`)}
        </p>

        {/* CTA */}
        <div style={{ textAlign: 'center', margin: '32px 0' }}>
          <a href={upgradeUrl} style={{
            backgroundColor: '#3b82f6',
            color: '#ffffff',
            padding: '14px 32px',
            borderRadius: 8,
            textDecoration: 'none',
            fontSize: 16,
            fontWeight: 'bold',
            display: 'inline-block'
          }}>
            {L(`استكشف مميزات Pro ←`, `Explore Pro features →`)}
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
