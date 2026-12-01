'use client'

import Image from 'next/image'
import { Check, Copy, Crop, ExternalLink, FileText, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import type { MediaItem } from '@/types'
import { getFileCategory, getFileCategoryLabel } from '@/lib/cloudinary'
import { formatFileDate, formatFileSize } from '@/lib/files'
import { useI18n } from '@/components/I18nProvider'

interface FilePreviewDrawerProps {
  item: MediaItem | null
  canManage: boolean
  copied: boolean
  onClose: () => void
  onCopy: (item: MediaItem) => void
  onDelete: (item: MediaItem) => void
}

export function FilePreviewDrawer({ item, canManage, copied, onClose, onCopy, onDelete }: FilePreviewDrawerProps) {
  const { t } = useI18n()
  if (!item) return null

  const category = getFileCategory(item.mime_type)

  return (
    <Drawer open={!!item} onClose={onClose} title={t('File preview')} wide>
      <div className="space-y-5">
        {category === 'image' ? (
          <Image
            src={item.url}
            alt={item.alt_text || item.filename}
            width={800}
            height={320}
            className="w-full max-h-[320px] rounded-[var(--radius-lg)] border border-[var(--color-border)] object-contain bg-[var(--color-surface-secondary)]"
          />
        ) : category === 'video' ? (
          <video src={item.url} controls className="w-full max-h-[320px] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-black" />
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] py-12">
            <FileText className={category === 'pdf' ? 'h-12 w-12 text-[var(--color-danger)]' : 'h-12 w-12 text-[var(--color-text-muted)]'} />
            <p className="text-sm font-medium text-[var(--color-text-primary)]">{item.filename}</p>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-medium text-[var(--color-primary)] hover:opacity-80"
            >
              <ExternalLink className="h-3.5 w-3.5" /> {t('Open file')}
            </a>
          </div>
        )}

        {category === 'image' && item.cloudinary_id?.startsWith('local:') && item.mime_type !== 'image/gif' && (
          <div className="space-y-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4" data-testid="crop-presets">
            <p className="flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-primary)]"><Crop className="h-4 w-4" />{t('قص حسب المنصة (بدون ضغط)')}</p>
            <p className="text-xs text-[var(--color-text-muted)]">{t('الأصل بيفضل زي ما هو. بتنزل نسخة مقصوصة بجودة كاملة.')}</p>
            <div className="flex flex-wrap gap-2">
              {[['ig_feed', 'إنستجرام 4:5'], ['square', 'مربع 1:1'], ['story', 'ستوري / ريلز 9:16'], ['landscape', 'عرضي 16:9'], ['link', 'كارت لينك 1.91:1']].map(([k, label]) => (
                <a key={k} href={`/api/media-crop?id=${encodeURIComponent(item.cloudinary_id.slice(6))}&preset=${k}`} download className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]">
                  {t(label)}
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
          <p className="break-all text-sm font-medium text-[var(--color-text-primary)]">{item.filename}</p>
          <dl className="space-y-1.5 text-xs text-[var(--color-text-muted)]">
            <div className="flex justify-between gap-4">
              <dt>{t('Type')}</dt>
              <dd className="text-[var(--color-text-primary)]">
                {t(getFileCategoryLabel(category))} · {item.mime_type}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>{t('Size')}</dt>
              <dd className="text-[var(--color-text-primary)]">{formatFileSize(item.size_bytes)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>{t('Created')}</dt>
              <dd className="text-[var(--color-text-primary)]">{formatFileDate(item.created_at)}</dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => onCopy(item)}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? t('Copied') : t('Copy URL')}
          </Button>
          <a href={item.url} target="_blank" rel="noopener noreferrer">
            <Button variant="secondary">
              <ExternalLink className="h-4 w-4" /> {t('Open in new tab')}
            </Button>
          </a>
          {canManage && (
            <Button variant="danger" className="mr-auto" onClick={() => onDelete(item)}>
              <Trash2 className="h-4 w-4" /> {t('Delete')}
            </Button>
          )}
        </div>
      </div>
    </Drawer>
  )
}