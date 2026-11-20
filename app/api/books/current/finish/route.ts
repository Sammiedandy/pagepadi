import { notFound, route } from '@/lib/server/http'
import { finishCurrentBook } from '@/lib/server/services/profile'

/** Move the current book onto the bookshelf. */
export const POST = route(async ({ ctx }) => {
  const book = await finishCurrentBook(ctx.db, ctx.user.id)
  if (!book) throw notFound('You are not reading a book right now.')
  return { book }
})
