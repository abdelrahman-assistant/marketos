'use client'

import { useState } from 'react'
import Link from 'next/link'

export function MarketingPage() {
  const [activeTab, setActiveTab] = useState<'builder' | 'analytics'>('builder')
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&display=swap');
        .marketing-page { font-family: 'Cairo', sans-serif !important; direction: rtl; }
        .marketing-page .bg-gradient-cta { background: linear-gradient(135deg, #2563EB 0%, #38BDF8 100%); }
        .marketing-page .pro-card-bg { background: linear-gradient(180deg, #162a4a 0%, #0D2244 100%); }
        .marketing-page .hero-perspective { perspective: 1200px; }
        .marketing-page .hero-tilt { transform: rotateX(6deg); transition: transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1); }
        .marketing-page .hero-tilt:hover { transform: rotateX(2deg) translateY(-6px); }
        .marketing-page .watermark-num {
          position: absolute; top: -12px; right: 16px; font-size: 120px; line-height: 1;
          font-weight: 800; color: #1E3A5F; opacity: 0.45; user-select: none; pointer-events: none; z-index: 1;
        }
        .marketing-page .hero-glow {
          background: radial-gradient(ellipse 70% 50% at 50% -10%, rgba(37, 99, 235, 0.28), transparent 75%);
        }
      `}} />
      <div className="marketing-page min-h-screen bg-[#0A1628] text-[#94A3B8] antialiased selection:bg-[#2563EB] selection:text-white">
        
{/* BEGIN: Navbar */}
<header className="fixed top-0 left-0 right-0 h-[72px] z-50 bg-[#0A1628]/80 backdrop-blur-md border-b border-[#1E3A5F] transition-all duration-300">
  <div className="max-w-[1200px] h-full mx-auto px-4 sm:px-6 flex items-center justify-between relative z-50">
    {/* Right Side (RTL Start): Logo & Brand Name */}
    <a className="flex items-center gap-3 group shrink-0" href="#">
      <img alt="شعار PortfolioHub" className="h-10 w-10 object-contain rounded-xl shadow-md border border-[#1E3A5F] group-hover:scale-105 transition-transform" height="40" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCewzyrWIZV7eXyrdPBWSz0sqVLaa-BV_0Pgzs9IiBUC8HVZ005ZmR7Xr6VJv5ymYERSjE060vKyCduYjxr9PAiCbusfo59e6ta8Ade_BS9aMvYXHPinF3F58azPD3kV1FTkqZT8-dpoDFB1UxyyCyR0CA4oTKUZO0vF5XwSg_mtB589zIRPGqaLU7D15TJvUf3f7SLthsGh49qG0YkHaq_DAq6mpu-mj4mw-uOtYz7IeH3-ij0_UBmUOitF5M4LxTYX6Y" width="40"/>
      <span className="text-white font-extrabold text-xl tracking-tight">PortfolioHub</span>
    </a>

    {/* Center: Desktop Navigation Links */}
    <nav className="hidden lg:flex items-center gap-10 text-base font-semibold">
      <a className="text-[#94A3B8] hover:text-white transition-colors duration-200" href="#features">المميزات</a>
      <a className="text-[#94A3B8] hover:text-white transition-colors duration-200" href="#pricing">التسعير</a>
      <a className="text-[#94A3B8] hover:text-white transition-colors duration-200" href="#how-it-works">كيف يعمل</a>
    </nav>

    {/* Left Side: Desktop Action Icons & CTA */}
    <div className="hidden lg:flex items-center gap-4 shrink-0">
      <button aria-label="تبديل الوضع" className="w-9 h-9 flex items-center justify-center rounded-xl border border-[#1E3A5F] bg-[#111F35] text-[#94A3B8] hover:text-white hover:border-[#2563EB] transition-colors">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="4"></circle>
          <path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path>
          <path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path>
          <path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path>
        </svg>
      </button>
      <button aria-label="تغيير اللغة" className="h-9 px-2.5 flex items-center justify-center gap-1.5 rounded-xl border border-[#1E3A5F] bg-[#111F35] text-[#94A3B8] hover:text-white hover:border-[#2563EB] transition-colors">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="2" x2="22" y1="12" y2="12"></line>
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
        </svg>
        <span className="text-xs font-bold text-white pt-0.5">ع</span>
      </button>
      <Link href="/login" className="text-[#94A3B8] hover:text-white font-bold text-sm transition-colors duration-200">
        تسجيل الدخول
      </Link>
      <Link href="/register" className="bg-gradient-cta text-white px-6 py-2.5 rounded-full font-bold text-sm shadow-lg shadow-blue-600/25 hover:opacity-95 hover:shadow-blue-500/35 active:scale-95 transition-all duration-200">
        ابدأ مجاناً
      </Link>
    </div>

    {/* Mobile Action Icons & Hamburger */}
    <div className="flex lg:hidden items-center gap-3 shrink-0">
      <Link href="/register" className="bg-gradient-cta text-white px-4 py-2 rounded-full font-bold text-xs shadow-lg shadow-blue-600/25 hover:opacity-95 transition-all duration-200">
        ابدأ مجاناً
      </Link>
      <button 
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="p-2 -m-2 text-[#94A3B8] hover:text-white transition-colors focus:outline-none"
        aria-label="Toggle Menu"
      >
        {isMobileMenuOpen ? (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        )}
      </button>
    </div>
  </div>

  {/* Mobile Menu Dropdown */}
  {isMobileMenuOpen && (
    <div className="absolute top-[72px] left-0 right-0 bg-[#0A1628] border-b border-[#1E3A5F] px-4 py-6 flex flex-col gap-6 shadow-2xl lg:hidden z-40">
      <nav className="flex flex-col gap-5">
        <a href="#features" onClick={() => setIsMobileMenuOpen(false)} className="text-[#94A3B8] hover:text-white text-base font-semibold flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]"></span>
          المميزات
        </a>
        <a href="#pricing" onClick={() => setIsMobileMenuOpen(false)} className="text-[#94A3B8] hover:text-white text-base font-semibold flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]"></span>
          التسعير
        </a>
        <a href="#how-it-works" onClick={() => setIsMobileMenuOpen(false)} className="text-[#94A3B8] hover:text-white text-base font-semibold flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]"></span>
          كيف يعمل
        </a>
      </nav>
      
      <div className="w-full h-px bg-[#1E3A5F]"></div>
      
      <div className="flex flex-col gap-5">
        <Link href="/login" onClick={() => setIsMobileMenuOpen(false)} className="w-full flex items-center justify-center bg-[#111F35] border border-[#1E3A5F] text-white py-3.5 rounded-xl font-bold text-sm hover:bg-[#1E3A5F] transition-colors shadow-sm">
          تسجيل الدخول
        </Link>
        
        <div className="flex justify-center gap-4">
          <button className="w-11 h-11 flex items-center justify-center rounded-xl border border-[#1E3A5F] bg-[#111F35] text-[#94A3B8] hover:text-white hover:border-[#2563EB] transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="4"></circle>
              <path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path>
              <path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path>
              <path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path>
            </svg>
          </button>
          <button className="h-11 px-4 flex items-center justify-center gap-2 rounded-xl border border-[#1E3A5F] bg-[#111F35] text-[#94A3B8] hover:text-white hover:border-[#2563EB] transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="2" x2="22" y1="12" y2="12"></line>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            </svg>
            <span className="text-sm font-bold text-white pt-0.5">ع</span>
          </button>
        </div>
      </div>
    </div>
  )}
</header>
{/* END: Navbar */}
<main>
{/* BEGIN: Hero (100vh) */}
<section className="min-h-screen pt-32 pb-20 flex flex-col items-center justify-center text-center relative overflow-hidden hero-glow px-6">
<div className="max-w-[1200px] mx-auto flex flex-col items-center">
{/* Small Pill Above Headline */}
<div className="inline-flex items-center gap-2 border border-[#1E3A5F] bg-[#111F35] text-[#38BDF8] text-sm font-semibold px-5 py-1.5 rounded-full mb-8 shadow-sm">
<span>✦</span>
<span>المنصة الأولى لكتّاب المحتوى الفريلانس في العالم العربي</span>
</div>
{/* Headline 72px */}
<h1 className="text-4xl sm:text-6xl md:text-[72px] font-extrabold text-white leading-[1.15] tracking-tight max-w-4xl mx-auto">
          ابنِ بورتفوليوك. أدِر شغلك.
        </h1>
{/* Subheadline 20px, #94A3B8, max-width 560px */}
<p className="text-[#94A3B8] text-lg sm:text-[20px] font-normal max-w-[560px] mx-auto mt-6 leading-relaxed">
          منصة واحدة لكتّاب المحتوى الفريلانس — بورتفوليو احترافي، وأدوات لإدارة عملائك بكل كفاءة.
        </p>
{/* CTA Row */}
<div className="flex flex-col sm:flex-row items-center gap-4 justify-center mt-10 w-full sm:w-auto">
<a className="w-full sm:w-auto bg-gradient-cta text-white px-8 py-3.5 rounded-full font-bold text-lg shadow-xl shadow-blue-600/30 hover:opacity-95 hover:scale-[1.02] active:scale-95 transition-all text-center" href="#pricing">
            ابدأ مجاناً ←
          </a>
<a className="w-full sm:w-auto bg-transparent border border-white/20 text-white px-8 py-3.5 rounded-full font-semibold text-lg hover:bg-white/5 transition-all text-center" href="#how-it-works">
            شاهد كيف يعمل
          </a>
</div>
{/* Trust Badges (Strict: no 'مجاناً للأبد') */}
<div className="flex flex-wrap items-center justify-center gap-6 mt-8 text-sm font-medium text-[#94A3B8]">
<span className="flex items-center gap-1.5"><span className="text-[#38BDF8]">✓</span> بدون بطاقة ائتمان</span>
<span className="text-[#1E3A5F]">•</span>
<span className="flex items-center gap-1.5"><span className="text-[#38BDF8]">✓</span> مجاناً</span>
<span className="text-[#1E3A5F]">•</span>
<span className="flex items-center gap-1.5"><span className="text-[#38BDF8]">✓</span> إعداد في دقيقتين</span>
</div>
{/* Realistic MacBook Mockup with 3D Perspective Tilt rotateX(6deg) & Subtle Glow */}
<div className="w-full max-w-5xl mt-14 relative hero-perspective">
<div className="hero-tilt relative mx-auto rounded-t-2xl bg-[#1E293B] p-3 sm:p-4 border border-[#1E3A5F] shadow-[0_30px_90px_rgba(0,0,0,0.85),0_0_50px_rgba(37,99,235,0.22)]">
{/* MacBook Display Bezel Header */}
<div className="flex items-center justify-between px-3 py-2 bg-[#0A1628] rounded-t-xl mb-2.5 border border-[#1E3A5F]/70">
<div className="flex items-center gap-1.5">
<span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]/80"></span>
<span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]/80"></span>
<span className="w-2.5 h-2.5 rounded-full bg-[#10B981]/80"></span>
</div>
<div className="text-xs text-[#94A3B8] font-medium tracking-wide">portfoliohub.app/builder</div>
<div className="w-10"></div>
</div>
{/* Builder Screen https://lh3.googleusercontent.com/aida-public/AB6AXuA5byYpK0eyF_WZWOXwPNWjDgapYGPe3ZRFWWj-R6nHqJpS-ly6OmquKfrKtXZI1A7TT719QlRZrT9PlPv7sL8YoT95Q_t8Zm0ZNo72J6zE9u88z3kxmTlQj6N12EoONssgylgYjMqJ1tJRdEeyS8tMuOUobY91I1cxweJkcALCuqwYdI70Nfatw8y85mmccecjG4Je4u1YYE-XzeG-AZBnYamPhvVRGaLSyYlVyXFCXBFZw3hU5v33B45UHo2lyz1y1ks */}
<div className="overflow-hidden rounded-lg bg-black border border-[#1E3A5F]/50 aspect-[16/9.5]">
<img alt="بيلدر PortfolioHub" className="w-full h-full object-cover object-top" loading="eager" src="https://lh3.googleusercontent.com/aida-public/AB6AXuC1h5GTSV2_j5pJejAdHXFucSGJhPDeZ8gga3d6w4paWet4TZ87xgClMklOyYaZphh2WrMWaWwfWyCHZuILvtIICaYnnKMxHhGTaTnVOwM6e2LYH_tkE3B0Bb5HiLgb2t5YRh5J_YU287Vnfbydej4eUbT9klnsUKJ9xw6btPh7BHq3nNkMrRLdj9JfnMECo_rIZfYvP_QNYUvqZDpIF8vxuPHyYxJV9cpUBDrj6S80AlGdS_hk2ml4RnvOGJ52VYcNeU4"/>
</div>
</div>
{/* MacBook Lip/Base */}
<div className="w-[102%] -mr-[1%] h-3.5 bg-[#0f172a] rounded-b-xl border-t border-[#334155] shadow-2xl"></div>
</div>
</div>
</section>
{/* END: Hero */}
{/* BEGIN: Sticky Scroll "شوف كيف بيشتغل" */}
<section className="py-28 relative border-t border-[#1E3A5F] px-6" id="how-it-works">
<div className="max-w-[1200px] mx-auto">
{/* Centered 48px title */}
<div className="text-center max-w-2xl mx-auto mb-16">
<h2 className="text-3xl sm:text-4xl md:text-[48px] font-extrabold text-white leading-tight mb-4">
            شوف كيف بيشتغل
          </h2>
<p className="text-[#94A3B8] text-lg">تجربة سلسة متكاملة بين تصميم معرض أعمالك ومتابعة أرقامك الحقيقية في منصة واحدة متناسقة.</p>
</div>
<div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
{/* Narrative Column (Right in RTL) */}
<div className="lg:col-span-5 flex flex-col gap-6 order-2 lg:order-1">
{/* Block 01 — البورتفوليو */}
<div 
    className={`p-8 rounded-2xl cursor-pointer border transition-all duration-300 shadow-lg ${activeTab === 'builder' ? 'border-[#2563EB] bg-[#111F35] shadow-blue-500/10' : 'border-[#1E3A5F] bg-[#111F35]/50 hover:border-[#1E3A5F] hover:bg-[#111F35]'}`}
    onClick={() => setActiveTab('builder')}
  >
<span className="inline-block text-xs font-bold text-[#38BDF8] bg-blue-950/70 border border-[#2563EB]/50 px-3 py-1 rounded-full mb-3">01 — البورتفوليو</span>
<h3 className="text-2xl font-bold text-white mb-2">اعمل بورتفوليوك بنفسك في دقائق</h3>
<p className="text-[#94A3B8] text-base leading-relaxed mb-4">تحكم كامل في الشكل والمحتوى بدون مبرمج وبدون تعقيد، مع خيارات تخصيص فورية.</p>
<ul className="space-y-3 text-sm text-[#94A3B8]">
<li className="flex items-center gap-2.5">
<svg className="w-4 h-4 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span>تخصيص الأقسام وسيرة العمل بمرونة</span>
</li>
<li className="flex items-center gap-2.5">
<svg className="w-4 h-4 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span>زر مباشر للتواصل الفوري عبر واتساب</span>
</li>
<li className="flex items-center gap-2.5">
<svg className="w-4 h-4 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span>معاينة فورية تفاعلية للهواتف وشاشات الكمبيوتر</span>
</li>
</ul>
</div>
{/* Block 02 — الإحصائيات */}
<div 
    className={`p-8 rounded-2xl cursor-pointer border transition-all duration-300 shadow-lg ${activeTab === 'analytics' ? 'border-[#2563EB] bg-[#111F35] shadow-blue-500/10' : 'border-[#1E3A5F] bg-[#111F35]/50 hover:border-[#1E3A5F] hover:bg-[#111F35]'}`}
    onClick={() => setActiveTab('analytics')}
  >
<span className="inline-block text-xs font-bold text-[#94A3B8] bg-[#0A1628] border border-[#1E3A5F] px-3 py-1 rounded-full mb-3">02 — الإحصائيات</span>
<h3 className="text-2xl font-bold text-white mb-2">تابع أداء بورتفوليوك لحظة بلحظة</h3>
<p className="text-[#94A3B8] text-base leading-relaxed mb-4">إحصائيات الزيارات، تفاعل الزوار، وأفضل مشاريعك أداءً — كل التفاصيل واضحة أمامك.</p>
<ul className="space-y-3 text-sm text-[#94A3B8]">
<li className="flex items-center gap-2.5">
<svg className="w-4 h-4 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span>معدل قراءة المشاريع وزمن التفاعل</span>
</li>
<li className="flex items-center gap-2.5">
<svg className="w-4 h-4 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span>خريطة الدول الأكثر زيارة وتصفحاً</span>
</li>
<li className="flex items-center gap-2.5">
<svg className="w-4 h-4 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span>تقارير النقرات والرسائل المباشرة الواردة</span>
</li>
</ul>
</div>
</div>
{/* Realistic dark silver MacBook showing Builder & Analytics with crossfade */}
<div className="lg:col-span-7 flex flex-col items-center order-1 lg:order-2">
{/* Tab Switcher Control */}
<div className="flex items-center bg-[#111F35] p-1.5 rounded-full border border-[#1E3A5F] mb-6 gap-2">
{/* Builder Tab Button */}
  <button 
    className={`px-5 py-2 rounded-full text-sm font-bold transition duration-200 shadow-sm ${activeTab === 'builder' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8] hover:text-white'}`}
    onClick={() => setActiveTab('builder')}
  >
    معاينة البيلدر
  </button>
{/* Analytics Tab Button */}
  <button 
    className={`px-5 py-2 rounded-full text-sm font-bold transition duration-200 shadow-sm ${activeTab === 'analytics' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8] hover:text-white'}`}
    onClick={() => setActiveTab('analytics')}
  >
    معاينة التحليلات
  </button>
</div>
{/* MacBook Display Frame */}
<div className="w-full bg-[#1E293B] p-3 md:p-4 rounded-2xl border border-[#1E3A5F] shadow-[0_30px_70px_rgba(0,0,0,0.7)]">
{/* Notch Header */}
<div className="flex items-center justify-between pb-3 border-b border-[#1E3A5F]/60 px-2">
<div className="flex items-center gap-1.5">
<div className="w-2.5 h-2.5 rounded-full bg-[#EF4444]/70"></div>
<div className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]/70"></div>
<div className="w-2.5 h-2.5 rounded-full bg-[#10B981]/70"></div>
</div>
<div className="text-[11px] text-[#94A3B8] font-semibold">PortfolioHub Engine</div>
<div className="w-8"></div>
</div>
{/* Screen Displays with Crossfade */}
<div className="relative overflow-hidden rounded-lg bg-black mt-3 aspect-[16/10]">
<img alt="شاشة بناء البورتفوليو" className={`w-full h-full object-cover object-top transition-opacity duration-300 absolute inset-0 ${activeTab === 'builder' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} src="https://lh3.googleusercontent.com/aida-public/AB6AXuDp1JH4-btEzcCgzpdTQstl1GFGYq2-splmkfJ1mS8TTmvH7kWM2zf40RRnLtVXo-QHPxv8gO5TcP5ZFoTreEQ9sIOn7hgtoZEDXrK8vhVcfzjr5bE2HkT2aDAsphq3zaAPTkDOLEnDfA9bwZ4sA0KIx6KL9nT85Y6QqPL3Vx83mLKxMp_s6ela0zbYZG3yNHPZ6Vq-xgSmuT7gEYyQDXW6xHlzYy2AhujVMkJrEaLb8TvONYyV9t9EfNrMn4Er5ja-hq4" />
<img alt="شاشة لوحة تحليلات الزيارات" className={`w-full h-full object-cover object-top transition-opacity duration-300 absolute inset-0 ${activeTab === 'analytics' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} src="https://lh3.googleusercontent.com/aida-public/AB6AXuAnazx65KbGRvpTb7w6wLDh_1vsy6JKjowAOu3umDKjijyCkgRyBjmfhi0BXsgPwP8-5RQ_nafrx6YzEUvqUg1z4mnh4M2T9KVxOEQ0suyamC3hQYLNL3BjyW0_dpGDi7haie2uafxKmXFyXSstOKAU9IvA0MCpYnxajbEJ153a-KoK29XWAmLpqYS7nUhN3YGejjIQyOvYtcbsw0rySQlCZY2BeRu2BDEoOpBdZeG4gy6NBZeLZZrr1bYx0repbqVzt_4" />
</div>
</div>
<div className="w-[102%] -mr-[1%] h-3.5 bg-[#0f172a] rounded-b-xl border-t border-[#334155] shadow-md"></div>
</div>
</div>
</div>
</section>
{/* END: HowItWorksSection */}
{/* BEGIN: Workspaces Section */}
<section className="py-28 bg-[#0A1628] border-t border-[#1E3A5F] px-6" id="features">
<div className="max-w-[1200px] mx-auto">
{/* Section Header */}
<div className="text-center max-w-3xl mx-auto mb-16">
<h2 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold text-white leading-tight mb-4">
            الـ Workspace — مكتبك الخاص مع كل عميل
          </h2>
<p className="text-[#94A3B8] text-lg">
            مش بس مجلد — ده بيئة شغل كاملة لكل عميل عندك
          </p>
</div>
{/* 6 cards in 3-column grid (2 rows). NO ICONS, NO EMOJIS. Cairo Bold 120px #1E3A5F watermark at top-right */}
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
{/* Card 01 */}
<div className="relative overflow-hidden bg-[#111F35] border border-[#1E3A5F] rounded-2xl p-8 hover:border-[#2563EB]/80 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-start min-h-[220px]">
<div className="watermark-num">01</div>
<div className="relative z-10">
<h3 className="text-2xl font-bold text-white mb-3">ورك سبيس مستقلة</h3>
<p className="text-[#94A3B8] text-base leading-relaxed">كل عميل في بيئة شغل منفصلة — محتواه وفريقه وملفاته في مكانه.</p>
</div>
</div>
{/* Card 02 */}
<div className="relative overflow-hidden bg-[#111F35] border border-[#1E3A5F] rounded-2xl p-8 hover:border-[#2563EB]/80 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-start min-h-[220px]">
<div className="watermark-num">02</div>
<div className="relative z-10">
<h3 className="text-2xl font-bold text-white mb-3">إدارة الفريق</h3>
<p className="text-[#94A3B8] text-base leading-relaxed">ضيف مانجر أو موظف على أي عميل بصلاحيات مختلفة لكل دور.</p>
</div>
</div>
{/* Card 03 */}
<div className="relative overflow-hidden bg-[#111F35] border border-[#1E3A5F] rounded-2xl p-8 hover:border-[#2563EB]/80 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-start min-h-[220px]">
<div className="watermark-num">03</div>
<div className="relative z-10">
<h3 className="text-2xl font-bold text-white mb-3">كتابة وإدارة المحتوى</h3>
<p className="text-[#94A3B8] text-base leading-relaxed">اكتب البوست، راجعه مع فريقك، وتابع حالته في ثانية.</p>
</div>
</div>
{/* Card 04 */}
<div className="relative overflow-hidden bg-[#111F35] border border-[#1E3A5F] rounded-2xl p-8 hover:border-[#2563EB]/80 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-start min-h-[220px]">
<div className="watermark-num">04</div>
<div className="relative z-10">
<h3 className="text-2xl font-bold text-white mb-3">تخطيط المحتوى</h3>
<p className="text-[#94A3B8] text-base leading-relaxed">خطط لمحتوى الشهر القادم وشوف كل البوستات على جدول واحد.</p>
</div>
</div>
{/* Card 05 */}
<div className="relative overflow-hidden bg-[#111F35] border border-[#1E3A5F] rounded-2xl p-8 hover:border-[#2563EB]/80 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-start min-h-[220px]">
<div className="watermark-num">05</div>
<div className="relative z-10">
<h3 className="text-2xl font-bold text-white mb-3">مكتبة الملفات</h3>
<p className="text-[#94A3B8] text-base leading-relaxed">ارفع الصور والفيديوهات واستخدمها في أي بوست في أي وقت.</p>
</div>
</div>
{/* Card 06 */}
<div className="relative overflow-hidden bg-[#111F35] border border-[#1E3A5F] rounded-2xl p-8 hover:border-[#2563EB]/80 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-start min-h-[220px]">
<div className="watermark-num">06</div>
<div className="relative z-10">
<h3 className="text-2xl font-bold text-white mb-3">استراتيجية العميل</h3>
<p className="text-[#94A3B8] text-base leading-relaxed">حدد نقاط قوة عميلك، اعمل SWOT، وابني عليه استراتيجية محتوى.</p>
</div>
</div>
</div>
</div>
</section>
{/* END: Workspaces Section */}
{/* BEGIN: Pricing Section */}
<section className="py-28 relative border-t border-[#1E3A5F] px-6" id="pricing">
<div className="max-w-[1200px] mx-auto">
{/* Section Header */}
<div className="text-center max-w-2xl mx-auto mb-10">
<h2 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold text-white leading-tight mb-3">
            اختار الباقة المناسبة
          </h2>
<p className="text-[#94A3B8] text-lg">
            ابدأ مجاناً وقم بالترقية مع نمو عملك ومشاريعك
          </p>
</div>
{/* Billing Frequency Toggle (saves 33%) */}
<div className="flex items-center justify-center mb-16">
<div className="inline-flex items-center bg-[#111F35] p-1.5 rounded-full border border-[#1E3A5F]">
<button 
    className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-200 ${billingCycle === 'monthly' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8] hover:text-white'}`}
    onClick={() => setBillingCycle('monthly')}
  >
    شهري
  </button>
<button 
    className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-200 flex items-center gap-1.5 ${billingCycle === 'annual' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8] hover:text-white'}`}
    onClick={() => setBillingCycle('annual')}
  >
    <span>سنوي</span>
    <span className="bg-[#38BDF8]/15 text-[#38BDF8] text-xs px-2.5 py-0.5 rounded-full font-bold">وفر 33%</span>
  </button>
</div>
</div>
{/* 2 Pricing Cards Grid */}
<div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
{/* Free Plan Card */}
<div className="bg-[#111F35] border border-[#1E3A5F] rounded-2xl p-8 flex flex-col justify-between">
<div>
<h3 className="text-2xl font-bold text-white mb-2">الباقة المجانية</h3>
<p className="text-sm text-[#94A3B8] mb-6">مثالية للمبتدئين لبدء عرض أعمالهم وجذب أول العملاء دون أي تكلفة.</p>
<div className="mb-8">
<div className="flex items-baseline gap-2">
<span className="text-4xl font-extrabold text-white">مجاناً</span>
</div>
</div>
<div className="w-full h-px bg-[#1E3A5F] mb-8"></div>
<ul className="space-y-4 text-sm text-[#94A3B8]">
<li className="flex items-center gap-3">
<svg className="w-5 h-5 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span>3 مساحات عمل (Workspaces)</span>
</li>
<li className="flex items-center gap-3">
<svg className="w-5 h-5 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span>بورتفوليو أساسي (Basic Portfolio)</span>
</li>
<li className="flex items-center gap-3">
<svg className="w-5 h-5 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span>إحصائيات أساسية</span>
</li>
<li className="flex items-center gap-3">
<svg className="w-5 h-5 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span>دعم عبر البريد</span>
</li>
</ul>
</div>
<div className="mt-10">
<a className="block w-full py-3.5 px-6 rounded-full border border-white/20 text-white font-bold text-center hover:bg-white/5 transition-all text-sm" href="/register">
                ابدأ مجاناً الآن
              </a>
</div>
</div>
{/* Pro Plan Card (Visually Elevated, Glow, No Custom Domain) */}
<div className="pro-card-bg border-2 border-[#2563EB] rounded-2xl p-8 flex flex-col justify-between relative shadow-[0_0_50px_rgba(37,99,235,0.3)]">
<div className="absolute -top-3.5 left-8 bg-gradient-cta text-white text-xs font-bold px-3.5 py-1 rounded-full shadow-md">
              الأكثر شعبية
            </div>
<div>
<h3 className="text-2xl font-bold text-white mb-2">باقة المحترفين (Pro)</h3>
<p className="text-sm text-[#94A3B8] mb-6">للكتّاب المستقلين وصناع المحتوى الذين يديرون عدة عملاء ومشاريع.</p>
<div className="mb-8">
<div className="flex items-baseline gap-2">
<span className="text-4xl font-extrabold text-white">
    {billingCycle === 'monthly' ? '150 جنيه' : '1,200 جنيه'}
  </span>
  <span className="text-sm text-[#94A3B8]">
    {billingCycle === 'monthly' ? '/ شهرياً' : '/ سنوياً'}
  </span>
</div>
<p className="text-xs text-[#38BDF8] mt-1.5">
  {billingCycle === 'monthly' 
    ? 'تجديد شهري مرن، يمكنك الإلغاء بأي وقت' 
    : 'وفر 33% مع خطة الدفع السنوية (ما يعادل 100 جنيه شهرياً)'}
</p>
</div>
<div className="w-full h-px bg-[#1E3A5F] mb-8"></div>
<ul className="space-y-4 text-sm text-white">
<li className="flex items-center gap-3">
<svg className="w-5 h-5 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span className="font-semibold">10 مساحات عمل (Workspaces)</span>
</li>
<li className="flex items-center gap-3">
<svg className="w-5 h-5 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span className="font-semibold">Advanced Portfolio مخصص بالكامل</span>
</li>
<li className="flex items-center gap-3">
<svg className="w-5 h-5 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span className="font-semibold">إحصائيات متقدمة</span>
</li>
<li className="flex items-center gap-3">
<svg className="w-5 h-5 text-[#38BDF8] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>
<span className="font-semibold">أولوية الدعم 24/7</span>
</li>
</ul>
</div>
<div className="mt-10">
<a className="block w-full py-3.5 px-6 rounded-full bg-gradient-cta text-white font-bold text-center shadow-lg shadow-blue-500/25 hover:opacity-95 transition-all text-sm" href="/register">
                اشترك في Pro ←
              </a>
</div>
</div>
</div>
</div>
</section>
{/* END: Pricing Section */}
</main>
{/* BEGIN: Footer */}
<footer className="bg-[#060E1A] pt-20 pb-10 border-t border-[#1E3A5F] relative overflow-hidden">
  {/* Optional subtle glow at the bottom */}
  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[800px] h-[200px] bg-[#2563EB]/10 blur-[120px] rounded-t-full pointer-events-none"></div>
  
  <div className="max-w-[1200px] mx-auto px-6 relative z-10">
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8 mb-16">
      
      {/* Brand Column (takes 4 cols on large screens) */}
      <div className="lg:col-span-4 flex flex-col gap-6">
        <a className="flex items-center gap-3 shrink-0" href="#">
          <img alt="شعار PortfolioHub" className="h-10 w-10 object-contain rounded-xl border border-[#1E3A5F] bg-[#111F35] shadow-md p-0.5" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBPHNhdcwASCRk1bhkTSpFJjlfG5_hxA3hGB4oiOLBert-tjeV2f86tEA6Mrmg1TkWo3h2YW7YIRWrak9r7gRGPyXtM4XjGnQ6h6xpqpzEhVXRQgIYZcLR_XttLmdp4G2zVUfCq0O9XRUjEZlmxHx2jWvMoHmwV6vLP5JQvQO0FKjOMXRDyd5tl-eXX0xY4IZCp-NPozJ_U1KJB-MBwRujNsMI9lSSQKxwCw3rjd3EzM1yr5b-mXsY1htQoTodLHTyrIhg" />
          <span className="text-white font-extrabold text-2xl tracking-tight">PortfolioHub</span>
        </a>
        <p className="text-[#94A3B8] text-sm leading-relaxed max-w-sm">
          نظام التشغيل الأول المخصص لفرق وكتّاب المحتوى المستقلين في العالم العربي. كل أدواتك من التخطيط للنشر في منصة واحدة متكاملة.
        </p>
        <div className="flex items-center gap-4 mt-2">
          {/* Twitter */}
          <a aria-label="حساب تويتر" className="w-10 h-10 rounded-full bg-[#111F35] border border-[#1E3A5F] flex items-center justify-center text-[#94A3B8] hover:text-white hover:border-[#38BDF8] hover:shadow-[0_0_15px_rgba(56,189,248,0.3)] transition-all duration-300" href="#">
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path></svg>
          </a>
          {/* LinkedIn */}
          <a aria-label="حساب لينكد إن" className="w-10 h-10 rounded-full bg-[#111F35] border border-[#1E3A5F] flex items-center justify-center text-[#94A3B8] hover:text-white hover:border-[#38BDF8] hover:shadow-[0_0_15px_rgba(56,189,248,0.3)] transition-all duration-300" href="#">
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.45 1.45 0 1 0-.01-2.9 1.45 1.45 0 0 0 .01 2.9m1.4 9.74v-8.37H5.06v8.37h2.8z"></path></svg>
          </a>
          {/* Instagram */}
          <a aria-label="حساب إنستغرام" className="w-10 h-10 rounded-full bg-[#111F35] border border-[#1E3A5F] flex items-center justify-center text-[#94A3B8] hover:text-white hover:border-[#38BDF8] hover:shadow-[0_0_15px_rgba(56,189,248,0.3)] transition-all duration-300" href="#">
            <svg className="w-4 h-4 fill-none stroke-current strokeWidth={2}" viewBox="0 0 24 24"><rect height="20" rx="5" ry="5" width="20" x="2" y="2"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"></line></svg>
          </a>
        </div>
      </div>

      {/* Links Columns (take 8 cols) */}
      <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-8">
        {/* Col 1 */}
        <div className="flex flex-col gap-5">
          <h4 className="text-white font-bold text-lg tracking-wide mb-1">المنتج</h4>
          <a href="#features" className="text-[#94A3B8] hover:text-[#38BDF8] hover:translate-x-[-4px] transition-all text-sm font-medium">المميزات الأساسية</a>
          <a href="#pricing" className="text-[#94A3B8] hover:text-[#38BDF8] hover:translate-x-[-4px] transition-all text-sm font-medium">باقات التسعير</a>
          <a href="#how-it-works" className="text-[#94A3B8] hover:text-[#38BDF8] hover:translate-x-[-4px] transition-all text-sm font-medium">كيف تعمل المنصة</a>
          <a href="#" className="text-[#94A3B8] hover:text-[#38BDF8] hover:translate-x-[-4px] transition-all text-sm font-medium">سجل التحديثات</a>
        </div>
        
        {/* Col 2 */}
        <div className="flex flex-col gap-5">
          <h4 className="text-white font-bold text-lg tracking-wide mb-1">الموارد</h4>
          <a href="#" className="text-[#94A3B8] hover:text-[#38BDF8] hover:translate-x-[-4px] transition-all text-sm font-medium">مركز المساعدة</a>
          <a href="#" className="text-[#94A3B8] hover:text-[#38BDF8] hover:translate-x-[-4px] transition-all text-sm font-medium">مدونة التسويق</a>
          <a href="#" className="text-[#94A3B8] hover:text-[#38BDF8] hover:translate-x-[-4px] transition-all text-sm font-medium">قوالب جاهزة</a>
          <a href="#" className="text-[#94A3B8] hover:text-[#38BDF8] hover:translate-x-[-4px] transition-all text-sm font-medium">دليل المستقلين</a>
        </div>

        {/* Col 3 */}
        <div className="flex flex-col gap-5">
          <h4 className="text-white font-bold text-lg tracking-wide mb-1">القانوني</h4>
          <a href="#" className="text-[#94A3B8] hover:text-[#38BDF8] hover:translate-x-[-4px] transition-all text-sm font-medium">الشروط والأحكام</a>
          <a href="/privacy" className="text-[#94A3B8] hover:text-[#38BDF8] hover:translate-x-[-4px] transition-all text-sm font-medium">سياسة الخصوصية</a>
          <a href="#" className="text-[#94A3B8] hover:text-[#38BDF8] hover:translate-x-[-4px] transition-all text-sm font-medium">أمان البيانات</a>
          <a href="/contact" className="text-[#94A3B8] hover:text-[#38BDF8] hover:translate-x-[-4px] transition-all text-sm font-medium">تواصل معنا</a>
        </div>
      </div>

    </div>

    {/* Bottom Bar */}
    <div className="pt-8 border-t border-[#1E3A5F]/60 flex flex-col md:flex-row items-center justify-between gap-4">
      <p className="text-[#94A3B8] text-sm font-medium">
        جميع الحقوق محفوظة © {new Date().getFullYear()} PortfolioHub.
      </p>
      <div className="flex items-center gap-2 text-sm text-[#94A3B8] font-medium">
        <span>صُنع بشغف في</span>
        <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
        <span>الوطن العربي</span>
      </div>
    </div>
  </div>
</footer>


      </div>
    </>
  )
}
