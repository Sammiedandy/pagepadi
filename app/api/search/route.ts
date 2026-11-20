import { route } from '@/lib/server/http'
import { search } from '@/lib/server/services/search'

/** Search readers, your communities and books: `/api/search?q=atomic`. */
export const GET = route(async ({ ctx, request }) => {
  const q = new URL(request.url).searchParams.get('q') ?? ''
  return search(ctx.db, ctx.user.id, q.slice(0, 80))
})
