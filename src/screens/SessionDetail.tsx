import { useNavigate, useParams } from 'react-router'
import { IconBack } from '../components/Icons'
import { SessionCard } from '../components/SessionCard'
import { FullScreenSpinner } from '../components/Spinner'
import { useSession } from '../hooks/queries'

export function SessionDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: session, isPending } = useSession(id)

  if (isPending) return <FullScreenSpinner />

  return (
    <div className="mx-auto min-h-dvh max-w-md pt-safe pb-safe">
      <header className="flex h-14 items-center px-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Retour"
          className="grid h-10 w-10 place-items-center"
        >
          <IconBack />
        </button>
        <p className="font-display text-xl">Session</p>
      </header>
      {session ? (
        <SessionCard session={session} />
      ) : (
        <p className="px-6 py-16 text-center text-muted">Cette session n'existe plus.</p>
      )}
    </div>
  )
}
