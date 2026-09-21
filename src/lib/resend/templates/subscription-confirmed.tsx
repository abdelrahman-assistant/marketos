export function SubscriptionConfirmedTemplate({
  name,
  plan,
  amount,
  nextBillingDate,
  accountUrl,
}: {
  name: string
  plan: string
  amount: string
  nextBillingDate: string
  accountUrl: string
}) {
  return (
    <div dir="rtl" style={{ fontFamily: 'Arial, sans-serif', maxWidth: 560, margin: '0 auto', backgroundColor: '#ffffff' }}>
      {/* Header */}
      <div style={{ backgroundColor: '#0f172a', padding: '32px 40px', textAlign: 'center' }}>
        <h1 style={{ color: '#ffffff', fontSize: 24, margin: 0 }}>PortfolioHub</h1>
      </div>

      {/* Body */}
      <div style={{ padding: '40px', backgroundColor: '#f8fafc' }}>
        <h2 style={{ color: '#0f172a', fontSize: 20, marginBottom: 16 }}>
          اشتراكك اتفعّل! 🎉
        </h2>
        <p style={{ color: '#475569', fontSize: 16, lineHeight: 1.6 }}>
          أهلاً {name}، تم تأكيد اشتراكك في {plan} بنجاح. دلوقتي عندك وصول كامل لكل المميزات.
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
          <div>الباقة: <strong>{plan}</strong></div>
          <div>المبلغ: <strong>{amount}</strong></div>
          <div>تاريخ التجديد: <strong>{nextBillingDate}</strong></div>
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
            افتح حسابك ←
          </a>
        </div>
      </div>

      {/* Footer */}
      <div style={{ padding: '24px 40px', textAlign: 'center', borderTop: '1px solid #e2e8f0' }}>
        <p style={{ color: '#94a3b8', fontSize: 12, margin: 0 }}>
          © 2026 PortfolioHub · بورتفوليوك الاحترافي + تنظيم شغلك في اشتراك واحد
        </p>
      </div>
    </div>
  )
}
