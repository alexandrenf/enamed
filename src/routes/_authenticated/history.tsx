import { createFileRoute } from '@tanstack/react-router'
import QuestionWorkspace from '#/components/QuestionWorkspace'
import { loadWorkspace } from '#/lib/server/actions'
import { validateWorkspaceSearch } from '#/lib/qbank'

export const Route = createFileRoute('/_authenticated/history')({
  validateSearch: validateWorkspaceSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) =>
    loadWorkspace({
      data: {
        tab: 'history',
        q: deps.q,
        exam: deps.exam,
        year: deps.year,
        area: deps.area,
        status: deps.status,
        tag: deps.tag,
        visual: deps.visual,
        special: deps.special,
      },
    }),
  component: HistoryPage,
})

function HistoryPage() {
  const data = Route.useLoaderData()
  const search = Route.useSearch()

  return (
    <QuestionWorkspace
      title="Histórico de tentativas"
      description="Aqui ficam as questões já tocadas pelo menos uma vez, ordenadas do evento mais recente para o mais antigo."
      pathname="/history"
      activeTab="history"
      search={search}
      data={data}
    />
  )
}
