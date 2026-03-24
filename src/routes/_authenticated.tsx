import {
  Outlet,
  createFileRoute,
  redirect,
} from '@tanstack/react-router'
import { ensureViewerProfile, getOptionalViewer } from '#/lib/server/actions'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ location }) => {
    const viewer = await getOptionalViewer()
    if (!viewer) {
      throw redirect({
        to: '/login',
        search: { redirect: location.href },
        replace: true,
      })
    }
  },
  loader: async () => {
    await ensureViewerProfile()
    return {
      viewer: await getOptionalViewer(),
    }
  },
  component: AuthenticatedLayout,
})

function AuthenticatedLayout() {
  const { viewer } = Route.useLoaderData()
  const firstName = viewer?.name?.split(' ')[0] ?? 'membro'

  return (
    <main className="page-wrap px-4 pb-16 pt-8">
      <section className="panel mb-6 p-5 sm:p-6">
        <p className="eyebrow">Workspace autenticado</p>
        <h1 className="mt-2 text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
          Olá, {firstName}. Sua qbank agora tem estado persistido por usuário.
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--muted)]">
          O conteúdo vem do seed exportado em Python, a leitura e escrita rodam
          em Convex, e o estudo fica estruturado em histórico, inbox, revisão,
          limpas e favoritas.
        </p>
      </section>
      <Outlet />
    </main>
  )
}
