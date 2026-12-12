import type { ProfileLite } from '../lib/types'
import { Photo } from './Photo'

export function Avatar({
  profile,
  size = 36,
  localUrl,
}: {
  profile: Pick<ProfileLite, 'username' | 'avatar_path'> | null | undefined
  size?: number
  localUrl?: string | null
}) {
  const initial = (profile?.username ?? '?').charAt(0).toUpperCase()
  const style = { width: size, height: size }
  if (profile?.avatar_path || localUrl) {
    return (
      <Photo
        path={profile?.avatar_path}
        localUrl={localUrl}
        style={style}
        className="rounded-full object-cover bg-surface shrink-0"
        alt={profile?.username ?? ''}
      />
    )
  }
  return (
    <span
      style={{ ...style, fontSize: size * 0.42 }}
      className="rounded-full bg-atay-dark text-white font-display grid place-items-center shrink-0 select-none"
      aria-hidden
    >
      {initial}
    </span>
  )
}
