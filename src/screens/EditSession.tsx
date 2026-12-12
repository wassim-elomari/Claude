import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { DualPhoto } from '../components/DualPhoto'
import { IconBack, IconTrash } from '../components/Icons'
import {
  RatingsEditor,
  SessionFieldsEditor,
  fromSessionFields,
  sessionDraftValid,
  toKasRatings,
  toSessionFields,
  type RatingsDraft,
  type SessionDraft,
} from '../components/KasForm'
import { ConfirmSheet } from '../components/Sheet'
import { FullScreenSpinner, Spinner } from '../components/Spinner'
import { useToast } from '../components/Toast'
import { useUserId } from '../hooks/useAuth'
import { useRefreshAll, useSession } from '../hooks/queries'
import { deleteKas, deleteSession, updateKas, updateSession } from '../lib/api'
import { errorMessage, ordinalKas } from '../lib/format'
import type { Kas } from '../lib/types'

/** Modifier une session : type, wjjdo, petit mot et notes de chaque kas */
export function EditSession() {
  const { id } = useParams()
  const navigate = useNavigate()
  const uid = useUserId()
  const toast = useToast()
  const refreshAll = useRefreshAll()
  const { data: session, isPending } = useSession(id)

  const [draft, setDraft] = useState<SessionDraft | null>(null)
  const [ratings, setRatings] = useState<Record<string, RatingsDraft>>({})
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<'session' | Kas | null>(null)

  useEffect(() => {
    if (!session || draft) return
    setDraft(fromSessionFields(session))
    setRatings(
      Object.fromEntries(
        session.kas.map((k) => [k.id, { rating: k.rating, rghwa: k.rghwa, sokkar: k.sokkar, m9as7: k.m9as7 }]),
      ),
    )
  }, [session, draft])

  if (isPending || (session && !draft)) return <FullScreenSpinner />
  if (!session || session.user_id !== uid || !draft) {
    return <p className="px-6 py-20 text-center text-muted">Tu ne peux pas modifier cette session.</p>
  }

  const lastKas = session.kas[session.kas.length - 1]

  async function save() {
    if (!session || !draft || !sessionDraftValid(draft)) return
    setBusy(true)
    try {
      await updateSession(session.id, toSessionFields(draft))
      const changed = session.kas.filter((k) => {
        const r = ratings[k.id]
        return r && (r.rating !== k.rating || r.rghwa !== k.rghwa || r.sokkar !== k.sokkar || r.m9as7 !== k.m9as7)
      })
      await Promise.all(changed.map((k) => updateKas(k.id, toKasRatings(ratings[k.id]))))
      await refreshAll()
      toast('Zwin, c’est enregistré.')
      navigate(-1)
    } catch (e) {
      toast(errorMessage(e))
      setBusy(false)
    }
  }

  async function onConfirmDelete() {
    if (!session || !confirm) return
    setBusy(true)
    try {
      if (confirm === 'session') {
        await deleteSession(session)
        await refreshAll()
        toast('Session supprimée.')
        navigate('/moi', { replace: true })
      } else {
        await deleteKas(confirm)
        await refreshAll()
        toast('Kas supprimé.')
        navigate(-1)
      }
    } catch (e) {
      toast(errorMessage(e))
      setBusy(false)
      setConfirm(null)
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-md pt-safe">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-ink px-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Retour"
          className="grid h-10 w-10 place-items-center"
        >
          <IconBack />
        </button>
        <p className="font-display text-xl">Modifier</p>
        <span className="w-10" />
      </header>

      <div className="space-y-8 px-4 pb-[calc(env(safe-area-inset-bottom)+7rem)]">
        <SessionFieldsEditor value={draft} onChange={setDraft} />

        {session.kas.map((k) => (
          <section key={k.id} className="space-y-3">
            <div className="flex items-end gap-3">
              <div className="w-24 shrink-0">
                <DualPhoto backPath={k.back_path} frontPath={k.front_path} compact />
              </div>
              <div className="flex-1">
                <p className="font-display text-lg">{ordinalKas(k.num)}</p>
                {k.id === lastKas?.id && session.kas.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setConfirm(k)}
                    className="mt-1 flex items-center gap-1.5 text-sm text-gold"
                  >
                    <IconTrash width={15} height={15} /> Supprimer ce kas
                  </button>
                )}
              </div>
            </div>
            {ratings[k.id] && (
              <RatingsEditor value={ratings[k.id]} onChange={(r) => setRatings((prev) => ({ ...prev, [k.id]: r }))} />
            )}
          </section>
        ))}

        <button
          type="button"
          onClick={() => setConfirm('session')}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line py-3.5 font-semibold text-gold"
        >
          <IconTrash width={18} height={18} /> Supprimer toute la session
        </button>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-ink">
        <div className="mx-auto max-w-md px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          <button
            type="button"
            onClick={() => void save()}
            disabled={busy || !sessionDraftValid(draft)}
            className="flex w-full items-center justify-center rounded-2xl bg-atay py-4 text-lg font-semibold text-white active:bg-atay-dark disabled:opacity-40"
          >
            {busy ? <Spinner className="h-5 w-5" /> : 'Enregistrer'}
          </button>
        </div>
      </div>

      <ConfirmSheet
        open={confirm !== null}
        title={confirm === 'session' ? 'Supprimer toute la session ?' : 'Supprimer ce kas ?'}
        text="Les photos partent avec. C'est définitif."
        confirmLabel="Wakha, supprime"
        busy={busy}
        onConfirm={() => void onConfirmDelete()}
        onClose={() => setConfirm(null)}
      />
    </div>
  )
}
