'use client'

import { useState, useEffect, useCallback } from 'react'
import { getWorkspaceRole } from '@/lib/actions/members'
import type { WorkspaceRole } from '@/types/roles'

export function useWorkspaceRole(workspaceId: string | null) {
  const [role, setRole] = useState<WorkspaceRole | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchRole = useCallback(async () => {
    if (!workspaceId) {
      setRole(null)
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const result = await getWorkspaceRole(workspaceId)
      setRole(result)
    } catch {
      setRole(null)
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

   
  useEffect(() => {
    // Data-fetch effect: fetch role on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchRole()
  }, [fetchRole])

  return { role, loading, refetch: fetchRole }
}
