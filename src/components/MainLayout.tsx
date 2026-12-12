import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useMyProfile, useOpenSession } from '../hooks/queries'
import { madeByLine, ordinalKas, teaLabel, timeAgo } from '../lib/format'
import { Avatar } from './Avatar'
import { CaptureButton } from './CaptureButton'
import { Logo } from './Logo'
import { Sheet, SheetButton } from './Sheet'

function Tab({ to, children }: { to: string; children: string }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        `px-3 py-1.5 text-[15px] font-semibold transition-colors ${isActive ? 'text-white' : 'text-muted'}`
      }
    >
      {({ isActive }) => (
        <span className="relative">
          {children}
          {isActive && <span className="absolute -bottom-1.5 left-0 right-0 mx-auto h-0.5 w-5 rounded-full bg-white" />}
        </span>
      )}
    </NavLink>
  )
}

/** En-tête (logo + onglets Fil / Classement + avatar) et bouton de capture */
export function MainLayout() {
  const { data: profile } = useMyProfile()
  const { data: openSession } = useOpenSession()
  const navigate = useNavigate()
  const [chooserOpen, setChooserOpen] = useState(false)

  function onCapture() {
    if (openSession) setChooserOpen(true)
    else navigate('/nouveau')
  }

  return (
    <div className="mx-auto min-h-dvh max-w-md">
      <header className="sticky top-0 z-30 bg-ink pt-safe">
        <div className="relative flex h-12 items-center justify-center px-4">
          <Logo className="text-[22px]" />
          <Link to="/moi" aria-label="Mon profil" className="absolute right-4">
            <Avatar profile={profile} size={32} />
          </Link>
        </div>
        <nav className="flex justify-center gap-2 pb-2.5">
          <Tab to="/">Fil</Tab>
          <Tab to="/classement">Classement</Tab>
        </nav>
      </header>

      <main className="pb-[calc(env(safe-area-inset-bottom)+7rem)] pt-2">
        <Outlet />
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <div className="pointer-events-auto">
          <CaptureButton onClick={onCapture} label="Poster un kas" />
        </div>
      </div>

      <Sheet open={chooserOpen} onClose={() => setChooserOpen(false)}>
        {openSession && (
          <SheetButton tone="primary" onClick={() => navigate(`/nouveau?session=${openSession.id}`)}>
            <span className="block">Continuer ta session : {ordinalKas(openSession.kas.length + 1)}</span>
            <span className="block text-sm font-normal text-white/80">
              {[teaLabel(openSession), madeByLine(openSession), timeAgo(openSession.created_at)]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </SheetButton>
        )}
        <SheetButton onClick={() => navigate('/nouveau')}>Nouvelle session</SheetButton>
        <SheetButton tone="muted" onClick={() => setChooserOpen(false)}>
          Annuler
        </SheetButton>
      </Sheet>
    </div>
  )
}
