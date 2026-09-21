export const FCM_MESSAGES = {
  // Auth
  NEW_USER_REGISTERED: (userName: string, userEmail: string) => ({
    title: '👤 مستخدم جديد',
    body: `${userName} (${userEmail}) سجّل في PortfolioHub`,
  }),

  // Billing
  SUBSCRIPTION_ACTIVATED: (planName: string, endDate: string) => ({
    title: '🎉 اشتراكك اتفعّل!',
    body: `اشتراكك في ${planName} نشط حتى ${endDate}`,
  }),
  SUBSCRIPTION_EXPIRING_5: (endDate: string) => ({
    title: '⏰ اشتراكك هينتهي قريب',
    body: `باقي 5 أيام على انتهاء اشتراكك (${endDate}) — جدّد دلوقتي`,
  }),
  SUBSCRIPTION_EXPIRING_3: (endDate: string) => ({
    title: '⚠️ اشتراكك هينتهي بعد 3 أيام',
    body: `اشتراكك Pro هينتهي ${endDate} — تواصل معنا للتجديد`,
  }),
  SUBSCRIPTION_EXPIRED: () => ({
    title: '❌ انتهى اشتراكك',
    body: 'اشتراكك Pro انتهى. تواصل معنا لتجديد اشتراكك والاستمرار في استخدام كل المميزات',
  }),
  SUBSCRIPTION_RENEWED: (endDate: string) => ({
    title: '✅ تم تجديد اشتراكك',
    body: `اشتراكك Pro اتجدد بنجاح حتى ${endDate}`,
  }),

  // Tasks
  TASK_ASSIGNED: (taskTitle: string, assignerName: string, workspaceName: string) => ({
    title: '📋 اتكلفت بمهمة جديدة',
    body: `${assignerName} كلّفك بـ "${taskTitle}" في ${workspaceName}`,
  }),
  TASK_UPDATED: (taskTitle: string, updaterName: string) => ({
    title: '✏️ مهمتك اتعدّلت',
    body: `${updaterName} عدّل تفاصيل "${taskTitle}"`,
  }),
  TASK_COMPLETED: (taskTitle: string, completedByName: string, workspaceName: string) => ({
    title: '✅ مهمة اتكملت',
    body: `${completedByName} أكمل "${taskTitle}" في ${workspaceName}`,
  }),

  // Content
  CONTENT_SENT_FOR_REVIEW: (contentTitle: string, authorName: string, workspaceName: string) => ({
    title: '👀 محتوى ينتظر مراجعتك',
    body: `${authorName} بعت "${contentTitle}" للمراجعة في ${workspaceName}`,
  }),
  CONTENT_APPROVED: (contentTitle: string, reviewerName: string) => ({
    title: '✅ محتواك اتوافق عليه',
    body: `${reviewerName} وافق على "${contentTitle}" — جاهز للنشر`,
  }),
  CONTENT_CHANGES_REQUESTED: (contentTitle: string, reviewerName: string) => ({
    title: '🔄 محتواك محتاج تعديل',
    body: `${reviewerName} طلب تعديلات على "${contentTitle}"`,
  }),
  CONTENT_ASSIGNED: (contentTitle: string, assignerName: string, workspaceName: string) => ({
    title: '📝 اتكلفت بمحتوى جديد',
    body: `${assignerName} كلّفك بكتابة "${contentTitle}" في ${workspaceName}`,
  }),
}
