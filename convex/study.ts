import { v } from 'convex/values'
import { mutation, query } from './_generated/server'
import type { Doc, Id } from './_generated/dataModel'
import type { MutationCtx, QueryCtx } from './_generated/server'
import { authComponent } from './auth'
import { deriveQueueBucket, validAnswersForQuestion } from './shared'

type BetterAuthUser = {
  _id: string
  email: string
  name: string
  image?: string | null
}

function authUserId(authUser: BetterAuthUser) {
  return String(authUser._id)
}

async function requireAuthUser(ctx: QueryCtx | MutationCtx) {
  const authUser = (await authComponent.safeGetAuthUser(
    ctx as never,
  )) as BetterAuthUser | null
  if (!authUser) {
    throw new Error('UNAUTHENTICATED')
  }
  return authUser
}

async function loadQuestion(ctx: MutationCtx, questionId: Id<'questions'>) {
  const question = await ctx.db.get(questionId)
  if (!question) {
    throw new Error('QUESTION_NOT_FOUND')
  }
  return question
}

async function loadState(
  ctx: MutationCtx,
  userId: string,
  questionId: Id<'questions'>,
) {
  return await ctx.db
    .query('userQuestionState')
    .withIndex('by_user_question', (q) => q.eq('userId', userId).eq('questionId', questionId))
    .unique()
}

async function ensureProfile(ctx: MutationCtx, authUser: BetterAuthUser) {
  const userId = authUserId(authUser)
  const profile = await ctx.db
    .query('userProfiles')
    .withIndex('by_auth_user_id', (q) => q.eq('authUserId', userId))
    .unique()

  const patch = {
    email: authUser.email,
    name: authUser.name,
    image: authUser.image ?? undefined,
    lastSeenAt: Date.now(),
  }

  if (profile) {
    await ctx.db.patch(profile._id, patch)
    return profile._id
  }

  return await ctx.db.insert('userProfiles', {
    authUserId: userId,
    ...patch,
  })
}

async function writeState(
  ctx: MutationCtx,
  userId: string,
  question: Doc<'questions'>,
  existing: Doc<'userQuestionState'> | null,
  patch: Partial<Doc<'userQuestionState'>>,
) {
  const base = {
    userId,
    questionId: question._id,
    queueBucket: 'review' as const,
    isCleared: false,
    isBookmarked: false,
    isFlagged: false,
    wasUnsure: false,
    attemptsCount: 0,
    lastSeenAt: Date.now(),
    lastAnsweredAt: 0,
    year: question.year,
    examSlug: question.examSlug,
    area: question.area,
    status: question.status,
    questionNumber: question.number,
    visualCue: question.visualCue,
    tags: question.tags,
    subthemes: question.subthemes,
    stemPreview: question.stemPreview,
    searchTextNormalized: question.searchTextNormalized,
  }

  if (existing) {
    await ctx.db.patch(existing._id, patch)
    return existing._id
  }

  return await ctx.db.insert('userQuestionState', {
    ...base,
    ...patch,
  })
}

async function updateTopicStat(
  ctx: MutationCtx,
  userId: string,
  topicType: 'area' | 'subtheme' | 'tag',
  topicKey: string,
  result: 'correct' | 'incorrect',
  now: number,
) {
  const existing = await ctx.db
    .query('userTopicStats')
    .withIndex('by_user_topic', (q) =>
      q.eq('userId', userId).eq('topicType', topicType).eq('topicKey', topicKey),
    )
    .unique()

  const attempts = (existing?.attempts ?? 0) + 1
  const correct = (existing?.correct ?? 0) + (result === 'correct' ? 1 : 0)
  const incorrect = (existing?.incorrect ?? 0) + (result === 'incorrect' ? 1 : 0)
  const accuracy = attempts === 0 ? 0 : correct / attempts

  if (existing) {
    await ctx.db.patch(existing._id, {
      attempts,
      correct,
      incorrect,
      accuracy,
      lastAnsweredAt: now,
    })
    return
  }

  await ctx.db.insert('userTopicStats', {
    userId,
    topicType,
    topicKey,
    attempts,
    correct,
    incorrect,
    accuracy,
    lastAnsweredAt: now,
  })
}

async function updateTopicStatsForQuestion(
  ctx: MutationCtx,
  userId: string,
  question: Doc<'questions'>,
  result: 'correct' | 'incorrect',
  now: number,
) {
  await updateTopicStat(ctx, userId, 'area', question.area, result, now)
  for (const subtheme of question.subthemes) {
    await updateTopicStat(ctx, userId, 'subtheme', subtheme, result, now)
  }
  for (const tag of question.tags) {
    await updateTopicStat(ctx, userId, 'tag', tag, result, now)
  }
}

export const markViewed = mutation({
  args: {
    questionId: v.id('questions'),
  },
  handler: async (ctx, args) => {
    const authUser = await requireAuthUser(ctx)
    await ensureProfile(ctx, authUser)
    const userId = authUserId(authUser)

    const question = await loadQuestion(ctx, args.questionId)
    const existing = await loadState(ctx, userId, args.questionId)
    const now = Date.now()

    if (existing) {
      await ctx.db.patch(existing._id, {
        lastSeenAt: now,
      })
      return existing._id
    }

    return await writeState(ctx, userId, question, null, {
      lastSeenAt: now,
      queueBucket: 'review',
    })
  },
})

export const submitAnswer = mutation({
  args: {
    questionId: v.id('questions'),
    selectedChoice: v.string(),
    wasUnsure: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const authUser = await requireAuthUser(ctx)
    await ensureProfile(ctx, authUser)
    const userId = authUserId(authUser)

    const question = await loadQuestion(ctx, args.questionId)
    const existing = await loadState(ctx, userId, args.questionId)
    const validAnswers = validAnswersForQuestion(question)
    const result = validAnswers.includes(args.selectedChoice) ? 'correct' : 'incorrect'
    const now = Date.now()

    await ctx.db.insert('questionAttempts', {
      userId,
      questionId: question._id,
      examSlug: question.examSlug,
      year: question.year,
      questionNumber: question.number,
      area: question.area,
      subthemes: question.subthemes,
      tags: question.tags,
      selectedChoice: args.selectedChoice,
      validAnswers,
      result,
      revealedAnswer: true,
      wasUnsure: args.wasUnsure ?? false,
      answeredAt: now,
    })

    const isCleared = result === 'incorrect' ? false : (existing?.isCleared ?? false)
    const isFlagged = existing?.isFlagged ?? false
    const queueBucket = deriveQueueBucket({
      isCleared,
      isFlagged,
      lastResult: result,
    })

    await writeState(ctx, userId, question, existing, {
      queueBucket,
      isCleared,
      wasUnsure: args.wasUnsure ?? false,
      attemptsCount: (existing?.attemptsCount ?? 0) + 1,
      lastSeenAt: now,
      lastAnsweredAt: now,
      lastResult: result,
      lastSelectedChoice: args.selectedChoice,
      clearedAt: isCleared ? existing?.clearedAt : undefined,
    })

    await updateTopicStatsForQuestion(ctx, userId, question, result, now)

    return {
      result,
      validAnswers,
      queueBucket,
    }
  },
})

export const revealAnswer = mutation({
  args: {
    questionId: v.id('questions'),
  },
  handler: async (ctx, args) => {
    const authUser = await requireAuthUser(ctx)
    await ensureProfile(ctx, authUser)
    const userId = authUserId(authUser)

    const question = await loadQuestion(ctx, args.questionId)
    const existing = await loadState(ctx, userId, args.questionId)
    const now = Date.now()

    await ctx.db.insert('questionAttempts', {
      userId,
      questionId: question._id,
      examSlug: question.examSlug,
      year: question.year,
      questionNumber: question.number,
      area: question.area,
      subthemes: question.subthemes,
      tags: question.tags,
      validAnswers: validAnswersForQuestion(question),
      result: 'revealed',
      revealedAnswer: true,
      wasUnsure: false,
      answeredAt: now,
    })

    await writeState(ctx, userId, question, existing, {
      queueBucket: 'review',
      isCleared: false,
      attemptsCount: (existing?.attemptsCount ?? 0) + 1,
      lastSeenAt: now,
      lastAnsweredAt: now,
      lastResult: 'revealed',
      clearedAt: undefined,
    })

    return {
      validAnswers: validAnswersForQuestion(question),
      queueBucket: 'review',
    }
  },
})

export const toggleClear = mutation({
  args: {
    questionId: v.id('questions'),
    cleared: v.boolean(),
  },
  handler: async (ctx, args) => {
    const authUser = await requireAuthUser(ctx)
    await ensureProfile(ctx, authUser)
    const userId = authUserId(authUser)

    const question = await loadQuestion(ctx, args.questionId)
    const existing = await loadState(ctx, userId, args.questionId)
    const now = Date.now()
    const queueBucket = deriveQueueBucket({
      isCleared: args.cleared,
      isFlagged: existing?.isFlagged ?? false,
      lastResult: existing?.lastResult,
    })

    await writeState(ctx, userId, question, existing, {
      isCleared: args.cleared,
      queueBucket,
      lastSeenAt: now,
      clearedAt: args.cleared ? now : undefined,
    })

    return queueBucket
  },
})

export const toggleBookmark = mutation({
  args: {
    questionId: v.id('questions'),
    bookmarked: v.boolean(),
  },
  handler: async (ctx, args) => {
    const authUser = await requireAuthUser(ctx)
    await ensureProfile(ctx, authUser)
    const userId = authUserId(authUser)

    const question = await loadQuestion(ctx, args.questionId)
    const existing = await loadState(ctx, userId, args.questionId)
    const now = Date.now()

    await writeState(ctx, userId, question, existing, {
      isBookmarked: args.bookmarked,
      lastSeenAt: now,
    })

    return args.bookmarked
  },
})

export const toggleFlag = mutation({
  args: {
    questionId: v.id('questions'),
    flagged: v.boolean(),
  },
  handler: async (ctx, args) => {
    const authUser = await requireAuthUser(ctx)
    await ensureProfile(ctx, authUser)
    const userId = authUserId(authUser)

    const question = await loadQuestion(ctx, args.questionId)
    const existing = await loadState(ctx, userId, args.questionId)
    const now = Date.now()
    const queueBucket = deriveQueueBucket({
      isCleared: existing?.isCleared ?? false,
      isFlagged: args.flagged,
      lastResult: existing?.lastResult,
    })

    await writeState(ctx, userId, question, existing, {
      isFlagged: args.flagged,
      queueBucket,
      lastSeenAt: now,
    })

    return queueBucket
  },
})

export const dashboard = query({
  args: {},
  handler: async (ctx) => {
    const authUser = await requireAuthUser(ctx)
    const userId = authUserId(authUser)
    const states = await ctx.db
      .query('userQuestionState')
      .withIndex('by_user_answered', (q) => q.eq('userId', userId))
      .collect()
    const allQuestions = await ctx.db.query('questions').collect()
    const topicStats = await ctx.db
      .query('userTopicStats')
      .withIndex('by_user_type', (q) => q.eq('userId', userId).eq('topicType', 'area'))
      .collect()
    const tagStats = await ctx.db
      .query('userTopicStats')
      .withIndex('by_user_type', (q) => q.eq('userId', userId).eq('topicType', 'tag'))
      .collect()

    const reviewStates = states.filter((state) => state.queueBucket === 'review')
    const inboxStates = states.filter((state) => state.queueBucket === 'inbox')
    const clearedStates = states.filter((state) => state.isCleared)
    const bookmarkedStates = states.filter((state) => state.isBookmarked)
    const answeredStates = states.filter((state) => state.attemptsCount > 0)
    const recentMistakes = states
      .filter((state) => state.lastResult === 'incorrect')
      .sort((left, right) => right.lastAnsweredAt - left.lastAnsweredAt)
      .slice(0, 5)
      .map((state) => ({
        questionId: state.questionId,
        examSlug: state.examSlug,
        year: state.year,
        number: state.questionNumber,
        area: state.area,
        stemPreview: state.stemPreview,
        lastAnsweredAt: state.lastAnsweredAt,
      }))

    const weakAreas = topicStats
      .filter((item) => item.attempts > 0)
      .sort((left, right) => {
        if (left.accuracy !== right.accuracy) {
          return left.accuracy - right.accuracy
        }
        if (left.incorrect !== right.incorrect) {
          return right.incorrect - left.incorrect
        }
        return right.attempts - left.attempts
      })
      .slice(0, 6)
      .map((item) => ({
        topicKey: item.topicKey,
        attempts: item.attempts,
        correct: item.correct,
        incorrect: item.incorrect,
        accuracy: item.accuracy,
      }))

    const weakTags = tagStats
      .filter((item) => item.attempts > 1)
      .sort((left, right) => left.accuracy - right.accuracy)
      .slice(0, 6)
      .map((item) => ({
        topicKey: item.topicKey,
        attempts: item.attempts,
        accuracy: item.accuracy,
      }))

    const resumeCandidate = reviewStates
      .sort((left, right) => right.lastSeenAt - left.lastSeenAt)[0]
      ?? inboxStates.sort((left, right) => right.lastAnsweredAt - left.lastAnsweredAt)[0]

    return {
      counts: {
        newQuestions: allQuestions.length - states.length,
        review: reviewStates.length,
        inbox: inboxStates.length,
        cleared: clearedStates.length,
        bookmarked: bookmarkedStates.length,
        answered: answeredStates.length,
      },
      weakAreas,
      weakTags,
      recentMistakes,
      resumeQuestionId: resumeCandidate?.questionId ?? null,
      specialLaneCount: allQuestions.filter((question) => question.status !== 'official').length,
      visualLaneCount: allQuestions.filter((question) => question.visualCue).length,
    }
  },
})
