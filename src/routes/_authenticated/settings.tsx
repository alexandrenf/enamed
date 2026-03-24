import { createFileRoute } from '@tanstack/react-router'
import {
  Settings2,
  TimerReset,
  NotebookPen,
  Radar,
  type LucideIcon,
} from 'lucide-react'
import { loadSettings } from '#/lib/server/actions'

export const Route = createFileRoute('/_authenticated/settings')({
  loader: async () => loadSettings(),
  component: SettingsPage,
})

function SettingsPage() {
  const data = Route.useLoaderData()
  const stats: Array<{ label: string; value: number; Icon: LucideIcon }> = [
    { label: 'Questões vistas', value: data.counts.viewed, Icon: Settings2 },
    { label: 'Questões respondidas', value: data.counts.answered, Icon: Radar },
    { label: 'Favoritas', value: data.counts.bookmarked, Icon: NotebookPen },
    { label: 'Tentativas', value: data.counts.attempts, Icon: TimerReset },
  ]

  return (
    <section className="workspace-stack">
      <article className="panel workspace-header p-6 sm:p-8">
        <div>
          <p className="eyebrow">Ajustes</p>
          <h1 className="section-title">Estado da sua conta e do estudo</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--muted)] sm:text-base">
            Esta tela resume o que já foi persistido para o usuário autenticado
            e deixa explícito o que ainda está fora do escopo da v1.
          </p>
        </div>
      </article>

      <div className="dashboard-count-grid">
        {stats.map(({ label, value, Icon }) => (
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

      <article className="panel p-6">
        <p className="eyebrow">Usuário atual</p>
        <h2 className="text-2xl font-semibold text-[var(--ink)]">
          {data.user.name}
        </h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{data.user.email}</p>
      </article>

      <article className="panel p-6">
        <p className="eyebrow">Fora do escopo por enquanto</p>
        <div className="mt-4 space-y-3 text-sm leading-7 text-[var(--muted)]">
          <p>Modo cronometrado de prova completa.</p>
          <p>Anotações pessoais por questão.</p>
          <p>Agendamento real de spaced repetition.</p>
        </div>
      </article>
    </section>
  )
}
