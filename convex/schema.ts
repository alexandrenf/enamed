import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'
import {
  assetValidator,
  choiceValidator,
  lastResultValidator,
  queueBucketValidator,
  topicTypeValidator,
} from './shared'

export default defineSchema({
  exams: defineTable({
    slug: v.string(),
    year: v.number(),
    title: v.string(),
    organizer: v.string(),
    answerKeyPhase: v.string(),
  }).index('by_slug', ['slug']),
  questions: defineTable({
    legacyId: v.number(),
    examSlug: v.string(),
    year: v.number(),
    number: v.number(),
    area: v.string(),
    subthemes: v.array(v.string()),
    tags: v.array(v.string()),
    status: v.string(),
    stem: v.string(),
    stemPreview: v.string(),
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
  })
    .index('by_legacy_id', ['legacyId'])
    .index('by_exam_number', ['examSlug', 'number'])
    .index('by_year', ['year'])
    .index('by_area', ['area'])
    .searchIndex('search_text', {
      searchField: 'searchTextNormalized',
      filterFields: ['year', 'examSlug', 'area', 'status', 'visualCue'],
    }),
  userProfiles: defineTable({
    authUserId: v.string(),
    email: v.string(),
    name: v.string(),
    image: v.optional(v.string()),
    lastSeenAt: v.number(),
  }).index('by_auth_user_id', ['authUserId']),
  questionAttempts: defineTable({
    userId: v.string(),
    questionId: v.id('questions'),
    examSlug: v.string(),
    year: v.number(),
    questionNumber: v.number(),
    area: v.string(),
    subthemes: v.array(v.string()),
    tags: v.array(v.string()),
    selectedChoice: v.optional(v.string()),
    validAnswers: v.array(v.string()),
    result: lastResultValidator,
    revealedAnswer: v.boolean(),
    wasUnsure: v.boolean(),
    answeredAt: v.number(),
  })
    .index('by_user_answered', ['userId', 'answeredAt'])
    .index('by_user_question_answered', ['userId', 'questionId', 'answeredAt']),
  userQuestionState: defineTable({
    userId: v.string(),
    questionId: v.id('questions'),
    queueBucket: queueBucketValidator,
    isCleared: v.boolean(),
    isBookmarked: v.boolean(),
    isFlagged: v.boolean(),
    wasUnsure: v.boolean(),
    attemptsCount: v.number(),
    lastSeenAt: v.number(),
    lastAnsweredAt: v.number(),
    lastResult: v.optional(lastResultValidator),
    lastSelectedChoice: v.optional(v.string()),
    clearedAt: v.optional(v.number()),
    year: v.number(),
    examSlug: v.string(),
    area: v.string(),
    status: v.string(),
    questionNumber: v.number(),
    visualCue: v.boolean(),
    tags: v.array(v.string()),
    subthemes: v.array(v.string()),
    stemPreview: v.string(),
    searchTextNormalized: v.string(),
  })
    .index('by_user_question', ['userId', 'questionId'])
    .index('by_user_queue', ['userId', 'queueBucket'])
    .index('by_user_answered', ['userId', 'lastAnsweredAt'])
    .index('by_user_bookmark', ['userId', 'isBookmarked'])
    .searchIndex('search_state', {
      searchField: 'searchTextNormalized',
      filterFields: ['userId', 'queueBucket', 'year', 'examSlug', 'area', 'status', 'visualCue'],
    }),
  userTopicStats: defineTable({
    userId: v.string(),
    topicType: topicTypeValidator,
    topicKey: v.string(),
    attempts: v.number(),
    correct: v.number(),
    incorrect: v.number(),
    accuracy: v.number(),
    lastAnsweredAt: v.number(),
  })
    .index('by_user_topic', ['userId', 'topicType', 'topicKey'])
    .index('by_user_type', ['userId', 'topicType']),
})
