import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../components/Avatar'
import { Pill, TeaBadge } from '../components/Badges'
import { Photo } from '../components/Photo'
import { Spinner } from '../components/Spinner'
import { useRanking } from '../hooks/queries'
import type { RankingFilter } from '../lib/api'
import { errorMessage, formatNote } from '../lib/format'
import type { Session } from '../lib/types'

const FILTERS: Array<{ id: RankingFilter; label: string }> = [
  { id: 'tous', label: 'Tous' },
  { id: 'mqerqeb', label: 'Mqerqeb' },
  { id: 'cha3ra', label: 'Cha3ra' },
]

/** 1er jaune, 2e vert, 3e gris */
const PODIUM_STYLE: Record<number, string> = {
  1: 'bg-gold text-ink',
  2: 'bg-atay text-white',
  3: 'bg-muted text-ink',
}

/** la plus belle photo de la session = celle du kas le mieux noté */
function coverKas(s: Session) {
  return [...s.kas].sort((a, b) => b.rating - a.rating || a.num - b.num)[0]
}

function PodiumItem({ session, rank }: { session: Session; rank: 1 | 2 | 3 }) {
  const cover = coverKas(session)
  return (
    <Link
      to={`/session/${session.id}`}
      className={`flex min-w-0 flex-1 flex-col items-center ${rank === 1 ? '' : 'mt-8'}`}
    >
      <div className="relative w-full">
        <Photo path={cover?.back_path} className="aspect-[3/4] w-full rounded-2xl object-cover" alt="" />
        <span
          className={`absolute -top-3 left-1/2 grid h-8 w-8 -translate-x-1/2 place-items-center rounded-full font-display text-base ${PODIUM_STYLE[rank]}`}
        >
          {rank}
        </span>
      </div>
      <p className="mt-2 w-full truncate text-center text-sm font-semibold">{session.profile?.username}</p>
      <p
        className={`font-display leading-none ${rank === 1 ? 'text-3xl text-gold' : rank === 2 ? 'text-2xl text-atay' : 'text-2xl text-muted'}`}
      >
        {formatNote(session.avg_rating)}
        <span className="text-sm text-white">/5</span>
      </p>
    </Link>
  )
}

export function Ranking() {
  const [filter, setFilter] = useState<RankingFilter>('tous')
  const { data, isPending, isError, error, refetch } = useRanking(filter)
  const list = data ?? []
  const [first, second, third] = list
  const rest = list.slice(3)

  return (
    <div className="px-3">
      <div className="px-1">
        <h1 className="font-display text-[28px] leading-tight">Atay dyal simana</h1>
        <p className="text-sm text-muted">Les 7 derniers jours · sessions complètes (3 kas) · moyenne des 3 kas</p>
      </div>

      <div className="mt-4 flex gap-2 px-1">
        {FILTERS.map((f) => (
          <Pill key={f.id} active={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </Pill>
        ))}
      </div>

      {isPending && (
        <div className="grid place-items-center py-20">
          <Spinner />
        </div>
      )}
      {isError && (
        <div className="py-16 text-center">
          <p className="text-muted">{errorMessage(error)}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 rounded-full bg-surface px-5 py-2 font-semibold"
          >
            Réessayer
          </button>
        </div>
      )}
      {!isPending && !isError && list.length === 0 && (
        <div className="px-6 py-16 text-center">
          <p className="font-display text-xl">Personne cette semaine</p>
          <p className="mt-2 text-muted">Finis une session de 3 kas pour entrer dans le classement.</p>
        </div>
      )}

      {first && (
        <div className="mt-8 flex items-start gap-3">
          {second ? <PodiumItem session={second} rank={2} /> : <div className="flex-1" />}
          <PodiumItem session={first} rank={1} />
          {third ? <PodiumItem session={third} rank={3} /> : <div className="flex-1" />}
        </div>
      )}

      {rest.length > 0 && (
        <ol className="mt-8 divide-y divide-line border-t border-line">
          {rest.map((s, i) => {
            const cover = coverKas(s)
            return (
              <li key={s.id}>
                <Link to={`/session/${s.id}`} className="flex items-center gap-3 py-3">
                  <span className="w-7 text-center font-display text-lg text-muted">{i + 4}</span>
                  <Photo path={cover?.back_path} className="aspect-[3/4] w-12 rounded-lg object-cover" alt="" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 truncate font-semibold">
                      <Avatar profile={s.profile} size={20} />
                      <span className="truncate">{s.profile?.username}</span>
                    </p>
                    <div className="mt-1">
                      <TeaBadge session={s} />
                    </div>
                  </div>
                  <span className="font-display text-xl">
                    {formatNote(s.avg_rating)}
                    <span className="text-sm text-muted">/5</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
