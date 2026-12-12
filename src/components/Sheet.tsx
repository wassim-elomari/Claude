import { useEffect, type ReactNode } from 'react'

/** Panneau qui monte du bas de l'écran (menus, confirmations) */
export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true">
      <button type="button" aria-label="Fermer" className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-t-3xl border-t border-line bg-surface px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
        {children}
      </div>
    </div>
  )
}

export function SheetButton({
  children,
  onClick,
  tone = 'default',
  disabled,
}: {
  children: ReactNode
  onClick: () => void
  tone?: 'default' | 'primary' | 'muted'
  disabled?: boolean
}) {
  const styles = {
    default: 'bg-ink text-white border border-line',
    primary: 'bg-atay text-white',
    muted: 'text-muted',
  }[tone]
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`mt-2 w-full rounded-2xl px-4 py-3.5 text-left font-semibold disabled:opacity-50 ${styles}`}
    >
      {children}
    </button>
  )
}

/** Fenêtre de confirmation "tu es sûr ?" */
export function ConfirmSheet({
  open,
  title,
  text,
  confirmLabel,
  onConfirm,
  onClose,
  busy,
}: {
  open: boolean
  title: string
  text?: string
  confirmLabel: string
  onConfirm: () => void
  onClose: () => void
  busy?: boolean
}) {
  return (
    <Sheet open={open} onClose={onClose}>
      <p className="font-display text-lg">{title}</p>
      {text && <p className="mt-1 text-sm text-muted">{text}</p>}
      <SheetButton tone="default" onClick={onConfirm} disabled={busy}>
        <span className="text-gold">{busy ? 'Ça supprime…' : confirmLabel}</span>
      </SheetButton>
      <SheetButton tone="muted" onClick={onClose}>
        Laisse tomber
      </SheetButton>
    </Sheet>
  )
}
