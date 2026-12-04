'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'

export type ConfirmOptions = {
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'primary'
}

export type TextOptions = ConfirmOptions & {
  label?: string
  placeholder?: string
  type?: 'text' | 'password'
  minLength?: number
  initialValue?: string
  hint?: string
}

type Api = {
  confirm: (options: ConfirmOptions) => Promise<boolean>
  askText: (options: TextOptions) => Promise<string | null>
}

const Ctx = createContext<Api | null>(null)

/** In-app replacement for window.confirm and window.prompt. */
export function useConfirm(): Api {
  const api = useContext(Ctx)
  if (!api) throw new Error('useConfirm must be used inside ConfirmProvider')
  return api
}

type State = { kind: 'confirm'; options: ConfirmOptions } | { kind: 'text'; options: TextOptions } | null

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const [state, setState] = useState<State>(null)
  const [value, setValue] = useState('')
  const resolver = useRef<((answer: unknown) => void) | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const settle = useCallback((answer: unknown) => {
    const done = resolver.current
    resolver.current = null
    setState(null)
    setValue('')
    done?.(answer)
  }, [])

  const confirm = useCallback((options: ConfirmOptions) => new Promise<boolean>((resolve) => {
    resolver.current = resolve as (answer: unknown) => void
    setState({ kind: 'confirm', options })
  }), [])

  const askText = useCallback((options: TextOptions) => new Promise<string | null>((resolve) => {
    resolver.current = resolve as (answer: unknown) => void
    setValue(options.initialValue ?? '')
    setState({ kind: 'text', options })
  }), [])

  const cancel = useCallback(() => settle(state?.kind === 'text' ? null : false), [settle, state])
  const submitText = useCallback(() => {
    if (!state || state.kind !== 'text') return
    const text = value.trim()
    if (text.length < (state.options.minLength ?? 0)) return
    settle(text)
  }, [settle, state, value])

  useEffect(() => {
    if (!state) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); cancel() }
      else if (e.key === 'Enter' && state.kind === 'text') { e.preventDefault(); submitText() }
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (state.kind === 'text') window.setTimeout(() => inputRef.current?.focus(), 40)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [state, cancel, submitText])

  const tooShort = state?.kind === 'text' && value.trim().length < (state.options.minLength ?? 0)
  const danger = (state?.options.tone ?? 'danger') === 'danger'

  return (
    <Ctx.Provider value={{ confirm, askText }}>
      {children}
      {state && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center p-3 sm:items-center sm:p-4" data-qa="confirm-root">
          <button type="button" aria-label={t('Cancel')} data-qa="confirm-backdrop" onClick={cancel} className="fixed inset-0 cursor-default bg-black/50 backdrop-blur-sm" />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            data-qa="confirm-dialog"
            className="relative w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-lg)] sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${danger ? 'bg-[var(--color-danger)]/12 text-[var(--color-danger)]' : 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]'}`}>
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="confirm-dialog-title" className="text-base font-semibold text-[var(--color-text-primary)]">{state.options.title}</h2>
                {state.options.message && <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">{state.options.message}</p>}
              </div>
              <button type="button" onClick={cancel} aria-label={t('Close')} className="rounded-lg p-1 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]">
                <X className="h-4 w-4" />
              </button>
            </div>

            {state.kind === 'text' && (
              <div className="mt-4">
                {state.options.label && <label htmlFor="confirm-input" className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">{state.options.label}</label>}
                <input
                  id="confirm-input"
                  ref={inputRef}
                  data-qa="confirm-input"
                  type={state.options.type ?? 'text'}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={state.options.placeholder}
                  autoComplete="new-password"
                  dir="auto"
                  className="h-10 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-page)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
                />
                {tooShort && (state.options.hint || state.options.minLength) && (
                  <p className="mt-1.5 text-[11px] text-[var(--color-text-muted)]">{state.options.hint ?? t('At least {n} characters', { n: state.options.minLength ?? 0 })}</p>
                )}
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button type="button" onClick={cancel} data-qa="confirm-cancel" className="h-10 cursor-pointer rounded-xl px-4 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)]">
                {state.options.cancelLabel ?? t('Cancel')}
              </button>
              <button
                type="button"
                data-qa="confirm-ok"
                disabled={state.kind === 'text' && tooShort}
                onClick={() => (state.kind === 'text' ? submitText() : settle(true))}
                className={`h-10 cursor-pointer rounded-xl px-4 text-sm font-semibold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40 ${danger ? 'bg-[var(--color-danger)] hover:opacity-90' : 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)]'}`}
              >
                {state.options.confirmLabel ?? t('Confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  )
}
