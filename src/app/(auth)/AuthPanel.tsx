'use client'

import Image from 'next/image'
import { Check } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { PlatformTile } from '@/components/platform-icons'

/** Brand panel shown beside the login and register forms (large screens). */
export function AuthPanel() {
  const { t } = useI18n()
  const points = [t('auth.panelPoint1'), t('auth.panelPoint2'), t('auth.panelPoint3')]

  return (
    <aside className="relative m-4 hidden flex-1 overflow-hidden rounded-[2rem] bg-[linear-gradient(145deg,#0052a8_0%,#0066cc_45%,#2997ff_100%)] p-10 text-white lg:flex lg:flex-col xl:p-14">
      <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 h-80 w-80 rounded-full bg-white/15 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -start-16 h-96 w-96 rounded-full bg-[#7c5cff]/40 blur-3xl" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_80%_70%_at_30%_20%,black,transparent)]"
      />

      <div className="relative z-10 max-w-md">
        <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight xl:text-4xl">
          {t('auth.panelTitle')}
        </h2>
        <p className="mt-4 text-base leading-relaxed text-white/80">{t('auth.panelSub')}</p>
        <ul className="mt-6 space-y-2.5">
          {points.map((p) => (
            <li key={p} className="flex items-center gap-2.5 text-sm font-medium text-white/90">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                <Check className="h-3 w-3" aria-hidden />
              </span>
              {p}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative z-10 mt-auto pt-10">
        <div className="relative mx-auto w-full max-w-lg">
          <div className="overflow-hidden rounded-2xl border border-white/20 bg-[#0e0e10] shadow-[0_30px_80px_rgba(0,20,60,0.45)]">
            <Image
              src="/marketing/product-dashboard.webp"
              alt=""
              width={1280}
              height={720}
              sizes="520px"
              className="h-auto w-full"
            />
          </div>
          <div className="mos-float absolute -end-5 -top-6">
            <PlatformTile platform="instagram" className="h-12 w-12 rounded-2xl shadow-xl ring-1 ring-white/30" />
          </div>
          <div className="mos-float absolute -start-6 top-1/3" style={{ animationDelay: '1.4s' }}>
            <PlatformTile platform="bluesky" className="h-11 w-11 rounded-2xl shadow-xl ring-1 ring-white/30" />
          </div>
          <div className="mos-float absolute -bottom-5 end-10" style={{ animationDelay: '2.2s' }}>
            <PlatformTile platform="linkedin" className="h-10 w-10 rounded-xl shadow-xl ring-1 ring-white/30" />
          </div>
        </div>
      </div>
    </aside>
  )
}
