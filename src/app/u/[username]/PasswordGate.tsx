'use client'

import { useState } from 'react'

interface PasswordGateProps {
  username: string
  accentColor?: string
}

export function PasswordGate({ username, accentColor = '#38bdf8' }: PasswordGateProps) {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/profile/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })

      const data = await res.json()

      if (res.ok && data.success) {
        window.location.reload()
      } else {
        setError(data.error || 'كلمة المرور غير صحيحة')
      }
    } catch (err) {
      console.error(err)
      setError('حدث خطأ الاتصال بالشبكة')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      dir="rtl"
      className="flex min-h-screen items-center justify-center p-4 font-sans text-gray-100"
      style={{ backgroundColor: '#111827' }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-8 shadow-2xl transition-all"
        style={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
      >
        <div className="text-center">
          <div
            className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full text-2xl shadow-inner"
            style={{ backgroundColor: `${accentColor}20`, color: accentColor }}
          >
            <i className="fas fa-lock"></i>
          </div>

          <h2 className="mb-2 text-2xl font-bold text-gray-100">
            هذا البروفايل محمي بكلمة مرور
          </h2>
          <p className="mb-6 text-sm text-gray-400">
            يرجى إدخال كلمة المرور للوصول إلى المحتوى الخاص بهذا البروفايل
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="password"
              placeholder="كلمة المرور"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl px-4 py-3 text-sm text-gray-100 placeholder-gray-500 outline-none transition focus:ring-2"
              style={{
                backgroundColor: '#111827',
                border: '1px solid #4b5563',
              }}
              required
              autoFocus
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-500/10 p-3 text-center text-xs font-medium text-red-400 border border-red-500/20">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl py-3 text-sm font-semibold text-gray-900 shadow-md transition hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
            style={{ backgroundColor: accentColor }}
          >
            {loading ? 'جاري التحقق...' : 'دخول'}
          </button>
        </form>
      </div>
    </div>
  )
}
