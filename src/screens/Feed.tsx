import { useEffect, useRef } from 'react'
import { InstallHint } from '../components/InstallHint'
import { SessionCard } from '../components/SessionCard'
import { Spinner } from '../components/Spinner'
import { useFeed } from '../hooks/queries'
import { errorMessage } from '../lib/format'

export function Feed() {
  const { data, isPending, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useFeed()
  const sentinel = useRef<HTMLDivElement>(null)

  // charge la suite quand on arrive en bas
  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) void fetchNextPage()
      },
      { rootMargin: '600px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const sessions = data?.pages.flat() ?? []

  return (
    <div>
      <InstallHint />
      {isPending && (
        <div className="grid place-items-center py-20">
          <Spinner />
        </div>
      )}
      {isError && (
        <div className="px-6 py-16 text-center">
          <p className="text-muted">{errorMessage(error)}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 rounded-full bg-surface px-5 py-2 font-semibold"
          >
            Réessayer
          </button>
        </div>
      )}
      {!isPending && !isError && sessions.length === 0 && (
        <div className="px-8 py-20 text-center">
          <p className="font-display text-2xl">Walou pour l'instant</p>
          <p className="mt-2 text-muted">Personne n'a encore posté son atay. Sois le premier, yallah !</p>
        </div>
      )}
      {sessions.map((s) => (
        <SessionCard key={s.id} session={s} />
      ))}
      <div ref={sentinel} />
      {isFetchingNextPage && (
        <div className="grid place-items-center py-6">
          <Spinner />
        </div>
      )}
      {!hasNextPage && sessions.length > 3 && (
        <p className="py-6 text-center text-sm text-muted">C'est tout pour l'instant.</p>
      )}
    </div>
  )
}
