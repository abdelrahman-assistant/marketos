import { EmailLayout, emailStyles as s } from './layout'

export function WelcomeTemplate({ name, workspaceUrl, lang = 'ar' }: { name: string; workspaceUrl: string; lang?: 'ar' | 'en' }) {
  const L = (ar: string, en: string) => (lang === 'en' ? en : ar)
  const steps = lang === 'en'
    ? [
        'Complete your profile: add your photo, name and bio',
        'Create a workspace: organize your first client',
        'Start planning and writing content, and share it with your client by link',
      ]
    : [
        'أكمل بروفايلك — حط صورتك واسمك وبيو',
        'اعمل ورك سبيس — نظّم أول عميل ليك',
        'ابدأ خطط واكتب محتوى — وشاركه مع عميلك برابط',
      ]
  return (
    <EmailLayout lang={lang}>
      <h2 style={s.h2}>{L(`أهلاً بيك ${name}، يلا نبدأ! 🚀`, `Welcome ${name}, let us get started! 🚀`)}</h2>
      <p style={s.p}>
        {L(`حسابك اتأكد وجاهز. دلوقتي تقدر تبدأ تنظّم شغلك مع عملاءك.`, `Your account is verified and ready. You can now start organizing your work with your clients.`)}
      </p>
      <ol style={{ color: '#18181b', fontSize: 15, lineHeight: 2, paddingInlineStart: 20 }}>
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <div style={s.ctaWrap}>
        <a href={workspaceUrl} style={s.cta}>{L(`ابدأ دلوقتي ←`, `Get started →`)}</a>
      </div>
    </EmailLayout>
  )
}
