import { redirectIfAuthenticated } from '@/lib/guards'
import Link from 'next/link'
import Image from 'next/image'

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await redirectIfAuthenticated()
  return (
    <div className="flex min-h-screen flex-col bg-[#0A1628] font-sans selection:bg-[#2563EB] selection:text-white">
      {/* Simple Minimal Header */}
      <header className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-50">
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <img 
            alt="PortfolioHub" 
            className="h-10 w-10 object-contain rounded-xl shadow-md border border-[#1E3A5F] group-hover:scale-105 transition-transform" 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuCewzyrWIZV7eXyrdPBWSz0sqVLaa-BV_0Pgzs9IiBUC8HVZ005ZmR7Xr6VJv5ymYERSjE060vKyCduYjxr9PAiCbusfo59e6ta8Ade_BS9aMvYXHPinF3F58azPD3kV1FTkqZT8-dpoDFB1UxyyCyR0CA4oTKUZO0vF5XwSg_mtB589zIRPGqaLU7D15TJvUf3f7SLthsGh49qG0YkHaq_DAq6mpu-mj4mw-uOtYz7IeH3-ij0_UBmUOitF5M4LxTYX6Y"
          />
          <span className="text-white font-extrabold text-xl tracking-tight">PortfolioHub</span>
        </Link>
      </header>

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-20">
        {/* Background glow matching the hero */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[380px] bg-[#2563EB]/20 blur-[140px] rounded-full pointer-events-none"></div>
        
        <div className="relative w-full max-w-md z-10">
          {children}
        </div>
      </main>
    </div>
  )
}
