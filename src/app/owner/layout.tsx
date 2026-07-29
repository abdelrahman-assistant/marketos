import { OwnerShell } from '@/components/OwnerShell'

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  return <OwnerShell>{children}</OwnerShell>
}
