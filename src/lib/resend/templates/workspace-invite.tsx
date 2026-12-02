import { EmailLayout, emailStyles as s } from './layout'

export function WorkspaceInviteTemplate({ inviteeName, inviterName, workspaceName, role, url, lang = 'ar' }: {
  inviteeName: string
  inviterName: string
  workspaceName: string
  role: string
  url: string
  lang?: 'ar' | 'en'
}) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>{L(`${inviterName} دعاك للانضمام لـ ${workspaceName} 🎉`, `${inviterName} invited you to join ${workspaceName} 🎉`)}</h2>
      <p style={s.p}>
        {L(`أهلاً ${inviteeName}، تم دعوتك للانضمام كـ ${role} في مساحة العمل "${workspaceName}" على MarketOS.`, `Hi ${inviteeName}, you were invited to join the workspace "${workspaceName}" on MarketOS as ${role}.`)}
      </p>
      <div style={s.ctaWrap}>
        <a href={url} style={s.cta}>{L(`قبول الدعوة ←`, `Accept invitation →`)}</a>
      </div>
      <p style={s.note}>{L(`الدعوة دي صالحة لمدة 7 أيام.`, `This invitation is valid for 7 days.`)}</p>
    </EmailLayout>
  )
}
