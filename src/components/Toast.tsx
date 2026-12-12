import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

const ToastContext = createContext<(message: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const show = useCallback((m: string) => {
    setMessage(m)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setMessage(null), 3000)
  }, [])

  return (
    <ToastContext value={show}>
      {children}
      {message && (
        <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[60] flex justify-center px-4">
          <div
            role="status"
            className="max-w-sm rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-semibold text-white"
          >
            {message}
          </div>
        </div>
      )}
    </ToastContext>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
