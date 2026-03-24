import { createServerFn } from '@tanstack/react-start'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import type {
  DashboardData,
  QuestionDetailData,
  SettingsData,
  ViewerData,
  WorkspaceData,
  WorkspaceTab,
} from '#/lib/qbank'
import { convexStart } from './convex'

type WorkspaceRequest = {
  tab: WorkspaceTab
  q?: string
  exam?: string
  year?: number
  area?: string
  status?: string
  tag?: string
  visual?: boolean
  special?: boolean
}

type QuestionMutationRequest = {
  questionId: string
}

export const getOptionalViewer = createServerFn({ method: 'GET' }).handler(
  async () => (await convexStart.fetchAuthQuery(api.app.viewer)) as ViewerData,
)

export const ensureViewerProfile = createServerFn({ method: 'POST' }).handler(
  async () => convexStart.fetchAuthMutation(api.app.ensureViewerProfile),
)

export const loadDashboard = createServerFn({ method: 'GET' }).handler(
  async () => (await convexStart.fetchAuthQuery(api.study.dashboard)) as DashboardData,
)

export const loadSettings = createServerFn({ method: 'GET' }).handler(
  async () => (await convexStart.fetchAuthQuery(api.app.settings)) as SettingsData,
)

export const loadWorkspace = createServerFn({ method: 'GET' })
  .inputValidator((data: WorkspaceRequest) => data)
  .handler(async ({ data }) => {
    return (await convexStart.fetchAuthQuery(api.questions.list, {
      tab: data.tab,
      search: data.q,
      examSlug: data.exam,
      year: data.year,
      area: data.area,
      status: data.status,
      tag: data.tag,
      onlyVisual: data.visual,
      onlySpecial: data.special,
    })) as WorkspaceData
  })

export const loadQuestionDetail = createServerFn({ method: 'GET' })
  .inputValidator((data: QuestionMutationRequest) => data)
  .handler(async ({ data }) => {
    return (await convexStart.fetchAuthQuery(api.questions.detail, {
      questionId: data.questionId as Id<'questions'>,
    })) as QuestionDetailData
  })

export const markViewed = createServerFn({ method: 'POST' })
  .inputValidator((data: QuestionMutationRequest) => data)
  .handler(async ({ data }) =>
    convexStart.fetchAuthMutation(api.study.markViewed, {
      questionId: data.questionId as Id<'questions'>,
    }),
  )

export const revealAnswer = createServerFn({ method: 'POST' })
  .inputValidator((data: QuestionMutationRequest) => data)
  .handler(async ({ data }) =>
    convexStart.fetchAuthMutation(api.study.revealAnswer, {
      questionId: data.questionId as Id<'questions'>,
    }),
  )

export const submitAnswer = createServerFn({ method: 'POST' })
  .inputValidator((data: QuestionMutationRequest & { selectedChoice: string; wasUnsure: boolean }) => data)
  .handler(async ({ data }) =>
    convexStart.fetchAuthMutation(api.study.submitAnswer, {
      questionId: data.questionId as Id<'questions'>,
      selectedChoice: data.selectedChoice,
      wasUnsure: data.wasUnsure,
    }),
  )

export const toggleClear = createServerFn({ method: 'POST' })
  .inputValidator((data: QuestionMutationRequest & { cleared: boolean }) => data)
  .handler(async ({ data }) =>
    convexStart.fetchAuthMutation(api.study.toggleClear, {
      questionId: data.questionId as Id<'questions'>,
      cleared: data.cleared,
    }),
  )

export const toggleBookmark = createServerFn({ method: 'POST' })
  .inputValidator((data: QuestionMutationRequest & { bookmarked: boolean }) => data)
  .handler(async ({ data }) =>
    convexStart.fetchAuthMutation(api.study.toggleBookmark, {
      questionId: data.questionId as Id<'questions'>,
      bookmarked: data.bookmarked,
    }),
  )

export const toggleFlag = createServerFn({ method: 'POST' })
  .inputValidator((data: QuestionMutationRequest & { flagged: boolean }) => data)
  .handler(async ({ data }) =>
    convexStart.fetchAuthMutation(api.study.toggleFlag, {
      questionId: data.questionId as Id<'questions'>,
      flagged: data.flagged,
    }),
  )
