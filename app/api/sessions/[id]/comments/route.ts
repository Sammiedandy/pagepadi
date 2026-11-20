import { route } from '@/lib/server/http'
import { addComment, listComments } from '@/lib/server/services/social'
import { commentInput } from '@/lib/validation'

type Params = { id: string }

/** Comments on a reading update you can see. */
export const GET = route<Params>(async ({ ctx, params }) => ({ comments: await listComments(ctx.db, ctx.user.id, params.id) }))

/** Reply to a reading update. */
export const POST = route<Params, typeof commentInput>(async ({ ctx, params, body }) => {
  const comment = await addComment(ctx.db, ctx.user.id, params.id, body.body)
  return Response.json({ comment }, { status: 201 })
}, commentInput)
