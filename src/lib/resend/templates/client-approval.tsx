import { EmailLayout, emailStyles as s } from './layout'

export function ClientApprovalTemplate({ workspaceName, title, url, autoApproveHours, lang = 'ar' }: {
  workspaceName: string
  title: string
  url: string
  autoApproveHours: number | null
  lang?: 'ar' | 'en'
}) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>{L('منشور جاهز لموافقتك', 'A post is ready for your approval')}</h2>
      <p style={s.p}>{workspaceName}</p>
      <div style={s.box}>{title}</div>
      {autoApproveHours ? (
        <p style={s.note}>
          {L(
            `لو مفيش رد خلال ${autoApproveHours} ساعة من أول طلب، هيتم اعتماده تلقائيا.`,
            `If we don't hear back within ${autoApproveHours} hours of the first request, it will be approved automatically.`,
          )}
        </p>
      ) : null}
      <div style={s.ctaWrap}>
        <a href={url} style={s.cta}>{L('راجع ووافق ←', 'Review and approve →')}</a>
      </div>
    </EmailLayout>
  )
}
