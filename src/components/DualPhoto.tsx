import { useState } from 'react'
import { Photo } from './Photo'
import { IconSwap } from './Icons'

interface DualPhotoProps {
  backPath?: string | null
  frontPath?: string | null
  backUrl?: string | null
  frontUrl?: string | null
  /** note du kas, affichée en gros dans un coin */
  rating?: number | null
  /** petite étiquette en haut à droite, ex : "Kas 2" */
  label?: string
  /** petite taille : pas de bouton ⇄ séparé (toucher la vignette suffit) */
  compact?: boolean
  className?: string
}

/**
 * Grande photo du kas + selfie en vignette arrondie en haut à gauche.
 * Toucher la vignette (ou le bouton ⇄) inverse les deux photos.
 */
export function DualPhoto({
  backPath,
  frontPath,
  backUrl,
  frontUrl,
  rating,
  label,
  compact,
  className = '',
}: DualPhotoProps) {
  const [swapped, setSwapped] = useState(false)
  const big = swapped ? { path: frontPath, url: frontUrl } : { path: backPath, url: backUrl }
  const small = swapped ? { path: backPath, url: backUrl } : { path: frontPath, url: frontUrl }

  return (
    <div className={`relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-surface ${className}`}>
      <Photo path={big.path} localUrl={big.url} className="h-full w-full object-cover" alt="" />

      <button
        type="button"
        onClick={() => setSwapped((s) => !s)}
        aria-label="Inverser les photos"
        className={`absolute overflow-hidden border-2 border-ink bg-surface active:scale-95 transition-transform ${
          compact ? 'left-1.5 top-1.5 w-[34%] rounded-md' : 'left-3 top-3 w-[30%] rounded-xl'
        }`}
      >
        <Photo path={small.path} localUrl={small.url} className="aspect-[3/4] w-full object-cover" alt="" />
      </button>

      {label && (
        <span className="absolute right-3 top-3 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-semibold">{label}</span>
      )}

      {!compact && (
        <button
          type="button"
          onClick={() => setSwapped((s) => !s)}
          aria-label="Inverser les photos"
          className="absolute bottom-3 left-3 grid h-9 w-9 place-items-center rounded-full bg-ink/80 text-white"
        >
          <IconSwap width={18} height={18} />
        </button>
      )}

      {rating != null && (
        <span className="absolute bottom-3 right-3 rounded-2xl bg-ink/80 px-3 py-1 font-display text-3xl leading-tight">
          <span className="text-gold">{rating}</span>
          <span className="text-lg text-white">/5</span>
        </span>
      )}
    </div>
  )
}
