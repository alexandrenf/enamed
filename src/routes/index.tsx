import { Link, createFileRoute } from '@tanstack/react-router'
import { getOptionalViewer } from '#/lib/server/actions'

export const Route = createFileRoute('/')({
  loader: async () => ({
    viewer: await getOptionalViewer(),
  }),
  component: App,
})

function App() {
  const { viewer } = Route.useLoaderData()

  return (
    <main className="page-wrap px-4 pb-16 pt-10">
      <section className="hero-panel rise-in">
        <div className="hero-copy">
          <p className="eyebrow">QBank para residência médica</p>
          <h1 className="hero-title">
            Um fluxo de estudo mais próximo da rotina real de revisão.
          </h1>
          <p className="hero-text">
            Provas Resi troca o viewer estático por uma mesa de estudo com
            histórico, inbox, revisão, arquivamento manual e leitura rápida das
            suas fraquezas por área e tag.
          </p>
          <div className="hero-actions">
            {viewer ? (
              <Link to="/dashboard" className="button-primary">
                Abrir dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                search={{ redirect: undefined }}
                className="button-primary"
              >
                Entrar com Google
              </Link>
            )}
            <a href="#funcionalidades" className="button-secondary">
              Ver funcionalidades
            </a>
          </div>
        </div>
        <div className="hero-side">
          <div className="metric-tower">
            {[
              ['400', 'questões normalizadas'],
              ['4', 'provas importadas'],
              ['9', 'imagens em storage do Convex'],
              ['3', 'filas de estudo: revisão, inbox e limpas'],
            ].map(([value, label]) => (
              <article key={label} className="metric-card">
                <span className="metric-value">{value}</span>
                <span className="metric-label">{label}</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        id="funcionalidades"
        className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]"
      >
        <article className="panel p-6 sm:p-8">
          <p className="eyebrow">Fluxo v1</p>
          <h2 className="section-title">O que já entra no novo workspace</h2>
          <div className="feature-grid mt-6">
            {[
              [
                'Histórico de respostas',
                'Cada tentativa vira evento e alimenta o estado atual da questão.',
              ],
              [
                'Clear tipo inbox',
                'Questões podem ser limpadas sem apagar tentativas nem sair do histórico.',
              ],
              [
                'Fraquezas por área e tag',
                'O dashboard materializa onde você mais erra e onde vale insistir.',
              ],
              [
                'Faixas especiais',
                'Filtros rápidos para questões com imagem, anuladas ou excluídas.',
              ],
            ].map(([title, text]) => (
              <article key={title} className="feature-card">
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </article>

        <article className="panel panel-dark p-6 sm:p-8">
          <p className="eyebrow eyebrow-dark">Roadmap imediato</p>
          <h2 className="section-title text-[var(--paper)]">
            A base está preparada para virar um coach de fraquezas.
          </h2>
          <div className="mt-6 space-y-4 text-sm leading-7 text-[rgba(245,238,223,0.82)]">
            <p>
              O ETL continua em Python, o runtime muda para Convex e a autenticação
              passa para Better Auth com Google OAuth.
            </p>
            <p>
              Isso deixa o app pronto para evoluir depois para modo simulado,
              notas pessoais e repetição espaçada, sem reabrir a camada de dados.
            </p>
          </div>
        </article>
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        {[
          [
            'Inbox clínico',
            'Acertou mas ainda não limpou? A questão continua acessível para passagem rápida.',
          ],
          [
            'Revisão forçada',
            'Errou, marcou dúvida ou revelou? A questão volta para a faixa que pede nova passada.',
          ],
          [
            'Arquivamento consciente',
            'Limpou manualmente? Ela sai da frente sem sumir do histórico nem das métricas.',
          ],
        ].map(([title, desc], index) => (
          <article
            key={title}
            className="panel rise-in p-5"
            style={{ animationDelay: `${index * 90 + 120}ms` }}
          >
            <h2 className="text-lg font-semibold text-[var(--ink)]">{title}</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">{desc}</p>
          </article>
        ))}
      </section>
    </main>
  )
}
