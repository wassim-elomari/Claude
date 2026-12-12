import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { Session } from '../lib/types'
import { MAX_KAS } from '../lib/types'
import { average, formatNote, madeByLine, ordinalKas, timeAgo } from '../lib/format'
import { deleteSession } from '../lib/api'
import { errorMessage } from '../lib/format'
import { useUserId } from '../hooks/useAuth'
import { useRefreshAll } from '../hooks/queries'
import { Avatar } from './Avatar'
import { TeaBadge } from './Badges'
import { DualPhoto } from './DualPhoto'
import { Stars } from './Stars'
import { IconMore, IconPencil, IconTrash } from './Icons'
import { ConfirmSheet, Sheet, SheetButton } from './Sheet'
import { useToast } from './Toast'

export function SessionCard({ session }: { session: Session }) {
  const uid = useUserId()
  const mine = session.user_id === uid
  const navigate = useNavigate()
  const refreshAll = useRefreshAll()
  const toast = useToast()
  const scroller = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const kas = session.kas
  const current = kas[Math.min(index, Math.max(0, kas.length - 1))]
  const sessionAvg = session.avg_rating ?? average(kas.map((k) => k.rating))
  const subtitle = [madeByLine(session), timeAgo(session.created_at)].filter(Boolean).join(' · ')

  function onScroll() {
    const el = scroller.current
    if (!el || !el.clientWidth) return
    setIndex(Math.round(el.scrollLeft / el.clientWidth))
  }

  function goTo(i: number) {
    const el = scroller.current
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
  }

  async function onDelete() {
    setDeleting(true)
    try {
      await deleteSession(session)
      toast('Session supprimée.')
      setConfirmOpen(false)
      await refreshAll()
    } catch (e) {
      toast(errorMessage(e))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <article className="px-3 pb-8">
      <header className="flex items-center gap-3 px-1 pb-2.5">
        <Avatar profile={session.profile} size={38} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold leading-snug">{session.profile?.username ?? 'Inconnu'}</p>
          <p className="truncate text-sm leading-snug text-muted">{subtitle}</p>
        </div>
        <TeaBadge session={session} />
        {mine && (
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Options de la session"
            className="-mr-1 grid h-9 w-9 place-items-center rounded-full text-muted"
          >
            <IconMore />
          </button>
        )}
      </header>

      {kas.length > 0 ? (
        <div
          ref={scroller}
          onScroll={onScroll}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-2xl"
        >
          {kas.map((k) => (
            <div key={k.id} className="w-full shrink-0 snap-center snap-always">
              <DualPhoto backPath={k.back_path} frontPath={k.front_path} rating={k.rating} label={`Kas ${k.num}`} />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid aspect-[3/4] place-items-center rounded-2xl bg-surface text-muted">Session vide</div>
      )}

      <div className="mt-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: MAX_KAS }, (_, i) => {
            const exists = i < kas.length
            const active = exists && kas[i].id === current?.id
            return (
              <button
                key={i}
                type="button"
                disabled={!exists}
                onClick={() => goTo(i)}
                aria-label={`Voir le kas ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  active ? 'w-5 bg-white' : exists ? 'w-1.5 bg-muted' : 'w-1.5 bg-line'
                }`}
              />
            )
          })}
          <span className="ml-1.5 text-xs text-muted">{kas.length}/3 kas</span>
        </div>
        {kas.length > 1 && sessionAvg != null && (
          <span className="text-sm text-muted">
            Session <span className="font-display text-base text-white">{formatNote(sessionAvg)}/5</span>
          </span>
        )}
      </div>

      {current && (
        <div className="mt-3 grid grid-cols-3 gap-2 px-1">
          {(
            [
              ['Rghwa', current.rghwa],
              ['Sokkar', current.sokkar],
              ['M9as7', current.m9as7],
            ] as const
          ).map(([label, v]) => (
            <div key={label}>
              <p className="text-xs font-semibold text-muted">{label}</p>
              {v ? <Stars value={v} size={15} /> : <span className="text-sm text-muted">–</span>}
            </div>
          ))}
        </div>
      )}

      {session.caption && <p className="mt-3 whitespace-pre-wrap break-words px-1 leading-snug">{session.caption}</p>}

      {mine && kas.length > 0 && kas.length < MAX_KAS && (
        <Link
          to={`/nouveau?session=${session.id}`}
          className="mt-4 block rounded-2xl bg-atay py-3 text-center font-semibold text-white active:bg-atay-dark"
        >
          Ajouter le {ordinalKas(kas.length + 1)}
        </Link>
      )}

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)}>
        <SheetButton onClick={() => navigate(`/session/${session.id}/modifier`)}>
          <span className="flex items-center gap-3">
            <IconPencil width={18} height={18} /> Modifier la session
          </span>
        </SheetButton>
        <SheetButton
          onClick={() => {
            setMenuOpen(false)
            setConfirmOpen(true)
          }}
        >
          <span className="flex items-center gap-3 text-gold">
            <IconTrash width={18} height={18} /> Supprimer la session
          </span>
        </SheetButton>
        <SheetButton tone="muted" onClick={() => setMenuOpen(false)}>
          Annuler
        </SheetButton>
      </Sheet>

      <ConfirmSheet
        open={confirmOpen}
        title="Supprimer cette session ?"
        text="Les 3 kas et leurs photos partent avec. C'est définitif."
        confirmLabel="Wakha, supprime"
        busy={deleting}
        onConfirm={onDelete}
        onClose={() => setConfirmOpen(false)}
      />
    </article>
  )
}
