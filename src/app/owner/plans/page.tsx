import { Plus } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'

const plans = [
  { name: 'Free', price: 0, features: ['1 workspace', 'Basic analytics', '5 posts/month'], subscribers: 0, color: 'var(--color-text-muted)' },
  { name: 'Starter', price: 299, features: ['3 workspaces', 'Advanced analytics', '50 posts/month', 'AI content generation'], subscribers: 0, color: 'var(--color-accent)' },
  { name: 'Pro', price: 999, features: ['Unlimited workspaces', 'All analytics', 'Unlimited posts', 'Priority support', 'Team collaboration'], subscribers: 0, color: 'var(--color-primary)' },
]

export default async function OwnerPlansPage() {
  return (
    <div>
      <OwnerPageHeader title="Plans" description="Manage subscription plans and pricing." />
      <div className="grid gap-4 md:grid-cols-3 mb-6">
        {plans.map((p) => (
          <Card key={p.name}>
            <h3 className="text-lg font-bold mb-1" style={{ color: p.color }}>{p.name}</h3>
            <p className="text-2xl font-bold mb-4 text-[var(--color-text-primary)]">{p.price === 0 ? 'Free' : `${p.price} EGP`}<span className="text-xs font-normal text-[var(--color-text-muted)]">/mo</span></p>
            <ul className="space-y-1.5 mb-4">
              {p.features.map((f) => (
                <li key={f} className="text-xs text-[var(--color-text-secondary)] flex items-center gap-1.5">
                  <span className="text-[var(--color-success)]">✓</span> {f}
                </li>
              ))}
            </ul>
            <p className="text-xs text-[var(--color-text-muted)]">{p.subscribers} active subscribers</p>
          </Card>
        ))}
      </div>
      <div className="flex justify-center">
        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] text-white text-sm font-medium hover:opacity-90 transition-opacity">
          <Plus className="h-4 w-4" /> Add Plan
        </button>
      </div>
    </div>
  )
}
