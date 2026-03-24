export type WorkspaceTab =
  | 'all'
  | 'inbox'
  | 'review'
  | 'history'
  | 'cleared'
  | 'bookmarks'

export type WorkspaceSearch = {
  tab?: WorkspaceTab
  q?: string
  exam?: string
  year?: number
  area?: string
  status?: string
  tag?: string
  visual?: boolean
  special?: boolean
}

export type FilterOptions = {
  exams: Array<{ slug: string; year: number; title: string }>
  years: number[]
  areas: string[]
  statuses: string[]
  tags: string[]
}

export type QuestionCardData = {
  questionId: string
  examSlug: string
  year: number
  number: number
  area: string
  status: string
  tags: string[]
  stemPreview: string
  visualCue: boolean
  hasAssets: boolean
  queueBucket: 'review' | 'inbox' | 'cleared' | null
  isBookmarked: boolean
  isFlagged: boolean
  isCleared: boolean
  attemptsCount: number
  lastResult: 'correct' | 'incorrect' | 'revealed' | null
  lastAnsweredAt: number
}

export type WorkspaceData = {
  filterOptions: FilterOptions
  items: QuestionCardData[]
  totals: {
    totalQuestions: number
    totalItems: number
  }
}

export type DashboardData = {
  counts: {
    newQuestions: number
    review: number
    inbox: number
    cleared: number
    bookmarked: number
    answered: number
  }
  weakAreas: Array<{
    topicKey: string
    attempts: number
    correct: number
    incorrect: number
    accuracy: number
  }>
  weakTags: Array<{
    topicKey: string
    attempts: number
    accuracy: number
  }>
  recentMistakes: Array<{
    questionId: string
    examSlug: string
    year: number
    number: number
    area: string
    stemPreview: string
    lastAnsweredAt: number
  }>
  resumeQuestionId: string | null
  specialLaneCount: number
  visualLaneCount: number
}

export type QuestionDetailData = {
  question: {
    questionId: string
    examSlug: string
    year: number
    number: number
    area: string
    subthemes: string[]
    tags: string[]
    status: string
    stem: string
    choices: Array<{ label: string; text: string }>
    officialAnswer: string | null
    likelyAnswers: string[]
    officialNote: string | null
    inferredNote: string | null
    startPage: number | null
    endPage: number | null
    visualCue: boolean
    assets: Array<{
      assetType: string
      relativePath: string
      contentType: string
      storageId: string | null
      url: string | null
    }>
  }
  state: {
    queueBucket: 'review' | 'inbox' | 'cleared'
    isBookmarked: boolean
    isFlagged: boolean
    isCleared: boolean
    wasUnsure: boolean
    attemptsCount: number
    lastResult: 'correct' | 'incorrect' | 'revealed' | null
    lastSelectedChoice: string | null
    lastAnsweredAt: number
  } | null
  attempts: Array<{
    attemptId: string
    selectedChoice: string | null
    validAnswers: string[]
    result: 'correct' | 'incorrect' | 'revealed'
    revealedAnswer: boolean
    wasUnsure: boolean
    answeredAt: number
  }>
  previousQuestionId: string | null
  nextQuestionId: string | null
}

export type ViewerData = {
  id: string
  email: string
  name: string
  image: string | null
  profileId: string | null
} | null

export type SettingsData = {
  user: {
    id: string
    email: string
    name: string
    image: string | null
  }
  counts: {
    viewed: number
    answered: number
    bookmarked: number
    review: number
    cleared: number
    attempts: number
  }
}

export const workspaceTabs: Array<{
  key: WorkspaceTab
  label: string
  to: string
}> = [
  { key: 'all', label: 'Todas', to: '/questions' },
  { key: 'inbox', label: 'Inbox', to: '/questions' },
  { key: 'review', label: 'Revisão', to: '/review' },
  { key: 'history', label: 'Histórico', to: '/history' },
  { key: 'cleared', label: 'Limpas', to: '/questions' },
  { key: 'bookmarks', label: 'Favoritas', to: '/bookmarks' },
]

function cleanString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

export function validateWorkspaceSearch(input: Record<string, unknown>): WorkspaceSearch {
  const tab = cleanString(input.tab) as WorkspaceTab | undefined
  const q = cleanString(input.q)
  const exam = cleanString(input.exam)
  const area = cleanString(input.area)
  const status = cleanString(input.status)
  const tag = cleanString(input.tag)
  const yearValue = cleanString(input.year)
  const year = yearValue ? Number.parseInt(yearValue, 10) : undefined
  const visual = input.visual === '1' || input.visual === true
  const special = input.special === '1' || input.special === true

  return {
    tab:
      tab && ['all', 'inbox', 'review', 'history', 'cleared', 'bookmarks'].includes(tab)
        ? tab
        : undefined,
    q,
    exam,
    year: Number.isFinite(year) ? year : undefined,
    area,
    status,
    tag,
    visual,
    special,
  }
}

export function buildWorkspaceSearch(search: WorkspaceSearch) {
  return {
    ...(search.tab && search.tab !== 'all' ? { tab: search.tab } : {}),
    ...(search.q ? { q: search.q } : {}),
    ...(search.exam ? { exam: search.exam } : {}),
    ...(search.year ? { year: String(search.year) } : {}),
    ...(search.area ? { area: search.area } : {}),
    ...(search.status ? { status: search.status } : {}),
    ...(search.tag ? { tag: search.tag } : {}),
    ...(search.visual ? { visual: '1' } : {}),
    ...(search.special ? { special: '1' } : {}),
  }
}

export function buildWorkspaceHref(pathname: string, search: WorkspaceSearch) {
  const params = new URLSearchParams(buildWorkspaceSearch(search))
  const query = params.toString()
  return query ? `${pathname}?${query}` : pathname
}

export function formatExamLabel(examSlug: string, year: number) {
  return `${year} · ${examSlug.replaceAll('-', ' ')}`
}

export function formatDateTime(timestamp: number) {
  if (!timestamp) {
    return 'Sem registro'
  }
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(timestamp))
}

export function statusLabel(status: string) {
  const labels: Record<string, string> = {
    official: 'Oficial',
    annulled: 'Anulada',
    excluded: 'Excluída',
    administratively_annulled: 'Anulação administrativa',
  }
  return labels[status] ?? status
}

export function resultLabel(result: QuestionCardData['lastResult'] | QuestionDetailData['attempts'][number]['result']) {
  if (result === 'correct') {
    return 'Acertou'
  }
  if (result === 'incorrect') {
    return 'Errou'
  }
  if (result === 'revealed') {
    return 'Só revelou'
  }
  return 'Sem resposta'
}
