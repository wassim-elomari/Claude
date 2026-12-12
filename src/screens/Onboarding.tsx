import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Avatar } from '../components/Avatar'
import { Logo } from '../components/Logo'
import { Spinner } from '../components/Spinner'
import { createProfile } from '../lib/api'
import { errorMessage } from '../lib/format'
import { fileToAvatar } from '../lib/image'
import { supabase } from '../lib/supabase'

export const USERNAME_RE = /^[A-Za-z0-9_.]{2,20}$/

/** Création du profil : un pseudo + une photo facultative, rien d'autre */
export function Onboarding() {
  const qc = useQueryClient()
  const [username, setUsername] = useState('')
  const [avatar, setAvatar] = useState<Blob | null>(null)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => () => void (avatarUrl && URL.revokeObjectURL(avatarUrl)), [avatarUrl])

  async function onPick(file: File | undefined) {
    if (!file) return
    try {
      const blob = await fileToAvatar(file)
      setAvatar(blob)
      setAvatarUrl(URL.createObjectURL(blob))
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const name = username.trim()
    if (!USERNAME_RE.test(name)) {
      setError('2 à 20 caractères : lettres, chiffres, point ou _ (pas d’espace).')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await createProfile(name, avatar)
      await qc.invalidateQueries({ queryKey: ['profile'] })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-safe pb-safe">
      <div className="flex h-14 items-center">
        <Logo className="text-xl" />
      </div>
      <form onSubmit={submit} className="flex flex-1 flex-col justify-center gap-6">
        <div>
          <p className="font-display text-3xl leading-tight">Choisis ton blaze</p>
          <p className="mt-2 text-muted">C'est le nom que tes potes verront dans le fil.</p>
        </div>

        <button type="button" onClick={() => fileInput.current?.click()} className="flex items-center gap-4 text-left">
          <Avatar profile={{ username: username || '?', avatar_path: null }} localUrl={avatarUrl} size={72} />
          <span>
            <span className="block font-semibold">{avatarUrl ? 'Changer la photo' : 'Ajouter une photo'}</span>
            <span className="block text-sm text-muted">Facultatif</span>
          </span>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void onPick(e.target.files?.[0])}
        />

        <div>
          <label htmlFor="username" className="text-sm font-semibold">
            Nom d'utilisateur
          </label>
          <input
            id="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={20}
            placeholder="ex : sidi_atay"
            value={username}
            onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))}
            className="mt-2 w-full rounded-2xl border border-line bg-surface px-4 py-3.5 text-white placeholder:text-muted focus:border-gold focus:outline-none"
          />
        </div>

        {error && <p className="rounded-2xl border border-gold/40 px-4 py-3 text-sm text-gold">{error}</p>}

        <button
          type="submit"
          disabled={busy || username.trim().length < 2}
          className="flex w-full items-center justify-center rounded-2xl bg-atay py-3.5 font-semibold text-white active:bg-atay-dark disabled:opacity-50"
        >
          {busy ? <Spinner className="h-5 w-5" /> : "C'est parti, yallah"}
        </button>
        <button type="button" onClick={() => void supabase.auth.signOut()} className="text-sm text-muted">
          Se déconnecter
        </button>
      </form>
    </div>
  )
}
