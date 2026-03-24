import { createFileRoute } from '@tanstack/react-router'
import QuestionWorkspace from '#/components/QuestionWorkspace'
import { loadWorkspace } from '#/lib/server/actions'
import { validateWorkspaceSearch } from '#/lib/qbank'

export const Route = createFileRoute('/_authenticated/review')({
  validateSearch: validateWorkspaceSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) =>
    loadWorkspace({
      data: {
        tab: 'review',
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
  component: ReviewPage,
})

function ReviewPage() {
  const data = Route.useLoaderData()
  const search = Route.useSearch()

  return (
    <QuestionWorkspace
      title="Faixa de revisão"
      description="Entram aqui erros, revelações e itens marcados como dúvida. É a fila mais valiosa do sistema."
      pathname="/review"
      activeTab="review"
      search={search}
      data={data}
    />
  )
}
