import { proxyRoute } from '@/lib/api-client'

export async function GET(request: Request) {
  return proxyRoute('channelBillingStatus', request)
}

export async function POST(request: Request) {
  return proxyRoute('channelBillingCheckout', request)
}
