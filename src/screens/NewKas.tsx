import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { TeaBadge } from '../components/Badges'
import { Camera, type Shots } from '../components/Camera'
import { DualPhoto } from '../components/DualPhoto'
import { IconBack } from '../components/Icons'
import {
  EMPTY_RATINGS,
  EMPTY_SESSION,
  RatingsEditor,
  SessionFieldsEditor,
  sessionDraftValid,
  toKasRatings,
  toSessionFields,
  type RatingsDraft,
  type SessionDraft,
} from '../components/KasForm'
import { FullScreenSpinner, Spinner } from '../components/Spinner'
import { useToast } from '../components/Toast'
import { useUserId } from '../hooks/useAuth'
import { useRefreshAll, useSession } from '../hooks/queries'
import { postKas } from '../lib/api'
import { errorMessage, madeByLine, ordinalKas } from '../lib/format'
import { MAX_KAS } from '../lib/types'

/** Nouveau kas : caméra → écran "Ton atay" → Poster */
export function NewKas() {
  const [params] = useSearchParams()
  const sessionId = params.get('session') ?? undefined
  const { data: session, isPending, isError } = useSession(sessionId)
  const uid = useUserId()
  const navigate = useNavigate()
  const refreshAll = useRefreshAll()
  const toast = useToast()

  const [shots, setShots] = useState<Shots | null>(null)
  const [draft, setDraft] = useState<SessionDraft>(EMPTY_SESSION)
  const [ratings, setRatings] = useState<RatingsDraft>(EMPTY_RATINGS)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(
    () => () => {
      if (shots) {
        URL.revokeObjectURL(shots.backUrl)
        URL.revokeObjectURL(shots.frontUrl)
      }
    },
    [shots],
  )

  if (sessionId && isPending) return <FullScreenSpinner />

  const continuing = Boolean(sessionId)
  const invalidSession = continuing && (isError || !session || session.user_id !== uid || session.kas.length >= MAX_KAS)
  if (invalidSession) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-8 text-center">
        <p className="font-display text-xl">Session déjà complète</p>
        <p className="text-muted">Elle a déjà ses 3 kas (ou elle n'existe plus). Lance une nouvelle session.</p>
        <button
          type="button"
          onClick={() => navigate('/nouveau', { replace: true })}
          className="rounded-2xl bg-atay px-6 py-3 font-semibold text-white"
        >
          Nouvelle session
        </button>
        <button type="button" onClick={() => navigate('/')} className="text-muted">
          Retour au fil
        </button>
      </div>
    )
  }

  const kasNum = session ? session.kas.length + 1 : 1

  if (!shots) {
    return <Camera title={`Kas ${kasNum}/3`} onClose={() => navigate('/')} onDone={setShots} />
  }

  const canPost = ratings.rating !== null && (continuing || sessionDraftValid(draft))

  async function onPost() {
    if (!shots || !canPost) return
    setBusy(true)
    setError(null)
    try {
      await postKas({
        sessionId,
        session: continuing ? undefined : toSessionFields(draft),
        ratings: toKasRatings(ratings),
        back: shots.back,
        front: shots.front,
      })
      await refreshAll()
      toast(kasNum === MAX_KAS ? 'Session complète, bssa7tek !' : `Bssa7tek ! ${ordinalKas(kasNum)} posté.`)
      navigate('/', { replace: true })
    } catch (e) {
      setError(errorMessage(e))
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-md pt-safe">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-ink px-3">
        <button
          type="button"
          onClick={() => setShots(null)}
          aria-label="Reprendre les photos"
          className="grid h-10 w-10 place-items-center"
        >
          <IconBack />
        </button>
        <p className="font-display text-xl">Ton atay</p>
        <span className="w-10" />
      </header>

      <div className="space-y-6 px-4 pb-[calc(env(safe-area-inset-bottom)+7rem)]">
        <div className="mx-auto w-3/5">
          <DualPhoto backUrl={shots.backUrl} frontUrl={shots.frontUrl} label={`Kas ${kasNum}/3`} />
        </div>

        {continuing && session && (
          <div className="flex items-center justify-between rounded-2xl border border-line px-4 py-3">
            <div className="min-w-0">
              <p className="font-semibold">{ordinalKas(kasNum)} de ta session</p>
              <p className="truncate text-sm text-muted">{madeByLine(session) ?? 'Session en cours'}</p>
            </div>
            <TeaBadge session={session} />
          </div>
        )}

        {!continuing && <SessionFieldsEditor value={draft} onChange={setDraft} />}

        <RatingsEditor value={ratings} onChange={setRatings} />

        {error && <p className="rounded-2xl border border-gold/40 px-4 py-3 text-sm text-gold">{error}</p>}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-ink">
        <div className="mx-auto max-w-md px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          <button
            type="button"
            onClick={() => void onPost()}
            disabled={!canPost || busy}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-atay py-4 text-lg font-semibold text-white active:bg-atay-dark disabled:opacity-40"
          >
            {busy ? (
              <>
                <Spinner className="h-5 w-5" /> Ça part…
              </>
            ) : continuing ? (
              `Poster le ${ordinalKas(kasNum)}`
            ) : (
              'Poster'
            )}
          </button>
          {!canPost && !busy && (
            <p className="mt-2 text-center text-xs text-muted">
              {continuing || draft.tea_type ? 'Mets une note pour poster.' : 'Choisis le type de thé et mets une note.'}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
