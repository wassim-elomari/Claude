import type { ReactNode } from 'react'
import { teaLabel } from '../lib/format'
import type { Session } from '../lib/types'

export function TeaBadge({ session }: { session: Pick<Session, 'tea_type' | 'tea_other'> }) {
  const style =
    session.tea_type === 'mqerqeb'
      ? 'bg-atay text-white'
      : session.tea_type === 'cha3ra'
        ? 'bg-gold text-ink'
        : 'border border-muted text-white'
  return (
    <span className={`inline-block max-w-[9rem] truncate rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {teaLabel(session)}
    </span>
  )
}

export function Pill({ active, children, onClick }: { active: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
        active ? 'bg-white text-ink' : 'bg-surface text-white border border-line'
      }`}
    >
      {children}
    </button>
  )
}
