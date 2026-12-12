export function Logo({ className = 'text-2xl' }: { className?: string }) {
  return (
    <span className={`font-display tracking-tight text-white select-none ${className}`}>
      Rate<span className="text-gold">Atay.</span>
    </span>
  )
}
