import { createFileRoute } from '@tanstack/react-router'
import QuestionWorkspace from '#/components/QuestionWorkspace'
import { loadWorkspace } from '#/lib/server/actions'
import { validateWorkspaceSearch } from '#/lib/qbank'

export const Route = createFileRoute('/_authenticated/bookmarks')({
  validateSearch: validateWorkspaceSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) =>
    loadWorkspace({
      data: {
        tab: 'bookmarks',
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
  component: BookmarksPage,
})

function BookmarksPage() {
  const data = Route.useLoaderData()
  const search = Route.useSearch()

  return (
    <QuestionWorkspace
      title="Favoritas"
      description="Recorte para questões que você quer rever por densidade, beleza da discussão ou simples insistência."
      pathname="/bookmarks"
      activeTab="bookmarks"
      search={search}
      data={data}
    />
  )
}
