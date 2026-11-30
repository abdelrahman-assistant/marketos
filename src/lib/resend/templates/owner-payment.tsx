export function OwnerPaymentTemplate({ userName,
  userEmail,
  amount,
  plan,
  paidAt,
  adminUrl, lang = 'ar' }: { userName: string
  userEmail: string
  amount: string
  plan: string
  paidAt: string
  adminUrl: string; lang?: 'ar' | 'en' }) {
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
          {L(`دفعة جديدة 💰`, `New payment 💰`)}
        </h2>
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
          <div>{L(`الاسم:`, `Name:`)} <strong>{userName}</strong></div>
          <div>{L(`الإيميل:`, `Email:`)} <strong>{userEmail}</strong></div>
          <div>{L(`المبلغ:`, `Amount:`)} <strong>{amount}</strong></div>
          <div>{L(`الباقة:`, `Plan:`)} <strong>{plan}</strong></div>
          <div>{L(`التوقيت:`, `Paid at:`)} <strong>{paidAt}</strong></div>
        </div>

        {/* CTA */}
        <div style={{ textAlign: 'center', margin: '32px 0' }}>
          <a href={adminUrl} style={{
            backgroundColor: '#3b82f6',
            color: '#ffffff',
            padding: '14px 32px',
            borderRadius: 8,
            textDecoration: 'none',
            fontSize: 16,
            fontWeight: 'bold',
            display: 'inline-block'
          }}>
            {L(`عرض في Admin Panel ←`, `View in Admin Panel →`)}
          </a>
        </div>
      </div>

      {/* Footer */}
      <div style={{ padding: '24px 40px', textAlign: 'center', borderTop: '1px solid #e2e8f0' }}>
        <p style={{ color: '#94a3b8', fontSize: 12, margin: 0 }}>
          {L(`© 2026 MarketOS · تنبيه داخلي`, `© 2026 MarketOS · Internal alert`)}
        </p>
      </div>
    </div>
  )
}
