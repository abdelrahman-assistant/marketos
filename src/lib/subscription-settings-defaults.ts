export interface SubscriptionSettings {
  whatsappNumber: string
  monthlyPrice: string
  annualPrice: string
  annualSavings: string
  monthlyLabel: string
  annualLabel: string
}

export const SUBSCRIPTION_SETTINGS_DEFAULTS: SubscriptionSettings = {
  whatsappNumber: '201223789179',
  monthlyPrice: '150',
  annualPrice: '999',
  annualSavings: '44',
  monthlyLabel: 'شهري',
  annualLabel: 'سنوي',
}
