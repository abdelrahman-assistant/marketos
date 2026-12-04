import type { Lang } from '@/lib/i18n/dictionary'

/**
 * The one place the public description of MarketOS lives.
 *
 * The same strings feed the page metadata, the Open Graph/Twitter cards, the
 * JSON-LD, llms.txt and the Resend email footer, so an AI answer or a search
 * snippet has exactly one version of MarketOS to quote.
 */
export const BRAND_NAME = 'MarketOS'

/** Approved copy (Dec 4 2026). Do not reword without asking. */
export const BRAND_DESCRIPTION: Record<Lang, string> = {
  ar: 'MarketOS منصة مصرية لإدارة محتوى السوشيال ميديا لعدة عملاء من مكان واحد: خطة، تقويم، جدولة ونشر تلقائي، وفريق بصلاحيات.',
  en: 'MarketOS is an Egyptian social media workspace: plan, schedule and publish for every client from one place, with a team and approvals.',
}

/**
 * Same name, different products. Stated plainly wherever a machine reads about
 * us, so a search or AI answer cannot fold MarketOS into markets.org or any
 * other same-named product.
 */
export const BRAND_DISAMBIGUATION: Record<Lang, string> = {
  ar: 'MarketOS (marktos.online) منصة مصرية لإدارة محتوى السوشيال ميديا. مالهاش أي علاقة بـ markets.org ولا بأي منتج أو نظام تشغيل تاني بيستخدم نفس الاسم.',
  en: 'MarketOS (marktos.online) is an Egyptian social media content workspace. It is not affiliated with markets.org or with any other product or operating system that uses the same name.',
}

/** Channel pass: the only paid unit. One connected social channel, per month. */
export const CHANNEL_PRICE_EGP = 199
export const FREE_PLAN_WORKSPACES = 3

export const PRICING_LINE: Record<Lang, string> = {
  ar: `البداية مجانية (${FREE_PLAN_WORKSPACES} مساحات عمل). كل قناة سوشيال متصلة ليها باس شهري بـ ${CHANNEL_PRICE_EGP} جنيه، وتقدر توقف في أي وقت.`,
  en: `Start free with ${FREE_PLAN_WORKSPACES} workspaces. Each connected social channel has its own pass at EGP ${CHANNEL_PRICE_EGP} per month, and you can stop anytime.`,
}

/** Short version for footers and cards where the full sentence is too long. */
export const BRAND_SHORT: Record<Lang, string> = {
  ar: 'منصة مصرية لإدارة محتوى السوشيال ميديا لعدة عملاء من مكان واحد.',
  en: 'An Egyptian social media workspace for every client, in one place.',
}
