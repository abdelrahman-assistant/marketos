export function ResetPasswordTemplate({ name, url }: { name: string; url: string }) {
  return (
    <div dir="rtl" style={{ fontFamily: 'Arial, sans-serif', maxWidth: 560, margin: '0 auto', backgroundColor: '#ffffff' }}>
      {/* Header */}
      <div style={{ backgroundColor: '#0f172a', padding: '32px 40px', textAlign: 'center' }}>
        <h1 style={{ color: '#ffffff', fontSize: 24, margin: 0 }}>PortfolioHub</h1>
      </div>

      {/* Body */}
      <div style={{ padding: '40px', backgroundColor: '#f8fafc' }}>
        <h2 style={{ color: '#0f172a', fontSize: 20, marginBottom: 16 }}>
          إعادة تعيين كلمة المرور 🔐
        </h2>
        <p style={{ color: '#475569', fontSize: 16, lineHeight: 1.6 }}>
          أهلاً {name}، وصلنا طلب إعادة تعيين كلمة المرور بتاعتك. اضغط على الزرار اللي تحت عشان تحدد كلمة مرور جديدة.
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
            تعيين كلمة مرور جديدة ←
          </a>
        </div>

        <p style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center' }}>
          الرابط ده صالح لمدة ساعة واحدة بس. لو مش أنت اللي طلب ده، تجاهل الإيميل.
        </p>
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
