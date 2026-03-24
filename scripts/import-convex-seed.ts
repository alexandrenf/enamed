import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ConvexHttpClient } from 'convex/browser'
import { api } from '../convex/_generated/api'
import type { Id } from '../convex/_generated/dataModel'

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(currentDir, '..', '..')
const seedRoot = process.env.CONVEX_SEED_DIR
  ? path.resolve(process.env.CONVEX_SEED_DIR)
  : path.join(repoRoot, 'data', 'convex_seed')

function requireEnv(name: string) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`)
  }
  return value
}

function parseJsonLines<T>(content: string): T[] {
  return content
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as T)
}

async function main() {
  const convexUrl = requireEnv('VITE_CONVEX_URL')
  const seedKey = requireEnv('SEED_KEY')
  const client = new ConvexHttpClient(convexUrl)

  const exams = parseJsonLines<{
    slug: string
    year: number
    title: string
    organizer: string
    answerKeyPhase: string
  }>(await readFile(path.join(seedRoot, 'exams.jsonl'), 'utf-8'))

  const questions = parseJsonLines<{
    legacyId: number
    examSlug: string
    year: number
    number: number
    area: string
    subthemes: string[]
    tags: string[]
    status: string
    stem: string
    choices: Array<{ label: string; text: string }>
    officialAnswer?: string
    likelyAnswers: string[]
    officialNote?: string
    inferredNote?: string
    startPage?: number
    endPage?: number
    visualCue: boolean
    assets: Array<{
      assetType: string
      relativePath: string
      contentType: string
    }>
    searchTextNormalized: string
  }>(await readFile(path.join(seedRoot, 'questions.jsonl'), 'utf-8'))

  const uploads = new Map<string, Id<'_storage'>>()
  for (const question of questions) {
    for (const asset of question.assets) {
      if (uploads.has(asset.relativePath)) {
        continue
      }
      const uploadUrl = await client.mutation(api.seed.generateAssetUploadUrl, {
        seedKey,
      })
      const fileBuffer = await readFile(path.join(repoRoot, asset.relativePath))
      const response = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          'Content-Type': asset.contentType,
        },
        body: new Blob([fileBuffer], { type: asset.contentType }),
      })
      if (!response.ok) {
        throw new Error(`Failed to upload ${asset.relativePath}: ${response.status}`)
      }
      const payload = (await response.json()) as { storageId: string }
      uploads.set(asset.relativePath, payload.storageId as Id<'_storage'>)
    }
  }

  await client.mutation(api.seed.clearAll, { seedKey })
  await client.mutation(api.seed.importExams, { seedKey, exams })

  const batchSize = 25
  for (let index = 0; index < questions.length; index += batchSize) {
    const batch = questions.slice(index, index + batchSize).map((question) => ({
      ...question,
      assets: question.assets.map((asset) => ({
        ...asset,
        storageId: uploads.get(asset.relativePath),
      })),
    }))
    await client.mutation(api.seed.importQuestionsBatch, {
      seedKey,
      questions: batch,
    })
  }

  console.log(
    JSON.stringify(
      {
        exams: exams.length,
        questions: questions.length,
        uploadedAssets: uploads.size,
        seedRoot,
      },
      null,
      2,
    ),
  )
}

void main()
