'use client'

import { createContext, useContext, useState, useCallback, useMemo } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

type ToastType = 'success' | 'error' | 'info'

type ToastItem = {
  id: string
  message: string
  type: ToastType
}

type ToastContextValue = {
  toast: {
    success: (message: string) => void
    error: (message: string) => void
    info: (message: string) => void
  }
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const push = useCallback(
    (type: ToastType, message: string) => {
      const id = crypto.randomUUID()
      setToasts((prev) => [...prev, { id, message, type }])
      setTimeout(() => dismiss(id), 4000)
    },
    [dismiss]
  )

  const value = useMemo<ToastContextValue>(
    () => ({
      toast: {
        success: (msg) => push('success', msg),
        error: (msg) => push('error', msg),
        info: (msg) => push('info', msg),
      },
    }),
    [push]
  )

  return (
    <ToastContext.Provider value={value}>
      {children}

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[200] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
        >
          {toasts.map((item) => {
            const styles =
              item.type === 'error'
                ? 'border-red-500/40 text-red-400'
                : item.type === 'success'
                  ? 'border-accent/40 text-accent'
                  : 'border-border text-text-primary'

            const Icon =
              item.type === 'error'
                ? AlertCircle
                : item.type === 'success'
                  ? CheckCircle2
                  : Info

            return (
              <div
                key={item.id}
                className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-surface/95 backdrop-blur-xl border shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200 ${styles}`}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="text-xs font-bold text-text-primary flex-1 leading-relaxed">
                  {item.message}
                </p>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  className="text-text-secondary hover:text-text-primary transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast deve ser usado dentro de ToastProvider')
  }
  return ctx.toast
}