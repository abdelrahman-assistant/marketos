import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'

export default function OwnerSettingsPage() {
  return (
    <div>
      <OwnerPageHeader title="Platform Settings" description="Configure global platform settings." />
      <div className="space-y-6">
        <Card>
          <h3 className="text-sm font-semibold mb-3">General</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Platform Name</label>
              <input type="text" defaultValue="MarketOS" className="w-full px-3 py-2 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Support Email</label>
              <input type="email" defaultValue="support@marketos.com" className="w-full px-3 py-2 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)]" />
            </div>
          </div>
        </Card>
        <Card>
          <h3 className="text-sm font-semibold mb-3">Integrations</h3>
          <div className="space-y-3">
            {['Meta API', 'Paymob', 'Cloudinary', 'OpenAI'].map((name) => (
              <div key={name} className="flex items-center justify-between py-2">
                <span className="text-sm text-[var(--color-text-primary)]">{name}</span>
                <span className="text-xs text-[var(--color-success)]">Configured</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="text-sm font-semibold mb-3">Danger Zone</h3>
          <p className="text-xs text-[var(--color-text-muted)] mb-3">Actions here are irreversible.</p>
          <button className="px-4 py-2 text-xs font-medium text-white bg-[var(--color-danger)] rounded-[var(--radius-md)] hover:opacity-90 transition-opacity">
            Reset Platform Data
          </button>
        </Card>
      </div>
    </div>
  )
}
