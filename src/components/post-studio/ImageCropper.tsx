'use client'

import { useEffect, useRef, useState } from 'react'
import { X, Loader2 } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'

const RATIOS: [string, number][] = [['1:1', 1], ['4:5', 4 / 5], ['9:16', 9 / 16], ['16:9', 16 / 9], ['1.91:1', 1.91]]

/** Crop an image to a chosen shape. The result is a new file; the original stays in the library. */
export function ImageCropper({ url, onClose, onApply }: { url: string; onClose: () => void; onApply: (file: File) => Promise<void> }) {
  const { t } = useI18n()
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [ratio, setRatio] = useState(1)
  const [px, setPx] = useState(50)
  const [py, setPy] = useState(50)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const im = new Image()
    im.crossOrigin = 'anonymous'
    im.onload = () => setImg(im)
    im.onerror = () => setErr(t('Could not open this image.'))
    im.src = url
  }, [url, t])

  const region = (im: HTMLImageElement) => {
    const W = im.naturalWidth, H = im.naturalHeight
    let cw = W, ch = H
    if (W / H > ratio) cw = H * ratio; else ch = W / ratio
    return { sx: (W - cw) * (px / 100), sy: (H - ch) * (py / 100), cw, ch }
  }

  useEffect(() => {
    if (!img || !canvas.current) return
    const { sx, sy, cw, ch } = region(img)
    const c = canvas.current
    const maxW = 360, maxH = 360
    const k = Math.min(maxW / cw, maxH / ch)
    c.width = Math.round(cw * k); c.height = Math.round(ch * k)
    c.getContext('2d')?.drawImage(img, sx, sy, cw, ch, 0, 0, c.width, c.height)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, ratio, px, py])

  const apply = async () => {
    if (!img) return
    setBusy(true); setErr('')
    try {
      const { sx, sy, cw, ch } = region(img)
      const k = Math.min(1, 2160 / Math.max(cw, ch))
      const out = document.createElement('canvas')
      out.width = Math.round(cw * k); out.height = Math.round(ch * k)
      out.getContext('2d')?.drawImage(img, sx, sy, cw, ch, 0, 0, out.width, out.height)
      const blob = await new Promise<Blob | null>((r) => out.toBlob(r, 'image/jpeg', 0.92))
      if (!blob) throw new Error('empty')
      await onApply(new File([blob], `crop-${Date.now()}.jpg`, { type: 'image/jpeg' }))
    } catch (e) {
      setErr(e instanceof Error && e.message !== 'empty' ? e.message : t('Could not crop this image.'))
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={onClose} data-qa="cropper">
      <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Crop image')}</h3>
          <button type="button" onClick={onClose} aria-label={t('Close')} className="cursor-pointer rounded-full p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]"><X className="h-4 w-4" /></button>
        </div>
        <div className="mb-3 flex justify-center rounded-xl bg-[var(--color-page)] p-3">
          <canvas ref={canvas} className="max-h-[360px] max-w-full rounded-lg" dir="ltr" />
        </div>
        <div className="mb-3 flex flex-wrap gap-1.5" dir="ltr">
          {RATIOS.map(([label, r]) => (
            <button key={label} type="button" onClick={() => setRatio(r)} data-qa={`crop-${label}`} className={`h-8 cursor-pointer rounded-full px-3 text-xs font-semibold ${ratio === r ? 'bg-[var(--color-primary)] text-white' : 'border border-[var(--color-border)] text-[var(--color-text-secondary)]'}`}>{label}</button>
          ))}
        </div>
        <label className="mb-2 block text-xs text-[var(--color-text-secondary)]">{t('Move left or right')}<input type="range" min={0} max={100} value={px} onChange={(e) => setPx(Number(e.target.value))} className="mt-1 w-full accent-[var(--color-primary)]" /></label>
        <label className="mb-3 block text-xs text-[var(--color-text-secondary)]">{t('Move up or down')}<input type="range" min={0} max={100} value={py} onChange={(e) => setPy(Number(e.target.value))} className="mt-1 w-full accent-[var(--color-primary)]" /></label>
        {err && <p role="alert" className="mb-2 text-xs text-[var(--color-danger)]">{err}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-10 cursor-pointer rounded-full border border-[var(--color-border)] px-5 text-sm font-medium text-[var(--color-text-primary)]">{t('Cancel')}</button>
          <button type="button" onClick={() => void apply()} disabled={!img || busy} data-qa="crop-apply" className="flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 text-sm font-semibold text-white disabled:opacity-50">{busy && <Loader2 className="h-4 w-4 animate-spin" />}{t('Use this crop')}</button>
        </div>
      </div>
    </div>
  )
}
