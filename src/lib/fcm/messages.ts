import { latinDigits } from '@/lib/format-date'

export const FCM_MESSAGES = {
  // Auth
  NEW_USER_REGISTERED: (userName: string, userEmail: string) => ({
    title: '👤 مستخدم جديد',
    body: `${userName} (${userEmail}) سجّل في MarketOS`,
    en: { title: '👤 New user', body: `${userName} (${userEmail}) signed up for MarketOS` },
  }),

  // Billing
  SUBSCRIPTION_ACTIVATED: (planName: string, endDate: string) => ({
    title: '🎉 اشتراكك اتفعّل!',
    body: `اشتراكك في ${planName} نشط حتى ${endDate}`,
    en: { title: '🎉 Your subscription is active!', body: `Your ${planName} subscription is active until ${endDate}` },
  }),
  SUBSCRIPTION_EXPIRING_5: (endDate: string) => ({
    title: '⏰ اشتراكك هينتهي قريب',
    body: `باقي 5 أيام على انتهاء اشتراكك (${endDate}) — جدّد دلوقتي`,
    en: { title: '⏰ Your subscription ends soon', body: `5 days left on your subscription (${latinDigits(endDate)}). Renew now` },
  }),
  SUBSCRIPTION_EXPIRING_3: (endDate: string) => ({
    title: '⚠️ اشتراكك هينتهي بعد 3 أيام',
    body: `اشتراكك Pro هينتهي ${endDate} — تواصل معنا للتجديد`,
    en: { title: '⚠️ Your subscription ends in 3 days', body: `Your Pro subscription ends on ${latinDigits(endDate)}. Contact us to renew` },
  }),
  SUBSCRIPTION_EXPIRED: () => ({
    title: '❌ انتهى اشتراكك',
    body: `اشتراكك Pro انتهى. تواصل معنا لتجديد اشتراكك والاستمرار في استخدام كل المميزات`,
    en: { title: '❌ Your subscription has ended', body: `Your Pro subscription has ended. Contact us to renew and keep using all features` },
  }),
  SUBSCRIPTION_RENEWED: (endDate: string) => ({
    title: '✅ تم تجديد اشتراكك',
    body: `اشتراكك Pro اتجدد بنجاح حتى ${endDate}`,
    en: { title: '✅ Your subscription was renewed', body: `Your Pro subscription was renewed until ${latinDigits(endDate)}` },
  }),

  // Tasks
  TASK_ASSIGNED: (taskTitle: string, assignerName: string, workspaceName: string) => ({
    title: '📋 اتكلفت بمهمة جديدة',
    body: `${assignerName} كلّفك بـ "${taskTitle}" في ${workspaceName}`,
    en: { title: '📋 You have a new task', body: `${assignerName} assigned you "${taskTitle}" in ${workspaceName}` },
  }),
  TASK_UPDATED: (taskTitle: string, updaterName: string) => ({
    title: '✏️ مهمتك اتعدّلت',
    body: `${updaterName} عدّل تفاصيل "${taskTitle}"`,
    en: { title: '✏️ Your task was updated', body: `${updaterName} updated the details of "${taskTitle}"` },
  }),
  TASK_COMPLETED: (taskTitle: string, completedByName: string, workspaceName: string) => ({
    title: '✅ مهمة اتكملت',
    body: `${completedByName} أكمل "${taskTitle}" في ${workspaceName}`,
    en: { title: '✅ Task completed', body: `${completedByName} completed "${taskTitle}" in ${workspaceName}` },
  }),

  // Content
  CONTENT_SENT_FOR_REVIEW: (contentTitle: string, authorName: string, workspaceName: string) => ({
    title: '👀 محتوى ينتظر مراجعتك',
    body: `${authorName} بعت "${contentTitle}" للمراجعة في ${workspaceName}`,
    en: { title: '👀 Content waiting for your review', body: `${authorName} sent "${contentTitle}" for review in ${workspaceName}` },
  }),
  CONTENT_APPROVED: (contentTitle: string, reviewerName: string) => ({
    title: '✅ محتواك اتوافق عليه',
    body: `${reviewerName} وافق على "${contentTitle}" — جاهز للنشر`,
    en: { title: '✅ Your content was approved', body: `${reviewerName} approved "${contentTitle}". Ready to publish` },
  }),
  CONTENT_CHANGES_REQUESTED: (contentTitle: string, reviewerName: string) => ({
    title: '🔄 محتواك محتاج تعديل',
    body: `${reviewerName} طلب تعديلات على "${contentTitle}"`,
    en: { title: '🔄 Your content needs changes', body: `${reviewerName} requested changes on "${contentTitle}"` },
  }),
  CONTENT_ASSIGNED: (contentTitle: string, assignerName: string, workspaceName: string) => ({
    title: '📝 اتكلفت بمحتوى جديد',
    body: `${assignerName} كلّفك بكتابة "${contentTitle}" في ${workspaceName}`,
    en: { title: '📝 You have new content to write', body: `${assignerName} assigned you to write "${contentTitle}" in ${workspaceName}` },
  }),
}
