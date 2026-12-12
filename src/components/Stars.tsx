import { IconStar } from './Icons'

interface StarsProps {
  value: number | null
  onChange?: (v: number | null) => void
  /** si vrai, retaper la même étoile n'efface pas la note */
  required?: boolean
  size?: number
  label?: string
}

export function Stars({ value, onChange, required, size = 18, label }: StarsProps) {
  const v = value ?? 0
  if (!onChange) {
    return (
      <span className="inline-flex gap-0.5" role="img" aria-label={`${v} sur 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <IconStar key={n} filled={n <= v} width={size} height={size} />
        ))}
      </span>
    )
  }
  return (
    <span className="inline-flex gap-1" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={n === v}
          aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
          className="p-0.5 active:scale-90 transition-transform"
          onClick={() => onChange(!required && n === v ? null : n)}
        >
          <IconStar filled={n <= v} width={size} height={size} />
        </button>
      ))}
    </span>
  )
}
