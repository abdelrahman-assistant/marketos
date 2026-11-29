import { proxyRoute } from '@/lib/api-client'

export async function GET(request: Request) {
  return proxyRoute('cronCheckExpired', request)
}

export const POST = GET
