export function SubscriptionConfirmedTemplate({ name,
  plan,
  amount,
  nextBillingDate,
  accountUrl, lang = 'ar' }: { name: string
  plan: string
  amount: string
  nextBillingDate: string
  accountUrl: string; lang?: 'ar' | 'en' }) {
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
          {L(`اشتراكك اتفعّل! 🎉`, `Your subscription is active! 🎉`)}
        </h2>
        <p style={{ color: '#475569', fontSize: 16, lineHeight: 1.6 }}>
          {L(`أهلاً ${name}، تم تأكيد اشتراكك في ${plan} بنجاح. دلوقتي عندك وصول كامل لكل المميزات.`, `Hi ${name}, your ${plan} subscription is confirmed. You now have full access to every feature.`)}
        </p>

        {/* Summary box */}
        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          padding: '16px 20px',
          margin: '24px 0',
          fontSize: 15,
          lineHeight: 2,
          color: '#0f172a',
        }}>
          <div>{L(`الباقة:`, `Plan:`)} <strong>{plan}</strong></div>
          <div>{L(`المبلغ:`, `Amount:`)} <strong>{amount}</strong></div>
          <div>{L(`تاريخ التجديد:`, `Renewal date:`)} <strong>{nextBillingDate}</strong></div>
        </div>

        {/* CTA */}
        <div style={{ textAlign: 'center', margin: '32px 0' }}>
          <a href={accountUrl} style={{
            backgroundColor: '#3b82f6',
            color: '#ffffff',
            padding: '14px 32px',
            borderRadius: 8,
            textDecoration: 'none',
            fontSize: 16,
            fontWeight: 'bold',
            display: 'inline-block'
          }}>
            {L(`افتح حسابك ←`, `Open your account →`)}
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
