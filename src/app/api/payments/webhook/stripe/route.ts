import { proxyRoute } from '@/lib/api-client'

export async function POST(request: Request) {
  return proxyRoute('paymentsStripeWebhook', request)
}
