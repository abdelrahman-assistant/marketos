'use client'

import { useEffect, useState } from 'react'

export type ClientUser = {
  id: string
  email: string
  displayName: string | null
  isAdmin: boolean
  emailVerified: boolean
  createdAt: string
}

export async function getSessionUser(): Promise<ClientUser | null> {
  try {
    const res = await fetch('/api/me', { cache: 'no-store' })
    if (!res.ok) return null
    const data = await res.json()
    return data.user ?? null
  } catch {
    return null
  }
}

export function useUser() {
  const [user, setUser] = useState<ClientUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getSessionUser().then((u) => {
      if (active) {
        setUser(u)
        setLoading(false)
      }
    })
    return () => {
      active = false
    }
  }, [])

  return { user, loading }
}
