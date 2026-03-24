import { betterAuth } from 'better-auth'
import { convex } from '@convex-dev/better-auth/plugins'
import { createClient } from '@convex-dev/better-auth'
import { components } from './_generated/api'
import authConfig from './auth.config'

export const authComponent = createClient(components.betterAuth)

const googleProvider =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          scope: ['openid', 'email', 'profile'],
        },
      }
    : {}

export const createAuth = (ctx: Parameters<typeof authComponent.adapter>[0]) =>
  betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    trustedOrigins: [process.env.BETTER_AUTH_URL ?? 'http://localhost:3000'],
    database: authComponent.adapter(ctx),
    socialProviders: googleProvider,
    plugins: [
      convex({
        authConfig,
      }),
    ],
  })
