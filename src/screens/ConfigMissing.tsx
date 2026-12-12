import { Logo } from '../components/Logo'

export function ConfigMissing() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6 pt-safe pb-safe">
      <Logo className="text-4xl" />
      <p className="font-display text-xl">Config manquante</p>
      <p className="text-muted">
        Ajoute les variables <code className="text-gold">VITE_SUPABASE_URL</code> et{' '}
        <code className="text-gold">VITE_SUPABASE_ANON_KEY</code> dans Vercel (Settings → Environment Variables), puis
        redéploie. Tout est expliqué dans le README.
      </p>
    </div>
  )
}
