import { useEffect, useState, type FormEvent } from 'react'
import { Logo } from '../components/Logo'
import { Spinner } from '../components/Spinner'
import { supabase } from '../lib/supabase'
import { errorMessage } from '../lib/format'

const PENDING_KEY = 'rateatay.pendingEmail'
const RESEND_DELAY = 60

export function Login() {
  const [email, setEmail] = useState(() => localStorage.getItem(PENDING_KEY) ?? '')
  const [sent, setSent] = useState(() => Boolean(localStorage.getItem(PENDING_KEY)))
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  async function sendLink(e?: FormEvent) {
    e?.preventDefault()
    const clean = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(clean)) {
      setError('Mets une adresse mail valide.')
      return
    }
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOtp({
      email: clean,
      options: { emailRedirectTo: `${window.location.origin}/`, shouldCreateUser: true },
    })
    setBusy(false)
    if (error) {
      setError(errorMessage(error))
      return
    }
    localStorage.setItem(PENDING_KEY, clean)
    setEmail(clean)
    setSent(true)
    setCooldown(RESEND_DELAY)
  }

  async function verify(e: FormEvent) {
    e.preventDefault()
    const token = code.replace(/\D/g, '')
    if (token.length < 6) {
      setError('Le code fait au moins 6 chiffres.')
      return
    }
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
    setBusy(false)
    if (error) {
      setError(errorMessage(error))
      return
    }
    localStorage.removeItem(PENDING_KEY)
  }

  function changeEmail() {
    localStorage.removeItem(PENDING_KEY)
    setSent(false)
    setCode('')
    setError(null)
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-safe pb-safe">
      <div className="flex flex-1 flex-col justify-center">
        <Logo className="text-[44px] leading-none" />
        <p className="mt-3 text-lg text-muted">Note ton atay, mate celui des potes.</p>

        {!sent ? (
          <form onSubmit={sendLink} className="mt-10 space-y-3">
            <label className="block text-sm font-semibold" htmlFor="email">
              Ton e-mail
            </label>
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              placeholder="toi@exemple.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border border-line bg-surface px-4 py-3.5 text-white placeholder:text-muted focus:border-gold focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-atay py-3.5 font-semibold text-white active:bg-atay-dark disabled:opacity-60"
            >
              {busy ? <Spinner className="h-5 w-5" /> : 'Envoie-moi le lien'}
            </button>
            <p className="text-sm text-muted">Pas de mot de passe : tu reçois un lien et un code par mail.</p>
          </form>
        ) : (
          <form onSubmit={verify} className="mt-10 space-y-3">
            <p className="font-display text-xl">Check tes mails</p>
            <p className="text-muted">
              On a envoyé un lien et un code à <span className="text-white">{email}</span>.
              <br />
              Dans l'app installée sur iPhone, tape plutôt le code ici.
            </p>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Code reçu"
              maxLength={10}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className="w-full rounded-2xl border border-line bg-surface px-4 py-3.5 text-center font-display text-2xl tracking-[0.3em] text-white placeholder:font-sans placeholder:text-base placeholder:tracking-normal placeholder:text-muted focus:border-gold focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-atay py-3.5 font-semibold text-white active:bg-atay-dark disabled:opacity-60"
            >
              {busy ? <Spinner className="h-5 w-5" /> : 'Valider'}
            </button>
            <div className="flex justify-between text-sm">
              <button type="button" onClick={changeEmail} className="text-muted">
                Changer d'e-mail
              </button>
              <button
                type="button"
                onClick={() => void sendLink()}
                disabled={cooldown > 0 || busy}
                className="text-gold disabled:text-muted"
              >
                {cooldown > 0 ? `Renvoyer (${cooldown} s)` : 'Renvoyer le mail'}
              </button>
            </div>
          </form>
        )}

        {error && <p className="mt-4 rounded-2xl border border-gold/40 px-4 py-3 text-sm text-gold">{error}</p>}
      </div>
    </div>
  )
}
