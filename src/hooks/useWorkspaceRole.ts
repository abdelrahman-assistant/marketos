'use client'

import { useState, useEffect, useCallback } from 'react'
import { getWorkspaceRole } from '@/lib/actions/members'

export function useWorkspaceRole(workspaceId: string | null) {
  const [role, setRole] = useState<'owner' | 'editor' | 'viewer' | null>(null)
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
    fetchRole()
  }, [fetchRole])

  return { role, loading, refetch: fetchRole }
}
