import { describe, it, expect } from 'vitest'
import {
  CONTENT_STATUSES,
  ALLOWED_TRANSITIONS,
  canTransition,
  isContentStatus,
  CONTENT_STATUS_LABELS,
} from '@/lib/content/workflow'

describe('Content Workflow Transitions', () => {
  it('defines the full status set (workflow + publishing states)', () => {
    expect(CONTENT_STATUSES).toEqual([
      'draft',
      'in_review',
      'changes_requested',
      'approved',
      'ready',
      'scheduled',
      'published',
      'failed',
    ])
  })

  it('labels every status', () => {
    for (const status of CONTENT_STATUSES) {
      expect(CONTENT_STATUS_LABELS[status]).toBeTruthy()
    }
  })

  it('follows the draft → in_review → approved → ready path', () => {
    expect(canTransition('draft', 'in_review')).toBe(true)
    expect(canTransition('in_review', 'approved')).toBe(true)
    expect(canTransition('approved', 'ready')).toBe(true)
  })

  it('allows reviewers to send in_review back for changes', () => {
    expect(canTransition('in_review', 'changes_requested')).toBe(true)
  })

  it('allows resubmitting after changes are requested', () => {
    expect(canTransition('changes_requested', 'in_review')).toBe(true)
  })

  it('never allows skipping stages', () => {
    expect(canTransition('draft', 'approved')).toBe(false)
    expect(canTransition('draft', 'ready')).toBe(false)
    expect(canTransition('in_review', 'ready')).toBe(false)
    expect(canTransition('changes_requested', 'approved')).toBe(false)
  })

  it('never allows going backwards on the happy path', () => {
    expect(canTransition('approved', 'in_review')).toBe(false)
    expect(canTransition('ready', 'approved')).toBe(false)
    expect(canTransition('ready', 'in_review')).toBe(false)
  })

  it('ready is terminal', () => {
    expect(ALLOWED_TRANSITIONS.ready).toHaveLength(0)
    for (const status of CONTENT_STATUSES) {
      expect(canTransition('ready', status)).toBe(false)
    }
  })

  it('rejects unknown statuses and unknown transitions', () => {
    expect(isContentStatus('archived')).toBe(false)
    expect(isContentStatus('deleted')).toBe(false)
    expect(isContentStatus(null)).toBe(false)
    expect(isContentStatus(undefined)).toBe(false)
    expect(canTransition('draft' as 'draft', 'scheduled' as never)).toBe(false)
  })
})
