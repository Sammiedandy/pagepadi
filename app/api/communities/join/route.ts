import { route } from '@/lib/server/http'
import { joinCommunity } from '@/lib/server/services/communities'
import { communityJoin } from '@/lib/validation'

export const POST = route(async ({ ctx, body }) => ({ community: await joinCommunity(ctx.db, ctx.user.id, body.code) }), communityJoin)
