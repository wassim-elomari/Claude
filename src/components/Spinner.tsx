export function Spinner({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <span
      className={`inline-block animate-spin rounded-full border-2 border-line border-t-gold ${className}`}
      role="status"
      aria-label="Chargement"
    />
  )
}

export function FullScreenSpinner() {
  return (
    <div className="min-h-dvh grid place-items-center">
      <Spinner className="h-8 w-8" />
    </div>
  )
}
