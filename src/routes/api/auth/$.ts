import { createFileRoute } from '@tanstack/react-router'
import { convexStart } from '#/lib/server/convex'

export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: ({ request }) => convexStart.handler(request),
      POST: ({ request }) => convexStart.handler(request),
    },
  },
})
