import { route } from '@/lib/server/http'
import { castVote } from '@/lib/server/services/communities'
import { voteInput } from '@/lib/validation'

/** Vote for a nominated book, change your vote, or clear it with `nominationId: null`. */
export const PUT = route<{ id: string }, typeof voteInput>(async ({ ctx, params, body }) => {
  await castVote(ctx.db, ctx.user.id, params.id, body.nominationId)
  return { ok: true }
}, voteInput)
