import { v } from 'convex/values'
import { mutation } from './_generated/server'
import { assetValidator, choiceValidator, normalizeSearchText, stemPreview } from './shared'

function assertSeedKey(seedKey: string) {
  if (!process.env.SEED_KEY) {
    throw new Error('SEED_KEY_NOT_CONFIGURED')
  }
  if (seedKey !== process.env.SEED_KEY) {
    throw new Error('INVALID_SEED_KEY')
  }
}

export const generateAssetUploadUrl = mutation({
  args: {
    seedKey: v.string(),
  },
  handler: async (ctx, args) => {
    assertSeedKey(args.seedKey)
    return await ctx.storage.generateUploadUrl()
  },
})

export const clearAll = mutation({
  args: {
    seedKey: v.string(),
  },
  handler: async (ctx, args) => {
    assertSeedKey(args.seedKey)

    const questions = await ctx.db.query('questions').collect()
    for (const question of questions) {
      for (const asset of question.assets) {
        if (asset.storageId) {
          await ctx.storage.delete(asset.storageId)
        }
      }
      await ctx.db.delete(question._id)
    }

    for (const table of ['exams', 'questionAttempts', 'userQuestionState', 'userTopicStats', 'userProfiles'] as const) {
      const docs = await ctx.db.query(table).collect()
      for (const doc of docs) {
        await ctx.db.delete(doc._id)
      }
    }

    return { cleared: true }
  },
})

export const importExams = mutation({
  args: {
    seedKey: v.string(),
    exams: v.array(
      v.object({
        slug: v.string(),
        year: v.number(),
        title: v.string(),
        organizer: v.string(),
        answerKeyPhase: v.string(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    assertSeedKey(args.seedKey)
    for (const exam of args.exams) {
      await ctx.db.insert('exams', exam)
    }
    return args.exams.length
  },
})

export const importQuestionsBatch = mutation({
  args: {
    seedKey: v.string(),
    questions: v.array(
      v.object({
        legacyId: v.number(),
        examSlug: v.string(),
        year: v.number(),
        number: v.number(),
        area: v.string(),
        subthemes: v.array(v.string()),
        tags: v.array(v.string()),
        status: v.string(),
        stem: v.string(),
        choices: v.array(choiceValidator),
        officialAnswer: v.optional(v.string()),
        likelyAnswers: v.array(v.string()),
        officialNote: v.optional(v.string()),
        inferredNote: v.optional(v.string()),
        startPage: v.optional(v.number()),
        endPage: v.optional(v.number()),
        visualCue: v.boolean(),
        assets: v.array(assetValidator),
        searchTextNormalized: v.string(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    assertSeedKey(args.seedKey)

    for (const question of args.questions) {
      await ctx.db.insert('questions', {
        ...question,
        stemPreview: stemPreview(question.stem),
        searchTextNormalized:
          question.searchTextNormalized ||
          normalizeSearchText([
            question.stem,
            question.area,
            ...question.subthemes,
            ...question.tags,
            ...question.choices.map((choice) => `${choice.label} ${choice.text}`),
          ]),
      })
    }

    return args.questions.length
  },
})
