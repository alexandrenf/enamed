import { Link, createFileRoute } from '@tanstack/react-router'
import {
  Archive,
  ArrowRight,
  Bookmark,
  Inbox,
  type LucideIcon,
  NotepadTextDashed,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react'
import { loadDashboard } from '#/lib/server/actions'
import { formatDateTime } from '#/lib/qbank'

export const Route = createFileRoute('/_authenticated/dashboard')({
  loader: async () => loadDashboard(),
  component: DashboardPage,
})

function DashboardPage() {
  const data = Route.useLoaderData()
  const countCards: Array<{ label: string; value: number; Icon: LucideIcon }> = [
    { label: 'Novas', value: data.counts.newQuestions, Icon: NotepadTextDashed },
    { label: 'Revisão', value: data.counts.review, Icon: ShieldAlert },
    { label: 'Inbox', value: data.counts.inbox, Icon: Inbox },
    { label: 'Limpas', value: data.counts.cleared, Icon: Archive },
    { label: 'Favoritas', value: data.counts.bookmarked, Icon: Bookmark },
    { label: 'Respondidas', value: data.counts.answered, Icon: Stethoscope },
  ]

  return (
    <section className="workspace-stack">
      <article className="panel workspace-header p-6 sm:p-8">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1 className="section-title">Onde vale atacar hoje</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--muted)] sm:text-base">
            A tela já prioriza o que está novo, o que merece revisão e as áreas
            que mais derrubaram sua acurácia recente.
          </p>
        </div>

        <div className="workspace-metrics">
          <article className="metric-card">
            <span className="metric-value">{data.counts.review}</span>
            <span className="metric-label">na revisão</span>
          </article>
          <article className="metric-card">
            <span className="metric-value">{data.counts.inbox}</span>
            <span className="metric-label">no inbox</span>
          </article>
          <article className="metric-card">
            <span className="metric-value">{data.counts.newQuestions}</span>
            <span className="metric-label">ainda novas</span>
          </article>
        </div>
      </article>

      <div className="dashboard-count-grid">
        {countCards.map(({ label, value, Icon }) => (
          <article key={label} className="panel p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--muted)]">
                {label}
              </span>
              <Icon className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <p className="mt-3 text-4xl font-extrabold tracking-tight text-[var(--ink)]">
              {value}
            </p>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <article className="panel p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="eyebrow">Retomar estudo</p>
              <h2 className="text-2xl font-semibold text-[var(--ink)]">
                Próximo melhor ponto de entrada
              </h2>
            </div>
            {data.resumeQuestionId ? (
              <Link
                to="/questions/$questionId"
                params={{ questionId: data.resumeQuestionId }}
                className="button-primary"
              >
                Voltar para a fila
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <a href="/questions" className="button-secondary">
                Explorar banco
              </a>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <span className="status-pill">
              {data.visualLaneCount} com imagem
            </span>
            <span className="status-pill">
              {data.specialLaneCount} anuladas ou excluídas
            </span>
          </div>
        </article>

        <article className="panel p-6">
          <p className="eyebrow">Fraquezas por área</p>
          <h2 className="text-2xl font-semibold text-[var(--ink)]">
            Onde a precisão ainda está abaixo
          </h2>
          <div className="mt-5 space-y-3">
            {data.weakAreas.length ? (
              data.weakAreas.map((area) => (
                <div key={area.topicKey} className="list-row">
                  <div>
                    <p className="m-0 font-semibold text-[var(--ink)]">
                      {area.topicKey}
                    </p>
                    <p className="m-0 text-sm text-[var(--muted)]">
                      {area.correct} acertos · {area.incorrect} erros
                    </p>
                  </div>
                  <strong className="text-[var(--accent)]">
                    {(area.accuracy * 100).toFixed(0)}%
                  </strong>
                </div>
              ))
            ) : (
              <p className="text-sm text-[var(--muted)]">
                Ainda não há tentativas suficientes para montar um mapa de
                fraquezas.
              </p>
            )}
          </div>
        </article>

        <article className="panel p-6">
          <p className="eyebrow">Tags fracas</p>
          <h2 className="text-2xl font-semibold text-[var(--ink)]">
            Subtemas que merecem repetição
          </h2>
          <div className="mt-5 flex flex-wrap gap-2">
            {data.weakTags.length ? (
              data.weakTags.map((tag) => (
                <span key={tag.topicKey} className="tag-pill">
                  #{tag.topicKey} · {(tag.accuracy * 100).toFixed(0)}%
                </span>
              ))
            ) : (
              <p className="text-sm text-[var(--muted)]">
                As tags aparecem aqui depois que você acumula mais de uma
                tentativa no tema.
              </p>
            )}
          </div>
        </article>

        <article className="panel p-6">
          <p className="eyebrow">Erros recentes</p>
          <h2 className="text-2xl font-semibold text-[var(--ink)]">
            Questões que ainda estão quentes
          </h2>
          <div className="mt-5 space-y-3">
            {data.recentMistakes.length ? (
              data.recentMistakes.map((item) => (
                <Link
                  key={item.questionId}
                  to="/questions/$questionId"
                  params={{ questionId: item.questionId }}
                  className="list-row list-row-link"
                >
                  <div>
                    <p className="m-0 font-semibold text-[var(--ink)]">
                      {item.area} · {item.year} · Q{item.number}
                    </p>
                    <p className="m-0 mt-1 text-sm leading-6 text-[var(--muted)]">
                      {item.stemPreview}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--muted)]">
                    {formatDateTime(item.lastAnsweredAt)}
                  </span>
                </Link>
              ))
            ) : (
              <p className="text-sm text-[var(--muted)]">
                Ainda não há erros recentes para destacar.
              </p>
            )}
          </div>
        </article>
      </div>
    </section>
  )
}
