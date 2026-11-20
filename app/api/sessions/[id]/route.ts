import { route } from '@/lib/server/http'
import { deleteSession } from '@/lib/server/services/reading'

/** Delete one of your own sessions (for example, one logged by mistake). */
export const DELETE = route<{ id: string }>(async ({ ctx, params }) => {
  await deleteSession(ctx.db, ctx.user.id, params.id)
  return { ok: true }
})
