import { route } from '@/lib/server/http'
import { communityDetail, setCommunityBook } from '@/lib/server/services/communities'
import { communityUpdate } from '@/lib/validation'

type Params = { id: string }

export const GET = route<Params>(async ({ ctx, params }) => ({ community: await communityDetail(ctx.db, ctx.user.id, params.id) }))

/** Admins: set the book the community is reading. */
export const PATCH = route<Params, typeof communityUpdate>(async ({ ctx, params, body }) => {
  await setCommunityBook(ctx.db, ctx.user.id, params.id, body.currentBook)
  return { community: await communityDetail(ctx.db, ctx.user.id, params.id) }
}, communityUpdate)
