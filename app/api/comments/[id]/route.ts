import { route } from '@/lib/server/http'
import { deleteComment } from '@/lib/server/services/social'

/** Delete your comment, or any comment on your own session. */
export const DELETE = route<{ id: string }>(async ({ ctx, params }) => {
  await deleteComment(ctx.db, ctx.user.id, params.id)
  return { ok: true }
})
