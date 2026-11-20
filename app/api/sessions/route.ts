import { badRequest, route } from '@/lib/server/http'
import { logSession, sessionHistory } from '@/lib/server/services/reading'
import { logSessionInput } from '@/lib/validation'

/** Your reading history, newest first. Pass `?before=<createdAt>` from `nextCursor` to load more. */
export const GET = route(async ({ ctx, request }) => {
  const before = new URL(request.url).searchParams.get('before')
  const date = before ? new Date(before) : undefined
  if (date && Number.isNaN(date.getTime())) throw badRequest('`before` must be a date.')
  return sessionHistory(ctx.db, ctx.user.id, { before: date })
})

/** Log a reading session. Moves the current book's bookmark forward. */
export const POST = route(async ({ ctx, body }) => {
  const session = await logSession(ctx.db, ctx.user.id, body)
  return Response.json({ session }, { status: 201 })
}, logSessionInput)
