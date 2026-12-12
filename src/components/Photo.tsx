import { useState, type ImgHTMLAttributes } from 'react'
import { invalidatePhoto, useSignedUrl } from '../lib/photos'

interface PhotoProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  path: string | null | undefined
  /** URL locale (ex : photo pas encore envoyée) prioritaire sur le chemin */
  localUrl?: string | null
}

/** Image du bucket privé, affichée via une URL signée */
export function Photo({ path, localUrl, className = '', alt = '', ...rest }: PhotoProps) {
  const signed = useSignedUrl(localUrl ? null : path)
  const [retried, setRetried] = useState(false)
  const src = localUrl ?? signed
  if (!src) return <div className={`bg-surface ${className}`} aria-hidden />
  return (
    <img
      {...rest}
      src={src}
      alt={alt}
      className={className}
      crossOrigin={localUrl ? undefined : 'anonymous'}
      draggable={false}
      onError={() => {
        if (!localUrl && path && !retried) {
          setRetried(true)
          invalidatePhoto(path)
        }
      }}
    />
  )
}
