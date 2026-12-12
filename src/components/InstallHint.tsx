import { useEffect, useState } from 'react'
import { IconClose, IconShare } from './Icons'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'rateatay.installHintDismissed'

// Chrome Android envoie l'événement d'installation une seule fois, parfois avant
// que le fil soit affiché : on le garde de côté dès le chargement de l'app.
let deferredPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<(e: BeforeInstallPromptEvent | null) => void>()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e as BeforeInstallPromptEvent
    listeners.forEach((l) => l(deferredPrompt))
  })
}

export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIOS(): boolean {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

/** Petit encart "ajoute l'app à ton écran d'accueil" (caché une fois installée) */
export function InstallHint() {
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === '1')
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(deferredPrompt)

  useEffect(() => {
    listeners.add(setPromptEvent)
    return () => void listeners.delete(setPromptEvent)
  }, [])

  if (dismissed || isStandalone()) return null
  const ios = isIOS()
  if (!ios && !promptEvent) return null

  const close = () => {
    localStorage.setItem(DISMISS_KEY, '1')
    setDismissed(true)
  }

  return (
    <div className="mx-3 mb-4 flex items-start gap-3 rounded-2xl border border-line bg-surface p-3">
      <div className="flex-1 text-sm">
        <p className="font-semibold">Installe RateAtay sur ton téléphone</p>
        {ios ? (
          <p className="mt-1 text-muted">
            Dans Safari, touche <IconShare className="inline -mt-1" width={16} height={16} /> Partager, puis « Sur
            l'écran d'accueil ».
          </p>
        ) : (
          <button
            type="button"
            className="mt-2 rounded-full bg-atay px-4 py-1.5 font-semibold text-white"
            onClick={async () => {
              await promptEvent?.prompt()
              deferredPrompt = null
              setPromptEvent(null)
            }}
          >
            Installer
          </button>
        )}
      </div>
      <button type="button" onClick={close} aria-label="Fermer" className="text-muted">
        <IconClose width={18} height={18} />
      </button>
    </div>
  )
}
