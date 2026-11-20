import { route } from '@/lib/server/http'
import { markNotificationsRead } from '@/lib/server/services/social'

export const POST = route(async ({ ctx }) => {
  await markNotificationsRead(ctx.db, ctx.user.id)
  return { ok: true }
})
