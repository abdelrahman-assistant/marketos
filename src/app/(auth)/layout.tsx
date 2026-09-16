import { redirectIfAuthenticated } from '@/lib/guards'
import Link from 'next/link'
import { Globe } from 'lucide-react'

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await redirectIfAuthenticated()
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Alexandria:wght@300;400;500;600;700;800&display=swap');
        .auth-layout { font-family: 'Alexandria', sans-serif !important; direction: rtl; }
      `}} />
      <div className="auth-layout flex min-h-[100dvh] flex-col bg-[#050505] selection:bg-white/20 selection:text-white">
        
        {/* Ambient Glow */}
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-blue-500/15 blur-[120px] rounded-[100%] pointer-events-none" />

        {/* Minimal Header */}
        <header className="absolute top-0 left-0 right-0 p-8 flex justify-center items-center z-50">
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Globe className="w-5 h-5 text-white" strokeWidth={1.5} />
            </div>
            <span className="text-white font-semibold text-xl tracking-tight">PortfolioHub</span>
          </Link>
        </header>

        <main className="relative flex flex-1 items-center justify-center px-4 py-24 z-10">
          <div className="w-full max-w-md relative">
            {children}
          </div>
        </main>
      </div>
    </>
  )
}
