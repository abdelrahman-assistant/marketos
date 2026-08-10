'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, Layers, User, UserCheck, MessageSquareWarning, CheckCircle2, RefreshCw } from 'lucide-react'
import { getPlatformColor, getPlatformLabel } from '@/components/PlatformSelector'
import { CONTENT_STATUS_LABELS } from '@/lib/content/workflow'
import type { Content } from '@/types'
import type { MemberWithProfile } from '@/lib/actions/members'

const ALL_PLATFORMS: Content['platform'][] = ['instagram', 'facebook', 'linkedin', 'tiktok', 'x', 'threads']

interface StudioWorkflowPanelProps {
  content: Content
  platforms: Content['platforms']
  onPlatformsChange: (platforms: Content['platforms']) => void
  assignedTo: string | null
  onAssignedToChange: (userId: string | null) => void
  reviewerId: string | null
  onReviewerChange: (userId: string | null) => void
  members: MemberWithProfile[]
  canEditAssignment: boolean
  canReview: boolean
  canMarkReady: boolean
  reviewing: boolean
  markingReady: boolean
  onApprove: () => void
  onRequestChanges: (notes: string) => void
  onMarkReady: () => void
  disabled: boolean
}

function formatDate(value: string | null): string {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function StudioWorkflowPanel({
  content,
  platforms,
  onPlatformsChange,
  assignedTo,
  onAssignedToChange,
  reviewerId,
  onReviewerChange,
  members,
  canEditAssignment,
  canReview,
  canMarkReady,
  reviewing,
  markingReady,
  onApprove,
  onRequestChanges,
  onMarkReady,
  disabled,
}: StudioWorkflowPanelProps) {
  const [requestNotes, setRequestNotes] = useState('')
  const [showRequestNotes, setShowRequestNotes] = useState(false)

  const reviewerName = useMemo(() => {
    if (!content.reviewer_id) return null
    return members.find((m) => m.user_id === content.reviewer_id)?.display_name || 'Team member'
  }, [members, content.reviewer_id])

  const togglePlatform = (p: Content['platform']) => {
    const next = platforms.includes(p)
      ? platforms.filter((x) => x !== p)
      : [...platforms, p]
    onPlatformsChange(next.length ? next : platforms)
  }

  const submitRequestChanges = () => {
    const notes = requestNotes.trim()
    if (!notes) return
    onRequestChanges(notes)
    setRequestNotes('')
    setShowRequestNotes(false)
  }

  return (
    <aside className="hidden w-56 shrink-0 overflow-y-auto border-r border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 scrollbar-thin md:block">
      <section className="border-b border-[var(--color-border)]">
        <button
          className="flex w-full items-center gap-2 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)] cursor-default"
          tabIndex={-1}
        >
          <span className="text-[var(--color-primary)]">
            <Layers className="h-3.5 w-3.5" />
          </span>
          Platforms
          <ChevronDown className="ml-auto h-3.5 w-3.5 text-[var(--color-text-muted)] -rotate-90" />
        </button>
        <div className="px-4 pb-4 space-y-1.5">
          {ALL_PLATFORMS.map((p) => {
            const active = platforms.includes(p)
            return (
              <button
                key={p}
                type="button"
                disabled={disabled}
                onClick={() => togglePlatform(p)}
                className={`flex w-full items-center gap-2 rounded-[var(--radius-md)] border px-2.5 py-1.5 text-xs font-medium transition-all disabled:opacity-50 cursor-pointer ${
                  active
                    ? 'border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                    : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: getPlatformColor(p) }} />
                <span className="flex-1 text-left">{getPlatformLabel(p)}</span>
                {active && <CheckCircle2 className="h-3.5 w-3.5" />}
              </button>
            )
          })}
          {platforms.length === 0 && (
            <p className="pt-1 text-[11px] text-[var(--color-text-muted)]">Pick at least one platform.</p>
          )}
        </div>
      </section>

      <section className="border-b border-[var(--color-border)]">
        <button
          className="flex w-full items-center gap-2 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)] cursor-default"
          tabIndex={-1}
        >
          <span className="text-[var(--color-primary)]">
            <User className="h-3.5 w-3.5" />
          </span>
          Assignment
          <ChevronDown className="ml-auto h-3.5 w-3.5 text-[var(--color-text-muted)] -rotate-90" />
        </button>
        <div className="px-4 pb-4">
          <select
            value={assignedTo ?? ''}
            onChange={(e) => onAssignedToChange(e.target.value || null)}
            disabled={disabled || !canEditAssignment}
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent disabled:opacity-60"
          >
            <option value="">Unassigned</option>
            {members
              .filter((m) => m.user_id)
              .map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.display_name || m.email}
                </option>
              ))}
          </select>
          <label className="mt-3 block text-xs font-medium text-[var(--color-text-secondary)]">
            Reviewer
          </label>
          <select
            value={reviewerId ?? ''}
            onChange={(e) => onReviewerChange(e.target.value || null)}
            disabled={disabled || !canEditAssignment}
            className="mt-1 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent disabled:opacity-60"
          >
            <option value="">No reviewer</option>
            {members
              .filter((m) => m.user_id)
              .map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.display_name || m.email}
                </option>
              ))}
          </select>
        </div>
      </section>

      {(reviewerName || content.submitted_for_review_at) && (
        <section className="border-b border-[var(--color-border)]">
          <button
            className="flex w-full items-center gap-2 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)] cursor-default"
            tabIndex={-1}
          >
            <span className="text-[var(--color-primary)]">
              <UserCheck className="h-3.5 w-3.5" />
            </span>
            Review
            <ChevronDown className="ml-auto h-3.5 w-3.5 text-[var(--color-text-muted)] -rotate-90" />
          </button>
          <div className="px-4 pb-4 space-y-2">
            {reviewerName && (
              <p className="text-xs text-[var(--color-text-secondary)]">
                Reviewer: <span className="font-medium text-[var(--color-text-primary)]">{reviewerName}</span>
              </p>
            )}
            {content.submitted_for_review_at && (
              <p className="text-[11px] text-[var(--color-text-muted)]">
                Submitted {formatDate(content.submitted_for_review_at)}
              </p>
            )}
            {content.approved_at && (
              <p className="text-[11px] text-[var(--color-success)]">
                Approved {formatDate(content.approved_at)}
              </p>
            )}
            {content.review_notes && (
              <div className="rounded-[var(--radius-md)] border border-[var(--color-danger)]/20 bg-[var(--color-danger)]/5 p-2.5">
                <p className="text-[11px] font-medium text-[var(--color-danger)] flex items-center gap-1">
                  <MessageSquareWarning className="h-3 w-3" />
                  Requested changes
                </p>
                <p className="mt-1 text-xs text-[var(--color-text-secondary)] whitespace-pre-wrap">{content.review_notes}</p>
              </div>
            )}
          </div>
        </section>
      )}

      {(canReview || canMarkReady) && (
        <section className="border-b border-[var(--color-border)]">
          <button
            className="flex w-full items-center gap-2 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)] cursor-default"
            tabIndex={-1}
          >
            <span className="text-[var(--color-primary)]">
              <RefreshCw className="h-3.5 w-3.5" />
            </span>
            Workflow
            <ChevronDown className="ml-auto h-3.5 w-3.5 text-[var(--color-text-muted)] -rotate-90" />
          </button>
          <div className="px-4 pb-4 space-y-2">
            {canReview && content.status === 'in_review' && (
              <>
                <button
                  onClick={onApprove}
                  disabled={reviewing}
                  className="w-full rounded-[var(--radius-md)] bg-[var(--color-success)] px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer transition-opacity"
                >
                  {reviewing ? 'Approving…' : 'Approve'}
                </button>
                {!showRequestNotes ? (
                  <button
                    onClick={() => setShowRequestNotes(true)}
                    disabled={reviewing}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--color-danger)]/30 px-3 py-2 text-sm font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger)]/5 disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    Request changes
                  </button>
                ) : (
                  <div className="space-y-2">
                    <textarea
                      value={requestNotes}
                      onChange={(e) => setRequestNotes(e.target.value)}
                      placeholder="What needs to change?"
                      rows={3}
                      className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={submitRequestChanges}
                        disabled={!requestNotes.trim() || reviewing}
                        className="flex-1 rounded-[var(--radius-md)] bg-[var(--color-danger)] px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer transition-opacity"
                      >
                        Send notes
                      </button>
                      <button
                        onClick={() => setShowRequestNotes(false)}
                        className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
            {canMarkReady && content.status === 'approved' && (
              <button
                onClick={onMarkReady}
                disabled={markingReady}
                className="w-full rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer transition-opacity"
              >
                {markingReady ? 'Marking…' : 'Mark as ready'}
              </button>
            )}
            <p className="text-[11px] text-[var(--color-text-muted)]">
              {content.status === 'in_review'
                ? `Status: ${CONTENT_STATUS_LABELS.in_review}`
                : content.status === 'changes_requested'
                  ? `Status: ${CONTENT_STATUS_LABELS.changes_requested}`
                  : `Status: ${CONTENT_STATUS_LABELS[content.status as keyof typeof CONTENT_STATUS_LABELS] || content.status}`}
            </p>
          </div>
        </section>
      )}
    </aside>
  )
}
