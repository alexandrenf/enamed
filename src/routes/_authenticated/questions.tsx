import { createFileRoute } from '@tanstack/react-router'
import QuestionWorkspace from '#/components/QuestionWorkspace'
import {
  loadWorkspace,
} from '#/lib/server/actions'
import { validateWorkspaceSearch } from '#/lib/qbank'

export const Route = createFileRoute('/_authenticated/questions')({
  validateSearch: validateWorkspaceSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) =>
    loadWorkspace({
      data: {
        tab: deps.tab ?? 'all',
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
  component: QuestionsPage,
})

function QuestionsPage() {
  const data = Route.useLoaderData()
  const search = Route.useSearch()
  const activeTab = search.tab ?? 'all'

  return (
    <QuestionWorkspace
      title={activeTab === 'inbox' ? 'Inbox de questões' : activeTab === 'cleared' ? 'Questões limpas' : 'Banco completo'}
      description={
        activeTab === 'inbox'
          ? 'Questões que você já acertou, mas ainda não arquivou. Boa faixa para passada leve e confirmação.'
          : activeTab === 'cleared'
            ? 'Questões arquivadas manualmente. O histórico continua preservado, mas elas saem da linha de frente.'
            : 'Vista geral do banco com filtros por prova, ano, área, status, tag e pistas visuais.'
      }
      pathname="/questions"
      activeTab={activeTab}
      search={search}
      data={data}
    />
  )
}
