import type { FormEvent } from 'react'
import { Filter, Search, X } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import type {
  FilterOptions,
  WorkspaceSearch,
  WorkspaceTab,
} from '#/lib/qbank'
import { buildWorkspaceHref } from '#/lib/qbank'

function readString(formData: FormData, key: string) {
  const value = formData.get(key)
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function readNumber(formData: FormData, key: string) {
  const value = readString(formData, key)
  if (!value) {
    return undefined
  }
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) ? parsed : undefined
}

export default function WorkspaceFilters(props: {
  pathname: string
  activeTab: WorkspaceTab
  search: WorkspaceSearch
  filterOptions: FilterOptions
}) {
  const navigate = useNavigate()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const nextSearch: WorkspaceSearch = {
      tab: props.activeTab === 'all' ? undefined : props.activeTab,
      q: readString(formData, 'q'),
      exam: readString(formData, 'exam'),
      year: readNumber(formData, 'year'),
      area: readString(formData, 'area'),
      status: readString(formData, 'status'),
      tag: readString(formData, 'tag'),
      visual: formData.get('visual') === '1',
      special: formData.get('special') === '1',
    }

    void navigate({
      href: buildWorkspaceHref(props.pathname, nextSearch),
    })
  }

  function handleReset() {
    const nextSearch: WorkspaceSearch =
      props.activeTab === 'all' ? {} : { tab: props.activeTab }
    void navigate({
      href: buildWorkspaceHref(props.pathname, nextSearch),
    })
  }

  return (
    <form className="panel filter-panel p-4" onSubmit={handleSubmit}>
      <div className="filter-header">
        <div>
          <p className="eyebrow">Filtro rápido</p>
          <h2 className="text-xl font-semibold text-[var(--ink)]">
            Ajuste a fila sem sair da rota atual
          </h2>
        </div>
      </div>

      <div className="filter-grid">
        <label className="field-shell field-search">
          <span className="field-label">Busca</span>
          <div className="field-input-row">
            <Search className="h-4 w-4 text-[var(--muted)]" />
            <input
              name="q"
              type="search"
              placeholder="ex.: cardiologia, insuficiencia, imagem"
              defaultValue={props.search.q}
            />
          </div>
        </label>

        <label className="field-shell">
          <span className="field-label">Prova</span>
          <select name="exam" defaultValue={props.search.exam ?? ''}>
            <option value="">Todas</option>
            {props.filterOptions.exams.map((exam) => (
              <option key={exam.slug} value={exam.slug}>
                {exam.year} · {exam.title}
              </option>
            ))}
          </select>
        </label>

        <label className="field-shell">
          <span className="field-label">Ano</span>
          <select name="year" defaultValue={props.search.year ? String(props.search.year) : ''}>
            <option value="">Todos</option>
            {props.filterOptions.years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>

        <label className="field-shell">
          <span className="field-label">Área</span>
          <select name="area" defaultValue={props.search.area ?? ''}>
            <option value="">Todas</option>
            {props.filterOptions.areas.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
        </label>

        <label className="field-shell">
          <span className="field-label">Status</span>
          <select name="status" defaultValue={props.search.status ?? ''}>
            <option value="">Todos</option>
            {props.filterOptions.statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>

        <label className="field-shell">
          <span className="field-label">Tag</span>
          <select name="tag" defaultValue={props.search.tag ?? ''}>
            <option value="">Todas</option>
            {props.filterOptions.tags.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="filter-actions">
        <label className="toggle-shell">
          <input
            name="visual"
            type="checkbox"
            value="1"
            defaultChecked={props.search.visual}
          />
          <span>
            <Filter className="h-4 w-4" />
            Só questões com imagem
          </span>
        </label>

        <label className="toggle-shell">
          <input
            name="special"
            type="checkbox"
            value="1"
            defaultChecked={props.search.special}
          />
          <span>
            <Filter className="h-4 w-4" />
            Só anuladas ou excluídas
          </span>
        </label>

        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" onClick={handleReset} className="button-ghost">
            <X className="h-4 w-4" />
            Limpar
          </button>
          <button type="submit" className="button-primary">
            Aplicar filtros
          </button>
        </div>
      </div>
    </form>
  )
}
