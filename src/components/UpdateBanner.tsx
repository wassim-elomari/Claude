import { useRegisterSW } from 'virtual:pwa-register/react'

/** Bandeau "nouvelle version dispo" quand l'app a été mise à jour */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // vérifie s'il y a une nouvelle version toutes les heures
      if (registration) setInterval(() => void registration.update(), 60 * 60 * 1000)
    },
  })

  if (!needRefresh) return null
  return (
    <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] z-40 flex justify-center px-4">
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface py-2 pl-4 pr-2 text-sm">
        <span>Nouvelle version dispo</span>
        <button
          type="button"
          onClick={() => void updateServiceWorker(true)}
          className="rounded-full bg-atay px-3 py-1.5 font-semibold text-white"
        >
          Mettre à jour
        </button>
      </div>
    </div>
  )
}
