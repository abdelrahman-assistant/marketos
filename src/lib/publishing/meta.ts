import { PublishError, type Publisher } from './types'

/**
 * META GRAPH API ADAPTER (stub, code only; no Meta calls are made until enabled)
 *
 * Contract (Graph API, version pinned in `apiVersion` when enabled):
 * check():   GET  https://graph.facebook.com/{v}/{pageId}?fields=name&access_token=<token>
 *            plus GET /debug_token?input_token=<token>&access_token=<appId>|<appSecret> to read expiry.
 * Facebook Page text post:  POST /{pageId}/feed         { message, access_token }
 *            scheduled:     add published=false and scheduled_publish_time=<unix, 10 min to 30 days ahead>
 * Facebook Page photo:      POST /{pageId}/photos       { url, caption, access_token }
 * Instagram (needs instagramId, image required):
 *            1. POST /{igId}/media          { image_url, caption, access_token }  -> creation id
 *            2. POST /{igId}/media_publish  { creation_id, access_token }
 * Token:     long-lived Page access token (exchange the user token via
 *            GET /oauth/access_token?grant_type=fb_exchange_token&client_id&client_secret&fb_exchange_token).
 * Meta has no native "schedule" for Instagram, so MarketOS' worker publishes at time.
 * App review and the required permissions (pages_manage_posts, instagram_content_publish) are a Meta-side step.
 */
export const metaPublisher: Publisher = {
  spec: {
    id: 'meta',
    name: 'Meta Graph API',
    description: 'Facebook Pages and Instagram Business through the official Graph API. Needs a reviewed Meta app.',
    descriptionAr: 'صفحات فيسبوك وإنستجرام للأعمال عبر Graph API الرسمي. يحتاج تطبيق Meta معتمد.',
    implemented: false,
    nativeScheduling: false,
    docsUrl: 'https://developers.facebook.com/docs/graph-api',
    fields: [
      { key: 'appId', label: 'App ID', labelAr: 'معرّف التطبيق', secret: false, required: true },
      { key: 'appSecret', label: 'App secret', labelAr: 'سر التطبيق', secret: true, required: true },
      { key: 'pageId', label: 'Facebook Page ID', labelAr: 'معرّف صفحة فيسبوك', secret: false, required: true },
      { key: 'instagramId', label: 'Instagram Business ID', labelAr: 'معرّف حساب إنستجرام للأعمال', secret: false, required: false },
      { key: 'accessToken', label: 'Long-lived access token', labelAr: 'رمز الوصول طويل الأمد', secret: true, required: true, help: 'A long-lived Page access token.', helpAr: 'رمز وصول طويل الأمد للصفحة.' },
    ],
  },
  async check() {
    return { ok: false, error: 'Meta adapter is not enabled yet' }
  },
  async publish() {
    throw new PublishError('Meta adapter is not enabled yet')
  },
}
