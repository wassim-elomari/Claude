import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Avatar } from '../components/Avatar'
import { IconBack, IconPencil } from '../components/Icons'
import { SessionCard } from '../components/SessionCard'
import { Spinner } from '../components/Spinner'
import { useToast } from '../components/Toast'
import { useMyProfile, useMySessions, useRefreshAll } from '../hooks/queries'
import { renameProfile, setAvatar } from '../lib/api'
import { average, errorMessage, formatNote } from '../lib/format'
import { fileToAvatar } from '../lib/image'
import { clearPhotoCache } from '../lib/photos'
import { supabase } from '../lib/supabase'
import { USERNAME_RE } from './Onboarding'

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex-1 rounded-2xl border border-line px-3 py-3 text-center">
      <p className="font-display text-2xl leading-none">{value}</p>
      <p className="mt-1.5 text-xs text-muted">{label}</p>
    </div>
  )
}

export function Profile() {
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const refreshAll = useRefreshAll()
  const { data: profile } = useMyProfile()
  const { data: sessions, isPending } = useMySessions()
  const fileInput = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  const list = sessions ?? []
  const allKas = list.flatMap((s) => s.kas)
  const atays = list.filter((s) => s.kas.length > 0).length
  const avg = average(allKas.map((k) => k.rating))

  async function onAvatar(file: File | undefined) {
    if (!file || !profile) return
    setBusy(true)
    try {
      await setAvatar(await fileToAvatar(file), profile.avatar_path)
      await refreshAll()
      toast('Photo changée, zwin.')
    } catch (e) {
      toast(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  async function onRename() {
    const clean = name.trim()
    if (!USERNAME_RE.test(clean)) {
      toast('2 à 20 caractères : lettres, chiffres, point ou _.')
      return
    }
    setBusy(true)
    try {
      await renameProfile(clean)
      await refreshAll()
      setEditing(false)
    } catch (e) {
      toast(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    await supabase.auth.signOut()
    clearPhotoCache()
    qc.clear()
    navigate('/', { replace: true })
  }

  return (
    <div className="mx-auto min-h-dvh max-w-md pt-safe pb-[calc(env(safe-area-inset-bottom)+2rem)]">
      <header className="flex h-14 items-center justify-between px-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Retour au fil"
          className="grid h-10 w-10 place-items-center"
        >
          <IconBack />
        </button>
        <p className="font-display text-xl">Mon profil</p>
        <span className="w-10" />
      </header>

      <section className="flex flex-col items-center px-4 pt-2">
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="relative"
          aria-label="Changer la photo de profil"
          disabled={busy}
        >
          <Avatar profile={profile} size={96} />
          <span className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-white text-ink">
            {busy ? <Spinner className="h-4 w-4" /> : <IconPencil width={14} height={14} />}
          </span>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void onAvatar(e.target.files?.[0])}
        />

        {editing ? (
          <div className="mt-4 flex w-full max-w-xs gap-2">
            <input
              autoFocus
              autoCapitalize="none"
              autoCorrect="off"
              maxLength={20}
              value={name}
              onChange={(e) => setName(e.target.value.replace(/\s/g, ''))}
              className="min-w-0 flex-1 rounded-2xl border border-line bg-surface px-4 py-2.5 focus:border-gold focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void onRename()}
              disabled={busy}
              className="rounded-2xl bg-atay px-4 font-semibold"
            >
              OK
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setName(profile?.username ?? '')
              setEditing(true)
            }}
            className="mt-4 flex items-center gap-2 font-display text-2xl"
          >
            {profile?.username}
            <IconPencil width={16} height={16} className="text-muted" />
          </button>
        )}

        <div className="mt-6 flex w-full gap-2">
          <Stat value={String(atays)} label={atays > 1 ? 'atays' : 'atay'} />
          <Stat value={String(allKas.length)} label="kas" />
          <Stat value={avg == null ? '–' : `${formatNote(avg)}/5`} label="ma moyenne" />
        </div>
      </section>

      <h2 className="mt-8 px-4 pb-3 font-display text-lg">Mes atays</h2>
      {isPending && (
        <div className="grid place-items-center py-10">
          <Spinner />
        </div>
      )}
      {!isPending && list.length === 0 && (
        <p className="px-6 py-8 text-center text-muted">T'as encore rien posté. Ton premier kas t'attend !</p>
      )}
      {list.map((s) => (
        <SessionCard key={s.id} session={s} />
      ))}

      <div className="px-4 pt-4">
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full rounded-2xl border border-line py-3.5 font-semibold text-muted"
        >
          Se déconnecter
        </button>
      </div>
    </div>
  )
}
