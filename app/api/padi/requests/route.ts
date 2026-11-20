import { route } from '@/lib/server/http'
import { sendPadiRequest } from '@/lib/server/services/social'
import { userTarget } from '@/lib/validation'

/** Ask a reader to be your Padi. If they already asked you, this accepts their request. */
export const POST = route(async ({ ctx, body }) => {
  const request = await sendPadiRequest(ctx.db, ctx.user.id, body.toUserId)
  return Response.json({ request }, { status: 201 })
}, userTarget)
