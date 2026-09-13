/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'

import { useState } from 'react'
import { Star, Plus, ChevronUp, ChevronDown, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { uploadToCloudinary } from '@/lib/cloudinary'

interface TestimonialsEditorProps {
  sectionId: string
  content: any
  updateSectionContent: (sectionId: string, field: string, lang: 'en' | 'ar', value: any) => void
  updateSectionContentRaw: (sectionId: string, field: string, value: any) => void
  FormCard: any
  ItemCard: any
  AddActionCard: any
  IconPicker: any
}

function newItem() {
  return {
    id: `t-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    name: '',
    title: '',
    photoUrl: '',
    text: { en: '', ar: '' },
    rating: 5,
  }
}

function RatingInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const current = Math.min(5, Math.max(1, Number(value) || 5))
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className="cursor-pointer p-0.5"
          title={`${n} star${n > 1 ? 's' : ''}`}
        >
          <Star
            className={`h-5 w-5 transition-colors ${
              n <= current ? 'fill-amber-400 text-amber-400' : 'text-[var(--color-border)]'
            }`}
          />
        </button>
      ))}
    </div>
  )
}

export function TestimonialsEditor({
  sectionId,
  content,
  updateSectionContent,
  updateSectionContentRaw,
  FormCard,
  ItemCard,
  AddActionCard,
  IconPicker,
}: TestimonialsEditorProps) {
  const c = content || {}
  const items: any[] = c.items || []
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null)

  const setItems = (next: any[]) => updateSectionContentRaw(sectionId, 'items', next)

  const updateItem = (idx: number, patch: any) => {
    const next = [...items]
    next[idx] = { ...next[idx], ...patch }
    setItems(next)
  }

  const moveItem = (idx: number, dir: -1 | 1) => {
    const j = idx + dir
    if (j < 0 || j >= items.length) return
    const next = [...items]
    const tmp = next[idx]
    next[idx] = next[j]
    next[j] = tmp
    setItems(next)
  }

  const handlePhotoUpload = async (idx: number, file: File | undefined) => {
    if (!file) return
    setUploadingIdx(idx)
    try {
      const result = await uploadToCloudinary(file)
      updateItem(idx, { photoUrl: result.url })
    } catch (err) {
      console.error(err)
    } finally {
      setUploadingIdx(null)
    }
  }

  return (
    <div className="space-y-6">
      <FormCard title="Section Content" subtitle="Icon, heading, and description">
        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-[13px] font-semibold text-[var(--color-text-primary)]">
              Section Icon
            </label>
            <IconPicker
              value={c.icon}
              onChange={(val: string | undefined) => updateSectionContentRaw(sectionId, 'icon', val)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-[13px] font-semibold text-[var(--color-text-primary)]">
                Heading (EN)
              </label>
              <Input
                value={c.title?.en || 'Testimonials'}
                onChange={(e) => updateSectionContent(sectionId, 'title', 'en', e.target.value)}
                className="h-[44px] min-h-[44px] w-full px-[12px] py-[10px] text-[15px]"
              />
            </div>
            <div dir="rtl">
              <label className="mb-2 block text-[13px] font-semibold text-[var(--color-text-primary)]">
                العنوان (AR)
              </label>
              <Input
                value={c.title?.ar || ''}
                onChange={(e) => updateSectionContent(sectionId, 'title', 'ar', e.target.value)}
                className="h-[44px] min-h-[44px] w-full px-[12px] py-[10px] text-right text-[15px]"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-[13px] font-semibold text-[var(--color-text-primary)]">
                Description (EN)
              </label>
              <textarea
                value={c.subtitle?.en || c.description?.en || ''}
                onChange={(e) => updateSectionContent(sectionId, 'subtitle', 'en', e.target.value)}
                className="min-h-[80px] w-full resize-y rounded-lg border border-[var(--color-border)] bg-transparent p-3 text-[15px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                placeholder="What clients say..."
              />
            </div>
            <div dir="rtl">
              <label className="mb-2 block text-[13px] font-semibold text-[var(--color-text-primary)]">
                الوصف (AR)
              </label>
              <textarea
                value={c.subtitle?.ar || c.description?.ar || ''}
                onChange={(e) => updateSectionContent(sectionId, 'subtitle', 'ar', e.target.value)}
                className="min-h-[80px] w-full resize-y rounded-lg border border-[var(--color-border)] bg-transparent p-3 text-right text-[15px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>
          </div>
        </div>
      </FormCard>

      <FormCard title="Testimonials List" subtitle="Client feedback, newest first">
        <div className="space-y-4">
          {items.map((item: any, idx: number) => (
            <ItemCard
              key={item.id || idx}
              title={item.name || 'New Testimonial'}
              onRemove={() => setItems(items.filter((_: any, i: number) => i !== idx))}
            >
              <div className="mt-2 flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-[13px] font-semibold text-[var(--color-text-primary)]">
                      Client Name
                    </label>
                    <Input
                      value={item.name || ''}
                      onChange={(e) => updateItem(idx, { name: e.target.value })}
                      placeholder="e.g. Sara Ahmed"
                      className="h-[44px] min-h-[44px] w-full px-[12px] py-[10px] text-[15px]"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-[13px] font-semibold text-[var(--color-text-primary)]">
                      Client Title
                    </label>
                    <Input
                      value={item.title || ''}
                      onChange={(e) => updateItem(idx, { title: e.target.value })}
                      placeholder="e.g. Marketing Manager"
                      className="h-[44px] min-h-[44px] w-full px-[12px] py-[10px] text-[15px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-[13px] font-semibold text-[var(--color-text-primary)]">
                    Client Photo
                  </label>
                  <div className="flex items-center gap-3">
                    {item.photoUrl ? (
                      <img
                        src={item.photoUrl}
                        alt={item.name || 'Client'}
                        className="h-12 w-12 shrink-0 rounded-full border border-[var(--color-border)] object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)] text-sm font-bold text-[var(--color-text-muted)]">
                        {(item.name || '?').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <Input
                      value={item.photoUrl || ''}
                      onChange={(e) => updateItem(idx, { photoUrl: e.target.value })}
                      placeholder="https://... or upload"
                      className="h-[44px] min-h-[44px] flex-1 px-[12px] py-[10px] text-[15px]"
                    />
                    <label className="flex h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 text-[13px] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]">
                      {uploadingIdx === idx ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          void handlePhotoUpload(idx, e.target.files?.[0])
                          e.target.value = ''
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-[13px] font-semibold text-[var(--color-text-primary)]">
                      Testimonial (EN)
                    </label>
                    <textarea
                      value={item.text?.en || ''}
                      onChange={(e) => updateItem(idx, { text: { ...(item.text || {}), en: e.target.value } })}
                      rows={3}
                      className="w-full resize-y rounded-lg border border-[var(--color-border)] bg-transparent p-3 text-[15px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    />
                  </div>
                  <div dir="rtl">
                    <label className="mb-2 block text-[13px] font-semibold text-[var(--color-text-primary)]">
                      الرأي (AR)
                    </label>
                    <textarea
                      value={item.text?.ar || ''}
                      onChange={(e) => updateItem(idx, { text: { ...(item.text || {}), ar: e.target.value } })}
                      rows={3}
                      className="w-full resize-y rounded-lg border border-[var(--color-border)] bg-transparent p-3 text-right text-[15px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="mb-2 block text-[13px] font-semibold text-[var(--color-text-primary)]">
                      Star Rating
                    </label>
                    <RatingInput
                      value={item.rating}
                      onChange={(v) => updateItem(idx, { rating: v })}
                    />
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      className="rounded-md border border-[var(--color-border)] p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] disabled:opacity-30"
                      title="Move up"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      className="rounded-md border border-[var(--color-border)] p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] disabled:opacity-30"
                      title="Move down"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </ItemCard>
          ))}

          {items.length === 0 && (
            <p className="rounded-lg border border-dashed border-[var(--color-border)] py-4 text-center text-xs text-[var(--color-text-muted)]">
              No testimonials yet.
            </p>
          )}
          <AddActionCard onClick={() => setItems([...items, newItem()])} label="Add Testimonial" />
        </div>
      </FormCard>
    </div>
  )
}
