import { route } from '@/lib/server/http'
import { setCurrentBook } from '@/lib/server/services/profile'
import { bookInput } from '@/lib/validation'

/** Start a new book, or update the one being read now. */
export const PUT = route(async ({ ctx, body }) => ({ book: await setCurrentBook(ctx.db, ctx.user.id, body) }), bookInput)
