'use client'

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react'
import { tStatic } from '@/components/I18nProvider'

type ToastType = 'success' | 'error' | 'info' | 'warning'

interface ToastAction {
  label: string
  onClick: () => void
}

interface Toast {
  id: string
  type: ToastType
  message: string
  action?: ToastAction
}

interface ToastContextType {
  toast: (type: ToastType, message: string, action?: ToastAction) => void
}

const ToastContext = createContext<ToastContextType | null>(null)

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error(tStatic('useToast must be used within ToastProvider'))
  return ctx
}

const iconMap = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
}

const colorMap = {
  success: 'text-[var(--color-success)]',
  error: 'text-[var(--color-danger)]',
  info: 'text-[var(--color-info)]',
  warning: 'text-[var(--color-warning)]',
}

const bgMap = {
  success: 'bg-[var(--color-success)]/10 border-[var(--color-success)]/20',
  error: 'bg-[var(--color-danger)]/10 border-[var(--color-danger)]/20',
  info: 'bg-[var(--color-info)]/10 border-[var(--color-info)]/20',
  warning: 'bg-[var(--color-warning)]/10 border-[var(--color-warning)]/20',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const toast = useCallback((type: ToastType, message: string, action?: ToastAction) => {
    const id = Math.random().toString(36).slice(2)
    setToasts((prev) => [...prev, { id, type, message, action }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 5000)
  }, [])

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm">
        {toasts.map((t) => {
          const Icon = iconMap[t.type]
          return (
            <div
              key={t.id}
              className={`flex items-start gap-3 rounded-[var(--radius-md)] border p-4 shadow-[var(--shadow-md)] ${bgMap[t.type]} backdrop-blur-sm`}
            >
              <Icon className={`h-5 w-5 mt-0.5 shrink-0 ${colorMap[t.type]}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-[var(--color-text-primary)]">
                  {t.message}
                </p>
                {t.action && (
                  <button
                    onClick={() => {
                      t.action!.onClick()
                      removeToast(t.id)
                    }}
                    className="mt-1.5 text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                  >
                    {t.action.label}
                  </button>
                )}
              </div>
              <button
                onClick={() => removeToast(t.id)}
                className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
