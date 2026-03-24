import { BookOpen, Image as ImageIcon, ShieldAlert } from 'lucide-react'
import type {
  WorkspaceData,
  WorkspaceSearch,
  WorkspaceTab,
} from '#/lib/qbank'
import { buildWorkspaceHref, workspaceTabs } from '#/lib/qbank'
import QuestionCard from './QuestionCard'
import WorkspaceFilters from './WorkspaceFilters'

function tabHref(tab: WorkspaceTab, search: WorkspaceSearch) {
  const nextSearch = { ...search }
  delete nextSearch.tab

  if (tab === 'review') {
    return buildWorkspaceHref('/review', nextSearch)
  }
  if (tab === 'history') {
    return buildWorkspaceHref('/history', nextSearch)
  }
  if (tab === 'bookmarks') {
    return buildWorkspaceHref('/bookmarks', nextSearch)
  }
  if (tab === 'all') {
    return buildWorkspaceHref('/questions', nextSearch)
  }
  return buildWorkspaceHref('/questions', { ...nextSearch, tab })
}

export default function QuestionWorkspace(props: {
  title: string
  description: string
  pathname: string
  activeTab: WorkspaceTab
  search: WorkspaceSearch
  data: WorkspaceData
}) {
  const visualCount = props.data.items.filter(
    (item) => item.visualCue || item.hasAssets,
  ).length
  const specialCount = props.data.items.filter(
    (item) => item.status !== 'official',
  ).length

  return (
    <section className="workspace-stack">
      <article className="panel workspace-header p-6 sm:p-8">
        <div>
          <p className="eyebrow">QBank</p>
          <h1 className="section-title">{props.title}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--muted)] sm:text-base">
            {props.description}
          </p>
        </div>

        <div className="workspace-metrics">
          <article className="metric-card">
            <span className="metric-value">{props.data.totals.totalItems}</span>
            <span className="metric-label">itens na faixa atual</span>
          </article>
          <article className="metric-card">
            <span className="metric-value">{visualCount}</span>
            <span className="metric-label">com pista visual</span>
          </article>
          <article className="metric-card">
            <span className="metric-value">{specialCount}</span>
            <span className="metric-label">anuladas ou excluídas</span>
          </article>
        </div>
      </article>

      <nav className="tab-strip" aria-label="Faixas de estudo">
        {workspaceTabs.map((tab) => (
          <a
            key={tab.key}
            href={tabHref(tab.key, props.search)}
            className={
              props.activeTab === tab.key
                ? 'tab-link tab-link-active'
                : 'tab-link'
            }
          >
            {tab.label}
          </a>
        ))}
      </nav>

      <WorkspaceFilters
        pathname={props.pathname}
        activeTab={props.activeTab}
        search={props.search}
        filterOptions={props.data.filterOptions}
      />

      <div className="workspace-inline-metrics">
        <div className="status-pill">
          <BookOpen className="h-4 w-4" />
          {props.data.totals.totalQuestions} questões no banco
        </div>
        <div className="status-pill">
          <ImageIcon className="h-4 w-4" />
          {visualCount} visuais nesta visão
        </div>
        <div className="status-pill">
          <ShieldAlert className="h-4 w-4" />
          {specialCount} especiais nesta visão
        </div>
      </div>

      {props.data.items.length ? (
        <div className="question-list">
          {props.data.items.map((item) => (
            <QuestionCard key={item.questionId} item={item} />
          ))}
        </div>
      ) : (
        <article className="panel empty-state p-8">
          <p className="eyebrow">Sem resultado</p>
          <h2 className="text-2xl font-semibold text-[var(--ink)]">
            Nenhuma questão bateu com esse recorte.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted)]">
            Tente aliviar os filtros ou mudar de faixa. O backend continua
            buscando no estado persistido do usuário, então a lista já está
            refletindo histórico, clear, favoritos e revisão.
          </p>
        </article>
      )}
    </section>
  )
}
