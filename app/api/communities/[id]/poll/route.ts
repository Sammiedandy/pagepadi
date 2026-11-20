import { route } from '@/lib/server/http'
import { closePoll, openPoll } from '@/lib/server/services/communities'
import { pollAction } from '@/lib/validation'

/** Admins: close the poll (the winner becomes the community book) or start a new one. */
export const POST = route<{ id: string }, typeof pollAction>(async ({ ctx, params, body }) => {
  if (body.action === 'close') return closePoll(ctx.db, ctx.user.id, params.id)
  await openPoll(ctx.db, ctx.user.id, params.id)
  return { ok: true }
}, pollAction)
