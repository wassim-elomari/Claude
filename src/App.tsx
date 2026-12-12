import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { MainLayout } from './components/MainLayout'
import { FullScreenSpinner } from './components/Spinner'
import { useAuth } from './hooks/useAuth'
import { useMyProfile } from './hooks/queries'
import { isConfigured } from './lib/supabase'
import { errorMessage } from './lib/format'
import { ConfigMissing } from './screens/ConfigMissing'
import { EditSession } from './screens/EditSession'
import { Feed } from './screens/Feed'
import { Login } from './screens/Login'
import { NewKas } from './screens/NewKas'
import { Onboarding } from './screens/Onboarding'
import { Profile } from './screens/Profile'
import { Ranking } from './screens/Ranking'
import { SessionDetail } from './screens/SessionDetail'

/** Remonte en haut de la page à chaque changement d'écran */
function ScrollToTop() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname, search])
  return null
}

export function App() {
  const { session, loading } = useAuth()
  const profile = useMyProfile()

  if (!isConfigured) return <ConfigMissing />
  if (loading) return <FullScreenSpinner />
  if (!session) return <Login />
  if (profile.isPending) return <FullScreenSpinner />
  if (profile.isError) {
    return (
      <div className="grid min-h-dvh place-items-center px-8 text-center">
        <div>
          <p className="text-muted">{errorMessage(profile.error)}</p>
          <button
            type="button"
            onClick={() => void profile.refetch()}
            className="mt-4 rounded-full bg-surface px-5 py-2 font-semibold"
          >
            Réessayer
          </button>
        </div>
      </div>
    )
  }
  if (!profile.data) return <Onboarding />

  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<Feed />} />
          <Route path="classement" element={<Ranking />} />
        </Route>
        <Route path="moi" element={<Profile />} />
        <Route path="nouveau" element={<NewKas />} />
        <Route path="session/:id" element={<SessionDetail />} />
        <Route path="session/:id/modifier" element={<EditSession />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
