export function WelcomeTemplate({ name, portfolioUrl }: { name: string; portfolioUrl: string }) {
  const steps = [
    'أكمل بروفايلك — حط صورتك واسمك وبيو',
    'ابني بورتفوليوك — أضف أعمالك وابدأ تعرض شغلك',
    'عمل ورك سبيس — نظّم أول عميل ليك',
  ]
  return (
    <div dir="rtl" style={{ fontFamily: 'Arial, sans-serif', maxWidth: 560, margin: '0 auto', backgroundColor: '#ffffff' }}>
      {/* Header */}
      <div style={{ backgroundColor: '#0f172a', padding: '32px 40px', textAlign: 'center' }}>
        <h1 style={{ color: '#ffffff', fontSize: 24, margin: 0 }}>PortfolioHub</h1>
      </div>

      {/* Body */}
      <div style={{ padding: '40px', backgroundColor: '#f8fafc' }}>
        <h2 style={{ color: '#0f172a', fontSize: 20, marginBottom: 16 }}>
          أهلاً بيك {name}، يلا نبدأ! 🚀
        </h2>
        <p style={{ color: '#475569', fontSize: 16, lineHeight: 1.6 }}>
          حسابك اتأكد وجاهز. دلوقتي تقدر تعمل بورتفوليوك الاحترافي وتبدأ تنظّم شغلك مع عملاءك.
        </p>

        <ol style={{ color: '#0f172a', fontSize: 15, lineHeight: 2, paddingRight: 20 }}>
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        {/* CTA */}
        <div style={{ textAlign: 'center', margin: '32px 0' }}>
          <a href={portfolioUrl} style={{
            backgroundColor: '#3b82f6',
            color: '#ffffff',
            padding: '14px 32px',
            borderRadius: 8,
            textDecoration: 'none',
            fontSize: 16,
            fontWeight: 'bold',
            display: 'inline-block'
          }}>
            ابدأ دلوقتي ←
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
