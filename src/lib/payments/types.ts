export interface PaymobConfig {
  apiKey: string
  hmacSecret: string
  integrationId: number
  iframeId: string
}

export interface PaymobOrderResponse {
  id: number
  created_at: string
  amount_cents: number
  currency: string
  status: string
}

export interface PaymobPaymentKeyResponse {
  token: string
  id: number
}

export interface PaymobWebhookPayload {
  type: string
  obj: {
    id: number
    success: boolean
    order: { id: number }
    data: {
      amount_cents?: number
      currency?: string
      created_at?: string
    }
    pending: boolean
    is_refund: boolean
    is_void: boolean
    is_auth: boolean
    captured_amount?: number
    error?: string
  }
  hmac?: string
}

export interface PaymentRecord {
  id: string
  subscription_id: string
  user_id: string
  provider: string
  order_id: string | null
  amount_egp: number
  currency: string
  status: 'pending' | 'completed' | 'failed' | 'refunded'
  created_at: string
  completed_at: string | null
}
