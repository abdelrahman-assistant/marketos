'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  User,
  Building2,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Sparkles,
  CheckCircle2,
  Layers,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface ProfileOnboardingProps {
  profileId: string
}

const INDIVIDUAL_PAGES = [
  { slug: 'home', label: 'الرئيسية (Home)', desc: 'الواجهة الرئيسية والتعريف الأول', required: true, defaultChecked: true },
  { slug: 'about', label: 'نبذة عني (About)', desc: 'السيرة المهنية والخبرات والتفاصيل', required: false, defaultChecked: true },
  { slug: 'projects', label: 'معرض الأعمال (Projects)', desc: 'استعراض المشاريع السابقة', required: false, defaultChecked: true },
  { slug: 'skills', label: 'المهارات (Skills)', desc: 'التقنيات والأدوات التي تتقنها', required: false, defaultChecked: true },
  { slug: 'contact', label: 'التواصل (Contact)', desc: 'طرق التواصل ووسائل التواصل الاجتماعي', required: true, defaultChecked: true },
]

const COMPANY_PAGES = [
  { slug: 'home', label: 'الرئيسية (Home)', desc: 'واجهة الشركة والرسالة الأساسية', required: true, defaultChecked: true },
  { slug: 'about', label: 'من نحن (About Us)', desc: 'رؤية الشركة وقيمها', required: false, defaultChecked: true },
  { slug: 'services', label: 'خدماتنا (Services)', desc: 'الباقات والحلول المقدمة', required: false, defaultChecked: true },
  { slug: 'projects', label: 'أعمالنا السابقة (Case Studies)', desc: 'مشاريع العملاء وقصص النجاح', required: false, defaultChecked: true },
  { slug: 'team', label: 'فريق العمل (Team)', desc: 'أعضاء وقيادات الفريق', required: false, defaultChecked: false },
  { slug: 'contact', label: 'تواصل معنا (Contact)', desc: 'بيانات التواصل واستقبال الاستفسارات', required: true, defaultChecked: true },
]

export function ProfileOnboarding({ profileId }: ProfileOnboardingProps) {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2>(1)
  const [profileType, setProfileType] = useState<'individual' | 'company' | null>(null)
  const [selectedPages, setSelectedPages] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(false)

  const pages = profileType === 'company' ? COMPANY_PAGES : INDIVIDUAL_PAGES

  const handleTypeSelect = (type: 'individual' | 'company') => {
    setProfileType(type)
    const defaultPages = (type === 'company' ? COMPANY_PAGES : INDIVIDUAL_PAGES)
      .filter((p) => p.defaultChecked)
      .map((p) => p.slug)
    setSelectedPages(new Set(defaultPages))
    setStep(2)
  }

  const togglePage = (slug: string, required: boolean) => {
    if (required) return
    setSelectedPages((prev) => {
      const next = new Set(prev)
      if (next.has(slug)) next.delete(slug)
      else next.add(slug)
      return next
    })
  }

  const handleCreate = async () => {
    if (!profileType) return
    setLoading(true)
    try {
      const res = await fetch('/api/profile/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: profileType, selectedPages: Array.from(selectedPages) }),
      })
      if (res.ok) {
        router.refresh()
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-full w-full items-center justify-center overflow-y-auto bg-[var(--color-page)] p-6">
      <div className="w-full max-w-2xl rounded-[var(--radius-2xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 shadow-xl">
        {/* Step Indicator */}
        <div className="mb-8 flex items-center justify-between border-b border-[var(--color-border)] pb-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)] text-xs font-bold text-white">
              {step}
            </span>
            <span className="text-xs font-bold text-[var(--color-text-primary)]">
              {step === 1 ? 'الخطوة 1: تحديد هوية الموقع' : 'الخطوة 2: اختيار الصفحات الأساسية'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
            <span>من خطوتين</span>
          </div>
        </div>

        {/* STEP 1: Select Type */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="text-center">
              <h1 className="text-2xl font-black text-[var(--color-text-primary)]">
                مرحباً بك في استوديو بناء الملف التعريفي 🚀
              </h1>
              <p className="mt-2 text-xs text-[var(--color-text-muted)]">
                اختر الهيكل المناسب لموقعك للبدء بتجهيز القالب والمحتوى الافتراضي
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
              <button
                type="button"
                onClick={() => handleTypeSelect('individual')}
                className="group relative flex flex-col items-start rounded-[var(--radius-xl)] border-2 border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-right transition-all duration-200 hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)]/[0.02] hover:shadow-lg"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] transition-transform duration-200 group-hover:scale-110">
                  <User className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-[var(--color-text-primary)]">فرد / مستقل (Portfolio)</h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--color-text-muted)]">
                  مصمم، مطور، كاتب محتوى، أو مسوق مستقل — موقع أنيق يعرض نبذة عنك، مهاراتك، خبراتك، وأبرز أعمالك.
                </p>
                <div className="mt-5 flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)]">
                  <span>اختيار ومتابعة</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTypeSelect('company')}
                className="group relative flex flex-col items-start rounded-[var(--radius-xl)] border-2 border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-right transition-all duration-200 hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)]/[0.02] hover:shadow-lg"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] transition-transform duration-200 group-hover:scale-110">
                  <Building2 className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-[var(--color-text-primary)]">شركة / وكالة (Agency)</h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--color-text-muted)]">
                  استوديو إبداعي، وكالة تسويق، أو شركة ناشئة — موقع متعدد الأقسام يستعرض الخدمات، الحلول، وفريق العمل.
                </p>
                <div className="mt-5 flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)]">
                  <span>اختيار ومتابعة</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Select Pages */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-black text-[var(--color-text-primary)]">حدد الصفحات التي تريد البدء بها</h2>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                يمكنك لاحقاً إضافة أو حذف وتعديل أي صفحة في أي وقت بكل سهولة
              </p>
            </div>

            <div className="space-y-2.5">
              {pages.map((p) => {
                const isSelected = selectedPages.has(p.slug)
                return (
                  <div
                    key={p.slug}
                    onClick={() => togglePage(p.slug, p.required)}
                    className={`flex items-center justify-between rounded-[var(--radius-lg)] border p-4 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border transition-colors ${
                          isSelected
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                            : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                        }`}
                      >
                        {isSelected && <CheckCircle2 className="h-3.5 w-3.5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-[var(--color-text-primary)]">{p.label}</p>
                          {p.required && (
                            <span className="rounded-full bg-[var(--color-surface-secondary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-text-muted)]">
                              أساسي
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--color-text-muted)]">{p.desc}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-5">
              <Button variant="ghost" size="sm" onClick={() => setStep(1)} disabled={loading} className="gap-1">
                <ArrowRight className="h-4 w-4" />
                السابق
              </Button>
              <Button size="sm" onClick={handleCreate} disabled={loading || selectedPages.size === 0} className="gap-1.5 px-6">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                إنشاء الموقع وبدء التخصيص
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
