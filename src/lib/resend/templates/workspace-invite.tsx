export function WorkspaceInviteTemplate({ inviteeName,
  inviterName,
  workspaceName,
  role,
  url, lang = 'ar' }: { inviteeName: string
  inviterName: string
  workspaceName: string
  role: string
  url: string; lang?: 'ar' | 'en' }) {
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
          {L(`${inviterName} دعاك للانضمام لـ ${workspaceName} 🎉`, `${inviterName} invited you to join ${workspaceName} 🎉`)}
        </h2>
        <p style={{ color: '#475569', fontSize: 16, lineHeight: 1.6 }}>
          {L(`أهلاً ${inviteeName}، تم دعوتك للانضمام كـ ${role} في مساحة العمل "${workspaceName}" على MarketOS.`, `Hi ${inviteeName}, you were invited to join the workspace "${workspaceName}" on MarketOS as ${role}.`)}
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
            {L(`قبول الدعوة ←`, `Accept invitation →`)}
          </a>
        </div>

        <p style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center' }}>
          {L(`الدعوة دي صالحة لمدة 7 أيام.`, `This invitation is valid for 7 days.`)}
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
