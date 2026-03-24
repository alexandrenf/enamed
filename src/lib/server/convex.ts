import { convexBetterAuthReactStart } from '@convex-dev/better-auth/react-start'

function readEnv(name: string) {
  const metaEnv = (import.meta as ImportMeta & {
    env?: Record<string, string | undefined>
  }).env
  const value = metaEnv?.[name] ?? process.env[name]
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`)
  }
  return value
}

export const convexStart = convexBetterAuthReactStart({
  convexUrl: readEnv('VITE_CONVEX_URL'),
  convexSiteUrl: readEnv('CONVEX_SITE_URL'),
  jwtCache: {
    enabled: true,
    isAuthError: (error) =>
      error instanceof Error && error.message.includes('UNAUTHENTICATED'),
  },
})
