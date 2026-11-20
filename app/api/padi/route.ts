import { route } from '@/lib/server/http'
import { endPair, padiOverview } from '@/lib/server/services/social'

/** Your Padi, incoming requests and suggested readers. */
export const GET = route(async ({ ctx }) => padiOverview(ctx.db, ctx.user.id))

/** Stop reading with your current Padi. */
export const DELETE = route(async ({ ctx }) => {
  await endPair(ctx.db, ctx.user.id)
  return { ok: true }
})
