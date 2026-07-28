'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

interface UseRealtimeOptions {
  table: string
  workspaceId: string
  onInsert?: (payload: Record<string, unknown>) => void
  onUpdate?: (payload: Record<string, unknown>) => void
  onDelete?: (payload: Record<string, unknown>) => void
}

export function useRealtime({
  table,
  workspaceId,
  onInsert,
  onUpdate,
  onDelete,
}: UseRealtimeOptions) {
  useEffect(() => {
    if (!workspaceId) return
    const supabase = createClient()

    const channel = supabase
      .channel(`workspace-${workspaceId}-${table}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table,
          filter: `workspace_id=eq.${workspaceId}`,
        },
        (payload) => onInsert?.(payload.new as Record<string, unknown>),
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table,
          filter: `workspace_id=eq.${workspaceId}`,
        },
        (payload) => onUpdate?.(payload.new as Record<string, unknown>),
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table,
          filter: `workspace_id=eq.${workspaceId}`,
        },
        (payload) => onDelete?.(payload.old as Record<string, unknown>),
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [table, workspaceId, onInsert, onUpdate, onDelete])
}
