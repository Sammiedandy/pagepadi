import { route } from '@/lib/server/http'
import { leaveCommunity } from '@/lib/server/services/communities'

/** Leave the community. */
export const DELETE = route<{ id: string }>(async ({ ctx, params }) => {
  await leaveCommunity(ctx.db, ctx.user.id, params.id)
  return { ok: true }
})
