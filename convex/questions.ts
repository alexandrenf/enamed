import { v } from 'convex/values'
import { query } from './_generated/server'
import type { Doc, Id } from './_generated/dataModel'
import type { QueryCtx } from './_generated/server'
import { authComponent } from './auth'
import { isSpecialStatus, normalizeSearchText } from './shared'

type BetterAuthUser = {
  _id: string
}

const listArgs = {
  tab: v.union(
    v.literal('all'),
    v.literal('inbox'),
    v.literal('review'),
    v.literal('history'),
    v.literal('cleared'),
    v.literal('bookmarks'),
  ),
  search: v.optional(v.string()),
  year: v.optional(v.number()),
  examSlug: v.optional(v.string()),
  area: v.optional(v.string()),
  status: v.optional(v.string()),
  tag: v.optional(v.string()),
  onlyVisual: v.optional(v.boolean()),
  onlySpecial: v.optional(v.boolean()),
}

function matchesFilters(
  item: {
    searchTextNormalized: string
    year: number
    examSlug: string
    area: string
    status: string
    tags: string[]
    visualCue: boolean
  },
  args: {
    search?: string
    year?: number
    examSlug?: string
    area?: string
    status?: string
    tag?: string
    onlyVisual?: boolean
    onlySpecial?: boolean
  },
) {
  const normalizedSearch = args.search ? normalizeSearchText([args.search]) : ''
  if (normalizedSearch && !item.searchTextNormalized.includes(normalizedSearch)) {
    return false
  }
  if (args.year !== undefined && item.year !== args.year) {
    return false
  }
  if (args.examSlug && item.examSlug !== args.examSlug) {
    return false
  }
  if (args.area && item.area !== args.area) {
    return false
  }
  if (args.status && item.status !== args.status) {
    return false
  }
  if (args.tag && !item.tags.includes(args.tag)) {
    return false
  }
  if (args.onlyVisual && !item.visualCue) {
    return false
  }
  if (args.onlySpecial && !isSpecialStatus(item.status)) {
    return false
  }
  return true
}

function serializeQuestionCard(
  question: Doc<'questions'>,
  state?: Doc<'userQuestionState'> | null,
) {
  return {
    questionId: question._id,
    examSlug: question.examSlug,
    year: question.year,
    number: question.number,
    area: question.area,
    status: question.status,
    tags: question.tags,
    stemPreview: question.stemPreview,
    visualCue: question.visualCue,
    hasAssets: question.assets.length > 0,
    queueBucket: state?.queueBucket ?? null,
    isBookmarked: state?.isBookmarked ?? false,
    isFlagged: state?.isFlagged ?? false,
    isCleared: state?.isCleared ?? false,
    attemptsCount: state?.attemptsCount ?? 0,
    lastResult: state?.lastResult ?? null,
    lastAnsweredAt: state?.lastAnsweredAt ?? 0,
  }
}

function serializeStateCard(state: Doc<'userQuestionState'>) {
  return {
    questionId: state.questionId,
    examSlug: state.examSlug,
    year: state.year,
    number: state.questionNumber,
    area: state.area,
    status: state.status,
    tags: state.tags,
    stemPreview: state.stemPreview,
    visualCue: state.visualCue,
    hasAssets: state.visualCue,
    queueBucket: state.queueBucket,
    isBookmarked: state.isBookmarked,
    isFlagged: state.isFlagged,
    isCleared: state.isCleared,
    attemptsCount: state.attemptsCount,
    lastResult: state.lastResult ?? null,
    lastAnsweredAt: state.lastAnsweredAt,
  }
}

async function requireUserId(ctx: QueryCtx) {
  const authUser = (await authComponent.safeGetAuthUser(
    ctx as never,
  )) as BetterAuthUser | null
  if (!authUser) {
    throw new Error('UNAUTHENTICATED')
  }
  return String(authUser._id)
}

export const list = query({
  args: listArgs,
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx)
    const exams = await ctx.db.query('exams').collect()
    const allQuestions = await ctx.db.query('questions').collect()
    const allStates = await ctx.db
      .query('userQuestionState')
      .withIndex('by_user_answered', (q) => q.eq('userId', userId))
      .collect()

    const stateByQuestionId = new Map<Id<'questions'>, Doc<'userQuestionState'>>()
    for (const state of allStates) {
      stateByQuestionId.set(state.questionId, state)
    }

    const filterOptions = {
      exams: exams
        .map((exam) => ({
          slug: exam.slug,
          year: exam.year,
          title: exam.title,
        }))
        .sort((left, right) => right.year - left.year),
      years: Array.from(new Set(allQuestions.map((question) => question.year))).sort(
        (left, right) => right - left,
      ),
      areas: Array.from(new Set(allQuestions.map((question) => question.area))).sort(),
      statuses: Array.from(new Set(allQuestions.map((question) => question.status))).sort(),
      tags: Array.from(
        new Set(allQuestions.flatMap((question) => question.tags)),
      ).sort(),
    }

    if (args.tab === 'all') {
      const items = allQuestions
        .filter((question) => matchesFilters(question, args))
        .sort((left, right) => {
          if (left.year !== right.year) {
            return right.year - left.year
          }
          if (left.examSlug !== right.examSlug) {
            return left.examSlug.localeCompare(right.examSlug)
          }
          return left.number - right.number
        })
        .map((question) =>
          serializeQuestionCard(
            question,
            stateByQuestionId.get(question._id),
          ),
        )

      return {
        filterOptions,
        items,
        totals: {
          totalQuestions: allQuestions.length,
          totalItems: items.length,
        },
      }
    }

    let states = allStates
    if (args.tab === 'inbox') {
      states = states.filter((state) => state.queueBucket === 'inbox')
    } else if (args.tab === 'review') {
      states = states.filter((state) => state.queueBucket === 'review')
    } else if (args.tab === 'history') {
      states = states.filter((state) => state.attemptsCount > 0)
    } else if (args.tab === 'cleared') {
      states = states.filter((state) => state.queueBucket === 'cleared')
    } else if (args.tab === 'bookmarks') {
      states = states.filter((state) => state.isBookmarked)
    }

    states = states.filter((state) => matchesFilters(state, args))

    states.sort((left, right) => {
      if (args.tab === 'history') {
        return right.lastAnsweredAt - left.lastAnsweredAt
      }
      if (args.tab === 'cleared') {
        return (right.clearedAt ?? 0) - (left.clearedAt ?? 0)
      }
      return right.lastSeenAt - left.lastSeenAt
    })

    return {
      filterOptions,
      items: states.map(serializeStateCard),
      totals: {
        totalQuestions: allQuestions.length,
        totalItems: states.length,
      },
    }
  },
})

export const detail = query({
  args: {
    questionId: v.id('questions'),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx)
    const question = await ctx.db.get(args.questionId)
    if (!question) {
      throw new Error('QUESTION_NOT_FOUND')
    }

    const state = await ctx.db
      .query('userQuestionState')
      .withIndex('by_user_question', (q) =>
        q.eq('userId', userId).eq('questionId', args.questionId),
      )
      .unique()

    const attempts = await ctx.db
      .query('questionAttempts')
      .withIndex('by_user_question_answered', (q) =>
        q.eq('userId', userId).eq('questionId', args.questionId),
      )
      .order('desc')
      .collect()

    const examQuestions = await ctx.db
      .query('questions')
      .withIndex('by_exam_number', (q) => q.eq('examSlug', question.examSlug))
      .collect()

    const ordered = examQuestions.sort((left, right) => left.number - right.number)
    const currentIndex = ordered.findIndex((item) => item._id === question._id)
    const previousQuestionId =
      currentIndex > 0 ? (ordered[currentIndex - 1]?._id ?? null) : null
    const nextQuestionId =
      currentIndex >= 0 && currentIndex + 1 < ordered.length
        ? (ordered[currentIndex + 1]?._id ?? null)
        : null

    const assets = await Promise.all(
      question.assets.map(async (asset) => ({
        assetType: asset.assetType,
        relativePath: asset.relativePath,
        contentType: asset.contentType,
        storageId: asset.storageId ?? null,
        url: asset.storageId ? await ctx.storage.getUrl(asset.storageId) : null,
      })),
    )

    return {
      question: {
        questionId: question._id,
        examSlug: question.examSlug,
        year: question.year,
        number: question.number,
        area: question.area,
        subthemes: question.subthemes,
        tags: question.tags,
        status: question.status,
        stem: question.stem,
        choices: question.choices,
        officialAnswer: question.officialAnswer ?? null,
        likelyAnswers: question.likelyAnswers,
        officialNote: question.officialNote ?? null,
        inferredNote: question.inferredNote ?? null,
        startPage: question.startPage ?? null,
        endPage: question.endPage ?? null,
        visualCue: question.visualCue,
        assets,
      },
      state: state
        ? {
            queueBucket: state.queueBucket,
            isBookmarked: state.isBookmarked,
            isFlagged: state.isFlagged,
            isCleared: state.isCleared,
            wasUnsure: state.wasUnsure,
            attemptsCount: state.attemptsCount,
            lastResult: state.lastResult ?? null,
            lastSelectedChoice: state.lastSelectedChoice ?? null,
            lastAnsweredAt: state.lastAnsweredAt,
          }
        : null,
      attempts: attempts.map((attempt) => ({
        attemptId: attempt._id,
        selectedChoice: attempt.selectedChoice ?? null,
        validAnswers: attempt.validAnswers,
        result: attempt.result,
        revealedAnswer: attempt.revealedAnswer,
        wasUnsure: attempt.wasUnsure,
        answeredAt: attempt.answeredAt,
      })),
      previousQuestionId,
      nextQuestionId,
    }
  },
})
