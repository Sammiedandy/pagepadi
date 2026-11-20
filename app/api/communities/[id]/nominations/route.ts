import { route } from '@/lib/server/http'
import { nominateBook } from '@/lib/server/services/communities'
import { nominationInput } from '@/lib/validation'

export const POST = route<{ id: string }, typeof nominationInput>(async ({ ctx, params, body }) => {
  const nomination = await nominateBook(ctx.db, ctx.user.id, params.id, body)
  return Response.json({ nomination }, { status: 201 })
}, nominationInput)
