'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Check, ExternalLink, FilePlus2, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { Input } from '@/components/ui/Input'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import {
  CONTENT_ITEM_TYPE_META,
  CONTENT_ITEM_STATUS_META,
  contentItemTypeMeta,
  formatDate,
  timeAgo,
} from '@/lib/content-library'
import { createContentItem, updateContentItem } from '@/lib/actions/content-library'
import { must } from '@/lib/action-result'
import { wsContentPath } from '@/lib/workspace-paths'
import type { ContentItem, ContentItemStatus, ContentItemType } from '@/types'
import { useI18n } from '@/components/I18nProvider'

function contentItemTypeBadge(type: ContentItemType, className = 'h-3.5 w-3.5') {
  const Icon = contentItemTypeMeta(type).icon
  return <Icon className={className} />
}

// ---------------------------------------------------------------------------
// Shared field helpers
// ---------------------------------------------------------------------------

function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-[var(--color-text-secondary)]">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={4}
        className="w-full resize-none rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-all duration-150 ease-out focus:outline-none focus:border-transparent focus:ring-2 focus:ring-[var(--color-primary)]"
      />
    </div>
  )
}

function StatusField({
  value,
  onChange,
}: {
  value: ContentItemStatus
  onChange: (value: ContentItemStatus) => void
}) {
  const { t } = useI18n()
  const statuses: ContentItemStatus[] = ['draft', 'published', 'archived']
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-[var(--color-text-secondary)]">{t('الحالة')}</label>
      <div className="grid grid-cols-3 gap-2">
        {statuses.map((s) => {
          const active = value === s
          return (
            <button
              key={s}
              type="button"
              onClick={() => onChange(s)}
              className={`flex h-10 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border text-sm font-medium transition-all ${
                active
                  ? 'border-transparent bg-[var(--color-primary)] text-white'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
              }`}
            >
              {t(CONTENT_ITEM_STATUS_META[s].label)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function TypePicker({
  value,
  onChange,
}: {
  value: ContentItemType | null
  onChange: (type: ContentItemType) => void
}) {
  const { t } = useI18n()
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {CONTENT_ITEM_TYPE_META.map((meta) => {
        const Icon = meta.icon
        const active = value === meta.key
        return (
          <button
            key={meta.key}
            type="button"
            onClick={() => onChange(meta.key)}
            className={`flex cursor-pointer flex-col items-center gap-2 rounded-[var(--radius-lg)] border p-4 text-center transition-all ${
              active
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 ring-1 ring-[var(--color-primary)]'
                : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)]'
            }`}
          >
            <Icon className={`h-5 w-5 ${active ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}`} />
            <span className={`text-sm font-medium ${active ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-primary)]'}`}>
              {t(meta.label)}
            </span>
          </button>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

export function ContentCreateDrawer({
  open,
  onClose,
  workspaceId,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  workspaceId: string
  onCreated: (item: ContentItem) => void
}) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [step, setStep] = useState<'type' | 'form'>('type')
  const [type, setType] = useState<ContentItemType | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<ContentItemStatus>('draft')
  const [submitting, setSubmitting] = useState(false)

  const handleClose = () => {
    setStep('type')
    setType(null)
    setTitle('')
    setDescription('')
    setStatus('draft')
    onClose()
  }

  const handleSubmit = async () => {
    if (!type) return
    setSubmitting(true)
    try {
      const item = must(await createContentItem(workspaceId, {
        title,
        type,
        description: description || null,
        status,
      }))
      onCreated(item)
      toast('success', t('تم إنشاء المحتوى بنجاح'))
      handleClose()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('تعذر إنشاء المحتوى'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer open={open} onClose={handleClose} title={t('إنشاء محتوى')}>
      {step === 'type' ? (
        <div className="flex flex-col gap-5">
          <p className="text-sm text-[var(--color-text-secondary)]">{t('اختر نوع المحتوى الذي تريد إنشاءه:')}</p>
          <TypePicker value={type} onChange={setType} />
          <Button disabled={!type} onClick={() => setStep('form')} className="w-full">
            <ArrowRight className="h-4 w-4" />
            {t('متابعة')}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <button
            type="button"
            onClick={() => setStep('type')}
            className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-sm text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <ArrowRight className="h-4 w-4 rotate-180" />
            {t('تغيير النوع')}
          </button>
          {type && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-[var(--color-text-secondary)]">{t('النوع:')}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/10 px-3 py-1 text-[var(--color-primary)]">
                {contentItemTypeBadge(type)}
                {t(contentItemTypeMeta(type).label)}
              </span>
            </div>
          )}
          <Input
            label={t('العنوان')}
            placeholder={t('أدخل عنوان المحتوى')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
          <TextAreaField label={t('الوصف (اختياري)')} placeholder={t('ملخص قصير عن هذا المحتوى')} value={description} onChange={setDescription} />
          <StatusField value={status} onChange={setStatus} />
          <Button onClick={handleSubmit} loading={submitting} disabled={!title.trim()} className="w-full">
            <FilePlus2 className="h-4 w-4" />
            {t('إنشاء')}
          </Button>
        </div>
      )}
    </Drawer>
  )
}

// ---------------------------------------------------------------------------
// Edit
// ---------------------------------------------------------------------------

export function ContentEditDrawer({
  item,
  open,
  onClose,
  onUpdated,
}: {
  item: ContentItem | null
  open: boolean
  onClose: () => void
  onUpdated: (item: ContentItem) => void
}) {
  const { toast } = useToast()
  if (!item) return null

  return <EditForm key={item.id} item={item} open={open} onClose={onClose} onUpdated={onUpdated} toast={toast} />
}

function EditForm({
  item,
  open,
  onClose,
  onUpdated,
  toast,
}: {
  item: ContentItem
  open: boolean
  onClose: () => void
  onUpdated: (item: ContentItem) => void
  toast: ReturnType<typeof useToast>['toast']
}) {
  const { t } = useI18n()
  const [type, setType] = useState<ContentItemType>(item.type)
  const [title, setTitle] = useState(item.title)
  const [description, setDescription] = useState(item.description ?? '')
  const [status, setStatus] = useState<ContentItemStatus>(item.status)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const updated = must(await updateContentItem(item.id, {
        title,
        type,
        description: description || null,
        status,
      }))
      onUpdated(updated)
      toast('success', t('تم تحديث المحتوى بنجاح'))
      onClose()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('تعذر تحديث المحتوى'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer open={open} onClose={onClose} title={t('تعديل محتوى')}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-[var(--color-text-secondary)]">{t('النوع')}</label>
          <TypePicker value={type} onChange={setType} />
        </div>
        <Input label={t('العنوان')} placeholder={t('أدخل عنوان المحتوى')} value={title} onChange={(e) => setTitle(e.target.value)} />
        <TextAreaField label={t('الوصف (اختياري)')} placeholder={t('ملخص قصير عن هذا المحتوى')} value={description} onChange={setDescription} />
        <StatusField value={status} onChange={setStatus} />
        <Button onClick={handleSubmit} loading={submitting} disabled={!title.trim()} className="w-full">
          <Check className="h-4 w-4" />
          {t('حفظ التغييرات')}
        </Button>
      </div>
    </Drawer>
  )
}

// ---------------------------------------------------------------------------
// Details
// ---------------------------------------------------------------------------

export function ContentDetailsDrawer({
  item,
  open,
  onClose,
  onEdit,
  onDelete,
  workspaceId,
}: {
  item: ContentItem | null
  open: boolean
  onClose: () => void
  onEdit: (item: ContentItem) => void
  onDelete: (item: ContentItem) => void
  workspaceId: string
}) {
  const { t } = useI18n()
  const router = useRouter()
  const [confirmOpen, setConfirmOpen] = useState(false)
  if (!item) return null

  const isLegacy = item.source === 'legacy_post'
  const meta = contentItemTypeMeta(item.type)
  const Icon = meta.icon
  const statusMeta = CONTENT_ITEM_STATUS_META[item.status]

  return (
    <>
      <Drawer open={open} onClose={onClose} title={t('تفاصيل المحتوى')}>
        <div className="flex flex-col gap-5">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="break-words text-lg font-semibold text-[var(--color-text-primary)]">{item.title}</h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface-secondary)] px-3 py-1 text-xs font-medium text-[var(--color-text-secondary)]">
                  {contentItemTypeBadge(item.type)}
                  {t(meta.label)}
                </span>
                <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${statusMeta.badge}`}>
                  {t(statusMeta.label)}
                </span>
              </div>
            </div>
          </div>

          {item.description ? (
            <div>
              <p className="mb-1 text-xs font-medium text-[var(--color-text-muted)]">{t('الوصف')}</p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--color-text-secondary)]">{item.description}</p>
            </div>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)]">{t('لا يوجد وصف.')}</p>
          )}

          <div className="grid grid-cols-2 gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-4 text-sm">
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">{t('تاريخ الإنشاء')}</p>
              <p className="mt-0.5 text-[var(--color-text-primary)]">{formatDate(item.created_at)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">{t('آخر تحديث')}</p>
              <p className="mt-0.5 text-[var(--color-text-primary)]">{timeAgo(item.updated_at)}</p>
            </div>
          </div>

          {isLegacy && (
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-info-border,var(--color-border))] bg-[var(--color-surface-secondary)] p-4 text-sm text-[var(--color-text-secondary)]">
              {t('هذا المحتوى منشور قائم في نظام Posts ويُعرض هنا للمراجعة فقط. تُدار التعديلات من محرر المنشورات.')}
            </div>
          )}

          {isLegacy ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                if (item.legacy_id) router.push(wsContentPath(workspaceId, item.legacy_id))
                onClose()
              }}
            >
              <ExternalLink className="h-4 w-4" />
              {t('فتح المنشور')}
            </Button>
          ) : (
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => onEdit(item)}>
                <Pencil className="h-4 w-4" />
                {t('تعديل')}
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                {t('حذف')}
              </Button>
            </div>
          )}
        </div>
      </Drawer>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false)
          onDelete(item)
        }}
        title={t('حذف المحتوى؟')}
        message={t('سيتم نقل هذا المحتوى إلى الحذف ولن يظهر في المكتبة بعد الآن.')}
        confirmLabel={t('حذف')}
      />
    </>
  )
}