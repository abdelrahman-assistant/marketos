import type { ReactNode } from 'react'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online'

/**
 * Shared branded shell for every MarketOS transactional email.
 * Dark brand header with the direction-3 logo lockup (works in both light
 * and dark email clients because every color is set explicitly), white body
 * card, muted footer. Bilingual: dir + Arabic font stack follow `lang`.
 */
export function EmailLayout({ lang, children, unsubscribeUrl }: { lang: 'ar' | 'en'; children: ReactNode; unsubscribeUrl?: string }) {
  const dir = lang === 'en' ? 'ltr' : 'rtl'
  const logo = `${APP_URL}/brand/png/marketos-lockup-${lang === 'en' ? 'en' : 'ar'}-dark-600w.png`
  return (
    <div dir={dir} style={{ fontFamily: lang === 'en' ? 'Inter, Arial, sans-serif' : 'Tajawal, Arial, sans-serif', backgroundColor: '#f4f4f5', padding: '24px 12px' }}>
      <div style={{ maxWidth: 560, margin: '0 auto', backgroundColor: '#ffffff', borderRadius: 16, overflow: 'hidden', border: '1px solid #e4e4e7' }}>
        {/* Brand header */}
        <div style={{ backgroundColor: '#0e0e10', padding: '26px 40px', textAlign: 'center' }}>
          <img src={logo} alt="MarketOS" width={180} style={{ display: 'inline-block', width: 180, maxWidth: '60%', height: 'auto' }} />
        </div>

        {/* Body */}
        <div style={{ padding: '36px 40px', backgroundColor: '#ffffff' }}>
          {children}
        </div>

        {/* Footer */}
        <div style={{ padding: '18px 40px', textAlign: 'center', borderTop: '1px solid #f0f0f2', backgroundColor: '#fafafa' }}>
          <p style={{ color: '#a1a1a6', fontSize: 12, margin: 0, lineHeight: 1.7 }}>
            {lang === 'en'
              ? '© 2026 MarketOS · Organize your work with your clients in one subscription'
              : '© 2026 MarketOS · تنظيم شغلك مع عملائك في اشتراك واحد'}
          </p>
          {/* Required on any marketing/launch email. Transactional emails leave it out. */}
          {unsubscribeUrl && (
            <p style={{ color: '#a1a1a6', fontSize: 12, margin: '8px 0 0', lineHeight: 1.7 }}>
              <a href={unsubscribeUrl} style={{ color: '#a1a1a6', textDecoration: 'underline' }}>
                {lang === 'en' ? 'Unsubscribe from these emails' : 'إلغاء الاشتراك من هذه الرسائل'}
              </a>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export const emailStyles = {
  h2: { color: '#18181b', fontSize: 20, marginTop: 0, marginBottom: 16 } as const,
  p: { color: '#52525b', fontSize: 16, lineHeight: 1.6 } as const,
  ctaWrap: { textAlign: 'center', margin: '32px 0' } as const,
  cta: {
    backgroundColor: '#0066cc',
    color: '#ffffff',
    padding: '14px 32px',
    borderRadius: 10,
    textDecoration: 'none',
    fontSize: 16,
    fontWeight: 'bold',
    display: 'inline-block',
  } as const,
  note: { color: '#a1a1a6', fontSize: 13, textAlign: 'center' } as const,
  highlight: {
    backgroundColor: '#f0f6fd',
    border: '1px solid #d5e5f9',
    borderRadius: 10,
    color: '#0066cc',
    fontSize: 15,
    fontWeight: 'bold',
    padding: '12px 16px',
    textAlign: 'center',
  } as const,
  box: {
    backgroundColor: '#fafafa',
    border: '1px solid #e4e4e7',
    borderRadius: 10,
    padding: '16px 20px',
    margin: '24px 0',
    fontSize: 15,
    lineHeight: 2,
    color: '#18181b',
  } as const,
}
