'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Check, LayoutTemplate, LineChart, Globe, Lock, Users, Briefcase, ChevronDown, Zap } from 'lucide-react'

// Custom easing for premium feel
const cubicBezier = [0.16, 1, 0.3, 1] as const

export function MarketingPage() {
  const [activeTab, setActiveTab] = useState<'builder' | 'analytics'>('builder')
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const shouldReduceMotion = useReducedMotion()

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Alexandria:wght@300;400;500;600;700;800&display=swap');
        .marketing-page { font-family: 'Alexandria', sans-serif !important; direction: rtl; }
        .hero-glow {
          background: radial-gradient(ellipse 80% 50% at 50% -20%, rgba(37, 99, 235, 0.15), transparent 70%);
        }
        .bento-glow {
          background: radial-gradient(circle at center, rgba(255,255,255,0.03) 0%, transparent 100%);
        }
      `}} />
      <div className="marketing-page min-h-screen bg-[#050505] text-[#A1A1AA] antialiased selection:bg-white/20 selection:text-white">
        
        {/* Floating Navbar */}
        <motion.header
          initial={shouldReduceMotion ? { opacity: 1 } : { y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: cubicBezier }}
          className="fixed top-6 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none"
        >
          <div className="flex items-center justify-between w-full max-w-5xl px-4 py-3 bg-[#0a0a0a]/80 backdrop-blur-2xl border border-white/10 rounded-[2rem] shadow-[0_8px_32px_rgba(0,0,0,0.4)] pointer-events-auto transition-all">
            
            {/* Logo */}
            <a className="flex items-center gap-3 group shrink-0" href="#">
              <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Globe className="w-4 h-4 text-white" strokeWidth={1.5} />
              </div>
              <span className="text-white font-semibold text-lg tracking-tight">PortfolioHub</span>
            </a>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
              <a className="text-white/60 hover:text-white transition-colors" href="#features">المميزات</a>
              <a className="text-white/60 hover:text-white transition-colors" href="#workspaces">مساحات العمل</a>
              <a className="text-white/60 hover:text-white transition-colors" href="#pricing">التسعير</a>
            </nav>

            {/* Desktop CTA */}
            <div className="hidden md:flex items-center gap-4 shrink-0">
              <Link href="/login" className="text-white/60 hover:text-white text-sm font-medium transition-colors">
                تسجيل الدخول
              </Link>
              <Link href="/register" className="group relative inline-flex items-center gap-3 pl-1.5 pr-4 py-1.5 rounded-full bg-white text-black font-semibold hover:scale-[0.98] transition-transform text-sm">
                <span>ابدأ مجاناً</span>
                <div className="w-6 h-6 rounded-full bg-black/10 flex items-center justify-center group-hover:-translate-x-0.5 transition-transform">
                  <ArrowLeft className="w-3 h-3" strokeWidth={2} />
                </div>
              </Link>
            </div>

            {/* Mobile Toggle */}
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden w-10 h-10 flex items-center justify-center rounded-full bg-white/5 border border-white/10 text-white"
            >
              <div className="relative w-4 h-4 flex items-center justify-center">
                <span className={`absolute h-px w-4 bg-white transition-all duration-300 ${isMobileMenuOpen ? 'rotate-45' : '-translate-y-1'}`} />
                <span className={`absolute h-px w-4 bg-white transition-all duration-300 ${isMobileMenuOpen ? '-rotate-45' : 'translate-y-1'}`} />
              </div>
            </button>
          </div>
        </motion.header>

        {/* Mobile Menu Expanded */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: cubicBezier }}
              className="fixed inset-0 z-40 bg-[#050505]/95 backdrop-blur-3xl pt-32 px-6 md:hidden"
            >
              <nav className="flex flex-col gap-8 text-2xl font-medium">
                <a href="#features" onClick={() => setIsMobileMenuOpen(false)} className="text-white/80 hover:text-white flex items-center justify-between">
                  <span>المميزات</span>
                  <ArrowLeft className="w-5 h-5 opacity-50" strokeWidth={1.5} />
                </a>
                <a href="#workspaces" onClick={() => setIsMobileMenuOpen(false)} className="text-white/80 hover:text-white flex items-center justify-between">
                  <span>مساحات العمل</span>
                  <ArrowLeft className="w-5 h-5 opacity-50" strokeWidth={1.5} />
                </a>
                <a href="#pricing" onClick={() => setIsMobileMenuOpen(false)} className="text-white/80 hover:text-white flex items-center justify-between">
                  <span>التسعير</span>
                  <ArrowLeft className="w-5 h-5 opacity-50" strokeWidth={1.5} />
                </a>
                <div className="h-px w-full bg-white/10 my-4" />
                <Link href="/login" onClick={() => setIsMobileMenuOpen(false)} className="text-white/80 hover:text-white">
                  تسجيل الدخول
                </Link>
                <Link href="/register" onClick={() => setIsMobileMenuOpen(false)} className="inline-flex items-center justify-center py-4 rounded-full bg-white text-black font-semibold mt-4">
                  ابدأ مجاناً الآن
                </Link>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>

        <main>
          {/* HERO SECTION */}
          <section className="min-h-[100dvh] pt-32 pb-20 flex flex-col items-center justify-center text-center relative overflow-hidden hero-glow px-4">
            
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: cubicBezier }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5 backdrop-blur-md mb-8"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              <span className="text-[11px] font-medium tracking-[0.1em] text-white/80 uppercase">PortfolioHub V2</span>
            </motion.div>

            <motion.h1
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: cubicBezier }}
              className="text-4xl md:text-6xl lg:text-[72px] font-bold tracking-tight text-white leading-[1.1] max-w-4xl mx-auto mb-6"
            >
              ابنِ بورتفوليوك.<br/>
              <span className="text-white/50">أدِر شغلك.</span>
            </motion.h1>

            <motion.p
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3, ease: cubicBezier }}
              className="text-lg text-white/60 max-w-[500px] mx-auto mb-10 leading-relaxed"
            >
              بورتفوليو احترافي وأدوات متكاملة لإدارة عملائك ومشاريعك. منصة واحدة لكتّاب المحتوى.
            </motion.p>

            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4, ease: cubicBezier }}
              className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto"
            >
              <Link href="/register" className="w-full sm:w-auto group relative inline-flex items-center justify-center gap-4 pl-2 pr-6 py-2.5 rounded-full bg-white text-black font-semibold hover:scale-[0.98] transition-transform duration-300">
                <span>ابدأ الآن مجاناً</span>
                <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center group-hover:-translate-x-1 transition-transform">
                  <ArrowLeft className="w-4 h-4" strokeWidth={2} />
                </div>
              </Link>
              <a href="#features" className="w-full sm:w-auto px-6 py-3 rounded-full border border-white/10 text-white font-medium hover:bg-white/5 transition-colors text-center">
                اكتشف المنصة
              </a>
            </motion.div>

            {/* Glass Mockup */}
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.5, ease: cubicBezier }}
              className="w-full max-w-5xl mt-20 relative px-4 sm:px-0"
            >
              <div className="p-1.5 sm:p-2 rounded-[2rem] bg-white/5 border border-white/10 shadow-[0_40px_100px_rgba(0,0,0,0.8)] backdrop-blur-xl">
                <div className="rounded-[calc(2rem-0.5rem)] overflow-hidden bg-black border border-white/10 aspect-[16/10] sm:aspect-[16/9.5] relative">
                  <div className="absolute top-0 inset-x-0 h-10 bg-black/40 backdrop-blur-md flex items-center px-4 border-b border-white/10 z-10">
                    <div className="flex gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                      <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                      <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                    </div>
                  </div>
                  <div className="w-full h-full pt-10 flex flex-col bg-[#050505]">
                    {/* Fake App Nav */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                      <div className="w-32 h-4 bg-white/10 rounded-full" />
                      <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-white/10" />
                        <div className="w-24 h-8 bg-blue-500/20 rounded-full" />
                      </div>
                    </div>
                    {/* Fake App Body */}
                    <div className="flex-1 flex gap-6 p-6">
                      <div className="w-1/4 flex flex-col gap-4">
                        <div className="w-full h-10 bg-white/5 rounded-xl" />
                        <div className="w-3/4 h-4 bg-white/5 rounded-full" />
                        <div className="w-1/2 h-4 bg-white/5 rounded-full" />
                        <div className="w-2/3 h-4 bg-white/5 rounded-full" />
                      </div>
                      <div className="flex-1 flex flex-col gap-4">
                        <div className="w-1/3 h-8 bg-white/10 rounded-xl" />
                        <div className="w-full flex-1 bg-white/5 rounded-2xl border border-white/10 p-6 flex flex-col gap-4">
                          <div className="w-16 h-16 rounded-2xl bg-white/10" />
                          <div className="w-1/2 h-6 bg-white/10 rounded-full" />
                          <div className="w-full h-4 bg-white/5 rounded-full" />
                          <div className="w-3/4 h-4 bg-white/5 rounded-full" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </section>

          {/* ASYMMETRICAL BENTO: HOW IT WORKS */}
          <section className="py-32 px-4 sm:px-6 relative" id="features">
            <div className="max-w-[1200px] mx-auto">
              <div className="mb-20">
                <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">تجربة سلسة متكاملة.</h2>
                <p className="text-white/50 text-lg max-w-lg">
                  صمم معرض أعمالك، وتابع أرقامك الحقيقية، وأدر عملائك في منصة واحدة.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 auto-rows-[minmax(300px,auto)]">
                
                {/* Large Split Cell */}
                <div className="md:col-span-8 rounded-[2rem] bg-white/[0.02] border border-white/5 overflow-hidden flex flex-col p-8 sm:p-12 relative group">
                  <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="relative z-10 max-w-sm mb-12">
                    <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-6 border border-white/10">
                      <LayoutTemplate className="w-4 h-4 text-white" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-3">اعمل بورتفوليوك في دقائق</h3>
                    <p className="text-white/50 leading-relaxed">تحكم كامل في الشكل والمحتوى بدون مبرمج وبدون تعقيد، مع خيارات تخصيص فورية لتناسب هويتك.</p>
                  </div>
                  <div className="mt-auto -mx-8 -mb-12 sm:-mx-12 border-t border-white/10 bg-[#050505] h-64 relative overflow-hidden flex items-start justify-center pt-8">
                    <div className="w-[120%] sm:w-3/4 bg-white/5 rounded-t-3xl border border-white/10 p-6 flex flex-col gap-4 shadow-2xl">
                      <div className="flex gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full bg-white/20" />
                        <div className="w-3 h-3 rounded-full bg-white/20" />
                        <div className="w-3 h-3 rounded-full bg-white/20" />
                      </div>
                      <div className="w-1/3 h-6 bg-white/10 rounded-full" />
                      <div className="w-full h-4 bg-white/5 rounded-full" />
                      <div className="w-4/5 h-4 bg-white/5 rounded-full" />
                      <div className="grid grid-cols-2 gap-4 mt-4">
                        <div className="h-24 bg-white/5 rounded-xl border border-white/10" />
                        <div className="h-24 bg-white/5 rounded-xl border border-white/10" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Vertical Tall Cell */}
                <div className="md:col-span-4 rounded-[2rem] bg-white/[0.02] border border-white/5 p-8 sm:p-10 flex flex-col relative group overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-b from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-6 border border-white/10 relative z-10">
                    <LineChart className="w-4 h-4 text-white" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3 relative z-10">تحليلات الأداء</h3>
                  <p className="text-white/50 leading-relaxed mb-10 relative z-10">تابع إحصائيات الزيارات، تفاعل الزوار، وأفضل مشاريعك أداءً لحظة بلحظة.</p>
                  
                  <div className="mt-auto relative z-10">
                    <div className="space-y-3">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="h-12 w-full bg-white/5 rounded-xl border border-white/5 flex items-center px-4">
                          <div className="w-6 h-6 rounded-full bg-white/10 ml-3" />
                          <div className="h-2 w-24 bg-white/20 rounded-full" />
                          <div className="mr-auto h-2 w-10 bg-white/10 rounded-full" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </section>

          {/* WORKSPACES - Z-Axis Cascade or Grid */}
          <section className="py-32 px-4 sm:px-6 border-t border-white/5 relative" id="workspaces">
            <div className="max-w-[1200px] mx-auto">
              
              <div className="mb-20 max-w-2xl">
                <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">مكتبك الخاص مع كل عميل.</h2>
                <p className="text-white/50 text-lg">
                  الـ Workspace ليس مجرد مجلد، بل بيئة عمل كاملة لكل عميل. محتواه، فريقه، وملفاته في مكان واحد.
                </p>
              </div>

              {/* Bento Grid 2x3 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                
                <div className="p-8 rounded-[2rem] bg-white/[0.02] border border-white/5 hover:border-white/10 transition-colors flex flex-col">
                  <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-6">
                    <Globe className="w-4 h-4 text-white" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">بيئة مستقلة</h3>
                  <p className="text-white/50 text-sm leading-relaxed">كل عميل في بيئة شغل منفصلة تماماً لضمان الخصوصية والتركيز.</p>
                </div>

                <div className="p-8 rounded-[2rem] bg-white/[0.02] border border-white/5 hover:border-white/10 transition-colors flex flex-col">
                  <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-6">
                    <Users className="w-4 h-4 text-white" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">إدارة الفريق</h3>
                  <p className="text-white/50 text-sm leading-relaxed">دعوة الموظفين أو المديرين بصلاحيات مختلفة لكل دور في العمل.</p>
                </div>

                <div className="p-8 rounded-[2rem] bg-white/[0.02] border border-white/5 hover:border-white/10 transition-colors flex flex-col">
                  <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-6">
                    <Briefcase className="w-4 h-4 text-white" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">تخطيط المحتوى</h3>
                  <p className="text-white/50 text-sm leading-relaxed">خطط لمحتوى الشهر القادم وشاهد كافة المنشورات في جدول واحد واضح.</p>
                </div>

              </div>
            </div>
          </section>

          {/* PRICING */}
          <section className="py-32 px-4 sm:px-6 border-t border-white/5 relative" id="pricing">
            <div className="max-w-[1000px] mx-auto text-center">
              
              <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">باقات مرنة تناسب نموك.</h2>
              <p className="text-white/50 text-lg mb-12">ابدأ مجاناً وقم بالترقية عندما تحتاج إلى المزيد من الميزات.</p>

              <div className="inline-flex items-center p-1 rounded-full bg-white/5 border border-white/10 mb-16">
                <button 
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${billingCycle === 'monthly' ? 'bg-white text-black' : 'text-white/60 hover:text-white'}`}
                >
                  شهري
                </button>
                <button 
                  onClick={() => setBillingCycle('annual')}
                  className={`px-6 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${billingCycle === 'annual' ? 'bg-white text-black' : 'text-white/60 hover:text-white'}`}
                >
                  <span>سنوي</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider ${billingCycle === 'annual' ? 'bg-black/10 text-black' : 'bg-white/10 text-white'}`}>-33%</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-right">
                
                {/* Free Plan */}
                <div className="p-8 md:p-10 rounded-[2rem] bg-white/[0.02] border border-white/5 flex flex-col">
                  <h3 className="text-xl font-bold text-white mb-2">الأساسية</h3>
                  <p className="text-white/50 text-sm mb-8 min-h-[40px]">مثالية للبدء وعرض أعمالك وجذب أول العملاء.</p>
                  <div className="mb-8">
                    <span className="text-4xl font-bold text-white">مجاناً</span>
                  </div>
                  <ul className="space-y-4 mb-10 flex-1">
                    {['3 مساحات عمل (Workspaces)', 'بورتفوليو أساسي', 'إحصائيات أساسية', 'دعم عبر البريد'].map((feat, i) => (
                      <li key={i} className="flex items-center gap-3 text-sm text-white/70">
                        <Check className="w-4 h-4 text-white/40" strokeWidth={2} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/register" className="block w-full py-3 rounded-full bg-white/5 border border-white/10 text-white font-semibold text-center hover:bg-white/10 transition-colors">
                    ابدأ الآن
                  </Link>
                </div>

                {/* Pro Plan */}
                <div className="p-8 md:p-10 rounded-[2rem] bg-white/[0.05] border border-white/20 flex flex-col relative overflow-hidden group">
                  <div className="absolute inset-0 bg-gradient-to-b from-blue-500/10 to-transparent opacity-50" />
                  <div className="relative z-10">
                    <div className="inline-flex px-3 py-1 rounded-full bg-white text-black text-[10px] font-bold tracking-wider uppercase mb-4">الأكثر شيوعاً</div>
                    <h3 className="text-xl font-bold text-white mb-2">المحترفين</h3>
                    <p className="text-white/50 text-sm mb-8 min-h-[40px]">للكتّاب المستقلين الذين يديرون عدة عملاء بانتظام.</p>
                    <div className="mb-8 flex items-baseline gap-1">
                      <span className="text-4xl font-bold text-white">{billingCycle === 'monthly' ? '150' : '1,200'}</span>
                      <span className="text-white/50 text-sm">ج.م / {billingCycle === 'monthly' ? 'شهرياً' : 'سنوياً'}</span>
                    </div>
                    <ul className="space-y-4 mb-10 flex-1">
                      {['10 مساحات عمل (Workspaces)', 'بورتفوليو متقدم مخصص بالكامل', 'إحصائيات متقدمة ورؤى عميقة', 'أولوية الدعم 24/7'].map((feat, i) => (
                        <li key={i} className="flex items-center gap-3 text-sm text-white/90">
                          <Check className="w-4 h-4 text-blue-400" strokeWidth={2} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => {
                        const number = '201000000000'
                        const msg = encodeURIComponent('مرحباً، أريد الاشتراك في خطة المحترفين على PortfolioHub')
                        window.open(`https://wa.me/${number}?text=${msg}`, '_blank')
                      }}
                      className="block w-full py-3 rounded-full bg-white text-black font-semibold text-center hover:scale-[0.98] transition-transform"
                    >
                      الترقية للبرو
                    </button>
                  </div>
                </div>

              </div>
            </div>
          </section>
        </main>

        {/* FOOTER */}
        <footer className="pt-20 pb-10 border-t border-white/5 relative overflow-hidden">
          <div className="max-w-[1200px] mx-auto px-6 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mb-16">
              
              <div className="lg:col-span-4 flex flex-col gap-6">
                <a className="flex items-center gap-3" href="#">
                  <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                    <Globe className="w-4 h-4 text-white" strokeWidth={1.5} />
                  </div>
                  <span className="text-white font-semibold text-lg tracking-tight">PortfolioHub</span>
                </a>
                <p className="text-white/40 text-sm leading-relaxed max-w-sm">
                  نظام التشغيل الأول المخصص لفرق وكتّاب المحتوى المستقلين في العالم العربي.
                </p>
              </div>

              <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-3 gap-8">
                <div className="flex flex-col gap-4">
                  <h4 className="text-white font-medium mb-2">المنتج</h4>
                  <a href="#features" className="text-white/50 hover:text-white transition-colors text-sm">المميزات</a>
                  <a href="#pricing" className="text-white/50 hover:text-white transition-colors text-sm">التسعير</a>
                </div>
                
                <div className="flex flex-col gap-4">
                  <h4 className="text-white font-medium mb-2">الشركة</h4>
                  <a href="#" className="text-white/50 hover:text-white transition-colors text-sm">من نحن</a>
                  <a href="/contact" className="text-white/50 hover:text-white transition-colors text-sm">تواصل معنا</a>
                </div>

                <div className="flex flex-col gap-4">
                  <h4 className="text-white font-medium mb-2">القانوني</h4>
                  <a href="/privacy" className="text-white/50 hover:text-white transition-colors text-sm">سياسة الخصوصية</a>
                  <a href="#" className="text-white/50 hover:text-white transition-colors text-sm">الشروط والأحكام</a>
                </div>
              </div>
            </div>

            <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
              <p className="text-white/40 text-sm">
                © {new Date().getFullYear()} PortfolioHub. جميع الحقوق محفوظة.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </>
  )
}
