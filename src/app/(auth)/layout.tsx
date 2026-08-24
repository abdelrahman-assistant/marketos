import { redirectIfAuthenticated } from '@/lib/supabase/guards'
import { Navbar } from '@/components/marketing/Navbar'
import { Footer } from '@/components/marketing/Footer'

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await redirectIfAuthenticated()
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-16 sm:py-20">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(41,151,255,0.07),transparent_70%)]"
        />
        <div className="relative w-full max-w-md">{children}</div>
      </main>
      <Footer />
    </div>
  )
}
