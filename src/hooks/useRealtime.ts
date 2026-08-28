'use client'

import { useEffect } from 'react'

interface UseRealtimeOptions {
  table: string
  workspaceId: string
  onInsert?: (payload: Record<string, unknown>) => void
  onUpdate?: (payload: Record<string, unknown>) => void
  onDelete?: (payload: Record<string, unknown>) => void
}

// realtime disabled: no socket server in Prisma migration
export function useRealtime({
  table,
  workspaceId,
  onInsert,
  onUpdate,
  onDelete,
}: UseRealtimeOptions) {
  useEffect(() => {
    // No-op: realtime subscriptions are not available in the Prisma migration.
    return () => {}
  }, [table, workspaceId, onInsert, onUpdate, onDelete])
}
