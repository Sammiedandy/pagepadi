import { route } from '@/lib/server/http'
import { sendNudge } from '@/lib/server/services/social'
import { userTarget } from '@/lib/validation'

/** Send a friendly nudge to someone in your reading circle (once a day per reader). */
export const POST = route(async ({ ctx, body }) => {
  await sendNudge(ctx.db, ctx.user.id, body.toUserId)
  return Response.json({ ok: true }, { status: 201 })
}, userTarget)
