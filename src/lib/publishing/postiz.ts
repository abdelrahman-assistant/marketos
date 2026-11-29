import { PublishError, type Publisher } from './types'

/**
 * POSTIZ ADAPTER (stub, contract documented, not yet live-verified)
 *
 * Source: https://docs.postiz.com/public-api/introduction and /public-api/posts/create
 *
 * Auth:      header `Authorization: <apiKey>` (OAuth tokens start with `pos_`)
 * Base URL:  hosted `https://api.postiz.com`; self-host `https://<host>/api`  (setting: apiUrl)
 * check():   GET  {apiUrl}/public/v1/integrations  -> list of connected channels; ok if 200
 * publish(): POST {apiUrl}/public/v1/posts
 *   { "type": "schedule", "date": "<ISO8601>", "shortLink": false, "tags": [],
 *     "posts": [{ "integration": { "id": "<integrationId>" },
 *                 "value": [{ "content": "<text>", "image": [] }],
 *                 "settings": { "__type": "<channel type, e.g. bluesky>" } }] }
 *   Postiz schedules natively, so MarketOS sends the job once with `date` = scheduledFor.
 * To enable: implement the two calls above and flip `implemented` to true.
 */
export const postizPublisher: Publisher = {
  spec: {
    id: 'postiz',
    name: 'Postiz',
    description: 'Multi-network scheduler (self-hosted or Postiz Cloud). Postiz schedules on its side.',
    descriptionAr: 'جدولة لعدة شبكات (استضافة ذاتية أو Postiz Cloud). Postiz يتولى الجدولة.',
    implemented: false,
    nativeScheduling: true,
    docsUrl: 'https://docs.postiz.com/public-api/introduction',
    fields: [
      { key: 'apiUrl', label: 'API URL', labelAr: 'رابط الـ API', secret: false, required: true, placeholder: 'https://postiz.example.com/api', help: 'Self-host: your Postiz URL plus /api. Cloud: https://api.postiz.com', helpAr: 'استضافة ذاتية: رابط Postiz مع /api. السحابة: https://api.postiz.com' },
      { key: 'apiKey', label: 'API key', labelAr: 'مفتاح الـ API', secret: true, required: true, help: 'Postiz: Settings, Public API.', helpAr: 'Postiz: الإعدادات، Public API.' },
      { key: 'integrationId', label: 'Channel (integration) ID', labelAr: 'معرّف القناة', secret: false, required: true, help: 'The channel to post to, from GET /public/v1/integrations.', helpAr: 'القناة المراد النشر عليها، من GET /public/v1/integrations.' },
    ],
  },
  async check() {
    return { ok: false, error: 'Postiz adapter is not enabled yet' }
  },
  async publish() {
    throw new PublishError('Postiz adapter is not enabled yet')
  },
}
