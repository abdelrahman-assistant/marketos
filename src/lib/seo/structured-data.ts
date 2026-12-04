import { dictionaries, type Lang } from '@/lib/i18n/dictionary'
import {
  BRAND_DESCRIPTION,
  BRAND_DISAMBIGUATION,
  BRAND_NAME,
  CHANNEL_PRICE_EGP,
  FREE_PLAN_WORKSPACES,
} from '@/lib/brand'

/**
 * JSON-LD for the public pages.
 *
 * Only facts the site actually states are emitted (name, description, price
 * per channel, the FAQ the visitor can read). Nothing here claims ratings,
 * customers or a founding date we cannot back up: a made-up fact in JSON-LD is
 * exactly what an AI answer would repeat back as true.
 */

const FAQ_KEYS = ['1', '2', '3', '4', '5', '6'] as const

export function faqItems(lang: Lang) {
  const d = dictionaries[lang]
  return FAQ_KEYS.map((n) => ({
    question: d[`faq.q${n}` as keyof typeof d],
    answer: d[`faq.a${n}` as keyof typeof d],
  }))
}

function organization(baseUrl: string, lang: Lang) {
  return {
    '@type': 'Organization',
    '@id': `${baseUrl}/#organization`,
    name: BRAND_NAME,
    url: baseUrl,
    logo: { '@type': 'ImageObject', url: `${baseUrl}/app-icon.png`, width: 1024, height: 1024 },
    image: `${baseUrl}/opengraph.png`,
    description: BRAND_DESCRIPTION[lang],
    disambiguatingDescription: BRAND_DISAMBIGUATION[lang],
    areaServed: { '@type': 'Country', name: 'Egypt' },
    knowsLanguage: ['ar', 'en'],
  }
}

function softwareApplication(baseUrl: string, lang: Lang) {
  return {
    '@type': 'SoftwareApplication',
    '@id': `${baseUrl}/#software`,
    name: BRAND_NAME,
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'Social media management',
    operatingSystem: 'Web',
    url: baseUrl,
    description: BRAND_DESCRIPTION[lang],
    inLanguage: lang,
    publisher: { '@id': `${baseUrl}/#organization` },
    featureList: [
      lang === 'ar' ? 'مساحات عمل لكل عميل' : 'A workspace per client',
      lang === 'ar' ? 'خطة وتقويم محتوى' : 'Content plan and calendar',
      lang === 'ar' ? 'جدولة ونشر تلقائي على السوشيال' : 'Scheduling and automatic publishing',
      lang === 'ar' ? 'فريق بصلاحيات وموافقات' : 'Team roles and approvals',
    ],
    offers: [
      {
        '@type': 'Offer',
        name: lang === 'ar' ? 'الخطة المجانية' : 'Free plan',
        price: '0',
        priceCurrency: 'EGP',
        description:
          lang === 'ar'
            ? `${FREE_PLAN_WORKSPACES} مساحات عمل والمزايا الأساسية، من غير كارت.`
            : `${FREE_PLAN_WORKSPACES} workspaces and the core features, no card needed.`,
        url: `${baseUrl}/register`,
      },
      {
        '@type': 'Offer',
        name: lang === 'ar' ? 'باس القناة' : 'Channel pass',
        price: String(CHANNEL_PRICE_EGP),
        priceCurrency: 'EGP',
        description:
          lang === 'ar'
            ? `قناة سوشيال متصلة واحدة، شهريًا. بتقدر تلغي في أي وقت.`
            : 'One connected social channel, per month. Cancel anytime.',
        url: `${baseUrl}/what-is-marketos`,
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: String(CHANNEL_PRICE_EGP),
          priceCurrency: 'EGP',
          unitText: lang === 'ar' ? 'قناة / شهر' : 'channel / month',
          billingDuration: 'P1M',
        },
      },
    ],
  }
}

function faqPage(baseUrl: string, lang: Lang) {
  return {
    '@type': 'FAQPage',
    '@id': `${baseUrl}/#faq`,
    inLanguage: lang,
    mainEntity: faqItems(lang).map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  }
}

export function homeGraph(baseUrl: string, lang: Lang) {
  return {
    '@context': 'https://schema.org',
    '@graph': [organization(baseUrl, lang), softwareApplication(baseUrl, lang), faqPage(baseUrl, lang)],
  }
}

export function aboutGraph(baseUrl: string, lang: Lang) {
  const page = lang === 'ar' ? '/what-is-marketos' : '/what-is-marketos?lang=en'
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organization(baseUrl, lang),
      softwareApplication(baseUrl, lang),
      {
        '@type': 'AboutPage',
        '@id': `${baseUrl}${page}#page`,
        url: `${baseUrl}${page}`,
        name: lang === 'ar' ? 'ما هو MarketOS؟' : 'What is MarketOS?',
        description: BRAND_DESCRIPTION[lang],
        inLanguage: lang,
        isPartOf: { '@id': `${baseUrl}/#organization` },
        about: { '@id': `${baseUrl}/#software` },
      },
      faqPage(baseUrl, lang),
    ],
  }
}
