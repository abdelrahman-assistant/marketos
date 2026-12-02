import { EmailLayout, emailStyles as s } from './layout'

export function PublishFailedTemplate({ workspaceName, snippet, error, reconnect, url, lang = 'ar' }: {
  workspaceName: string
  snippet: string
  error: string
  reconnect: boolean
  url: string
  lang?: 'ar' | 'en'
}) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>
        {reconnect
          ? L('حسابك على السوشيال محتاج إعادة ربط', 'Your social account needs to be reconnected')
          : L('منشور مجدول ماتنشرش', 'A scheduled post could not be published')}
      </h2>
      <p style={s.p}>{workspaceName}</p>
      <div style={s.box}>{snippet}</div>
      <p style={{ ...s.p, color: '#dc2626' }}>{error}</p>
      <div style={s.ctaWrap}>
        <a href={url} style={s.cta}>
          {reconnect ? L('أعد الربط الآن ←', 'Reconnect now →') : L('راجع وأعد المحاولة ←', 'Review and retry →')}
        </a>
      </div>
    </EmailLayout>
  )
}
