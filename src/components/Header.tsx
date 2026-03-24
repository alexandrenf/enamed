import { Link, useLocation, useRouter } from '@tanstack/react-router'
import { authClient } from '#/lib/auth-client'
import ThemeToggle from './ThemeToggle'

export default function Header() {
  const location = useLocation()
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const isAuthenticated = Boolean(session?.user)

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', match: '/dashboard' },
    { to: '/questions', label: 'QBank', match: '/questions' },
    { to: '/review', label: 'Revisão', match: '/review' },
    { to: '/history', label: 'Histórico', match: '/history' },
    { to: '/bookmarks', label: 'Favoritas', match: '/bookmarks' },
    { to: '/settings', label: 'Ajustes', match: '/settings' },
  ] as const

  async function handleSignOut() {
    await authClient.signOut()
    await router.invalidate()
    await router.navigate({ to: '/login', search: { redirect: undefined } })
  }

  return (
    <header className="site-header px-4">
      <nav className="page-wrap flex flex-wrap items-center gap-x-3 gap-y-3 py-4">
        <h2 className="m-0 flex-shrink-0 text-base font-semibold tracking-tight">
          <Link
            to={isAuthenticated ? '/dashboard' : '/'}
            className="brand-mark"
          >
            <span className="brand-dot" />
            Provas Resi
          </Link>
        </h2>

        <div className="order-3 flex w-full flex-wrap items-center gap-2 md:order-2 md:w-auto">
          {isAuthenticated
            ? navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={
                    location.pathname.startsWith(item.match)
                      ? 'nav-chip nav-chip-active'
                      : 'nav-chip'
                  }
                >
                  {item.label}
                </Link>
              ))
            : (
              <>
                <Link to="/" className="nav-chip nav-chip-active">
                  Visão geral
                </Link>
                <Link
                  to="/login"
                  search={{ redirect: undefined }}
                  className="nav-chip"
                >
                  Entrar
                </Link>
              </>
            )}
        </div>

        <div className="ml-auto flex items-center gap-2 md:gap-3">
          <ThemeToggle />
          {isPending ? (
            <div className="h-10 w-24 animate-pulse rounded-full bg-[rgba(72,74,83,0.08)]" />
          ) : isAuthenticated ? (
            <>
              <div className="hidden min-w-0 text-right sm:block">
                <p className="m-0 text-sm font-semibold text-[var(--ink)]">
                  {session?.user.name ?? session?.user.email}
                </p>
                <p className="m-0 text-xs text-[var(--muted)]">
                  {session?.user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="button-ghost"
              >
                Sair
              </button>
            </>
          ) : (
            <Link
              to="/login"
              search={{ redirect: undefined }}
              className="button-primary"
            >
              Entrar
            </Link>
          )}
        </div>
      </nav>
    </header>
  )
}
