// Authenticated section: always render per-request (session + fresh data).
export const dynamic = 'force-dynamic'

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return children
}
