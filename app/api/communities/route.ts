import { route } from '@/lib/server/http'
import { createCommunity, listCommunities } from '@/lib/server/services/communities'
import { communityCreate } from '@/lib/validation'

export const GET = route(async ({ ctx }) => ({ communities: await listCommunities(ctx.db, ctx.user.id) }))

/** Start a community. You become its admin and get an invite code to share. */
export const POST = route(async ({ ctx, body }) => {
  const community = await createCommunity(ctx.db, ctx.user.id, body)
  return Response.json({ community }, { status: 201 })
}, communityCreate)
