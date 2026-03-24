import { mutation, query } from './_generated/server'
import { authComponent } from './auth'

type BetterAuthUser = {
  _id: string
  email: string
  name: string
  image?: string | null
}

function authUserId(authUser: BetterAuthUser) {
  return String(authUser._id)
}

export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const authUser = (await authComponent.safeGetAuthUser(
      ctx as never,
    )) as BetterAuthUser | null
    if (!authUser) {
      return null
    }
    const userId = authUserId(authUser)
    const profile = await ctx.db
      .query('userProfiles')
      .withIndex('by_auth_user_id', (q) => q.eq('authUserId', userId))
      .unique()

    return {
      id: userId,
      email: authUser.email,
      name: authUser.name,
      image: authUser.image ?? null,
      profileId: profile?._id ?? null,
    }
  },
})

export const ensureViewerProfile = mutation({
  args: {},
  handler: async (ctx) => {
    const authUser = (await authComponent.safeGetAuthUser(
      ctx as never,
    )) as BetterAuthUser | null
    if (!authUser) {
      throw new Error('UNAUTHENTICATED')
    }
    const userId = authUserId(authUser)

    const existing = await ctx.db
      .query('userProfiles')
      .withIndex('by_auth_user_id', (q) => q.eq('authUserId', userId))
      .unique()

    const patch = {
      email: authUser.email,
      name: authUser.name,
      image: authUser.image ?? undefined,
      lastSeenAt: Date.now(),
    }

    if (existing) {
      await ctx.db.patch(existing._id, patch)
      return existing._id
    }

    return await ctx.db.insert('userProfiles', {
      authUserId: userId,
      ...patch,
    })
  },
})

export const settings = query({
  args: {},
  handler: async (ctx) => {
    const authUser = (await authComponent.safeGetAuthUser(
      ctx as never,
    )) as BetterAuthUser | null
    if (!authUser) {
      throw new Error('UNAUTHENTICATED')
    }
    const userId = authUserId(authUser)

    const states = await ctx.db
      .query('userQuestionState')
      .withIndex('by_user_answered', (q) => q.eq('userId', userId))
      .collect()

    const attempts = await ctx.db
      .query('questionAttempts')
      .withIndex('by_user_answered', (q) => q.eq('userId', userId))
      .collect()

    return {
      user: {
        id: userId,
        email: authUser.email,
        name: authUser.name,
        image: authUser.image ?? null,
      },
      counts: {
        viewed: states.length,
        answered: states.filter((state) => state.attemptsCount > 0).length,
        bookmarked: states.filter((state) => state.isBookmarked).length,
        review: states.filter((state) => state.queueBucket === 'review').length,
        cleared: states.filter((state) => state.isCleared).length,
        attempts: attempts.length,
      },
    }
  },
})
