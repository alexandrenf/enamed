import { redirect, createFileRoute } from '@tanstack/react-router'
import { ChevronRight, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { authClient } from '#/lib/auth-client'
import { getOptionalViewer } from '#/lib/server/actions'

function readRedirect(value: unknown) {
  return typeof value === 'string' && value.startsWith('/') ? value : undefined
}

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: readRedirect(search.redirect),
  }),
  beforeLoad: async ({ search }) => {
    const viewer = await getOptionalViewer()
    if (viewer) {
      throw redirect({ href: search.redirect ?? '/dashboard' })
    }
  },
  component: LoginPage,
})

function LoginPage() {
  const search = Route.useSearch()
  const { isPending } = authClient.useSession()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleGoogleLogin() {
    setError(null)
    setIsSubmitting(true)

    const result = await authClient.signIn.social({
      provider: 'google',
      callbackURL: search.redirect ?? '/dashboard',
    })

    if (result.error) {
      setError(result.error.message || 'Falha ao iniciar o login com Google.')
      setIsSubmitting(false)
    }
  }

  return (
    <main className="page-wrap px-4 pb-16 pt-10">
      <section className="login-grid">
        <article className="panel p-6 sm:p-8">
          <p className="eyebrow">Área de membros</p>
          <h1 className="hero-title text-[clamp(2.2rem,5vw,4.4rem)]">
            Entre para abrir o novo workspace da qbank.
          </h1>
          <p className="hero-text max-w-2xl">
            O acesso público fica só nesta porta. O resto do produto roda como
            ambiente autenticado, com estado por usuário, histórico de resposta,
            filas persistidas e dashboard de pontos fracos.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              className="button-primary"
              onClick={handleGoogleLogin}
              disabled={isSubmitting || isPending}
            >
              <LockKeyhole className="h-4 w-4" />
              {isSubmitting || isPending
                ? 'Abrindo autenticação...'
                : 'Entrar com Google'}
            </button>
          </div>

          {error ? (
            <p className="mt-4 rounded-2xl border border-[rgba(163,74,81,0.22)] bg-[rgba(163,74,81,0.1)] px-4 py-3 text-sm text-[var(--rose)]">
              {error}
            </p>
          ) : null}
        </article>

        <article className="panel panel-dark p-6 sm:p-8">
          <p className="eyebrow eyebrow-dark">V1 incluído</p>
          <div className="space-y-4 text-sm leading-7 text-[rgba(245,238,223,0.82)]">
            {[
              'Dashboard com novas, review, inbox, limpas e favoritas.',
              'Busca com filtros por prova, ano, área, tag, status e pista visual.',
              'Histórico reverso de tentativas e controles de clear, flag e bookmark.',
              'Estrutura pronta para modo simulado e repetição espaçada depois.',
            ].map((item) => (
              <div key={item} className="flex gap-3">
                <ChevronRight className="mt-1 h-4 w-4 flex-none text-[var(--accent-strong)]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </article>
      </section>
    </main>
  )
}
