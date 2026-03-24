import { v } from 'convex/values'

export const queueBucketValidator = v.union(
  v.literal('review'),
  v.literal('inbox'),
  v.literal('cleared'),
)

export const lastResultValidator = v.union(
  v.literal('correct'),
  v.literal('incorrect'),
  v.literal('revealed'),
)

export const topicTypeValidator = v.union(
  v.literal('area'),
  v.literal('subtheme'),
  v.literal('tag'),
)

export const choiceValidator = v.object({
  label: v.string(),
  text: v.string(),
})

export const assetValidator = v.object({
  assetType: v.string(),
  relativePath: v.string(),
  contentType: v.string(),
  storageId: v.optional(v.id('_storage')),
})

export function normalizeSearchText(parts: Array<string | undefined | null>) {
  return parts
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function stemPreview(stem: string, size = 220) {
  if (stem.length <= size) {
    return stem
  }
  return `${stem.slice(0, size).trimEnd()}...`
}

export function deriveQueueBucket(args: {
  isCleared: boolean
  isFlagged: boolean
  lastResult?: 'correct' | 'incorrect' | 'revealed'
}) {
  if (args.isCleared) {
    return 'cleared' as const
  }
  if (args.isFlagged) {
    return 'review' as const
  }
  if (args.lastResult === 'correct') {
    return 'inbox' as const
  }
  return 'review' as const
}

export function validAnswersForQuestion(question: {
  likelyAnswers: string[]
  officialAnswer?: string | null
}) {
  if (question.likelyAnswers.length) {
    return question.likelyAnswers
  }
  return question.officialAnswer ? [question.officialAnswer] : []
}

export function isSpecialStatus(status: string) {
  return status !== 'official'
}
