import { route } from '@/lib/server/http'
import { shufflePairs } from '@/lib/server/services/communities'

/** Admins: shuffle the accountability pairs. */
export const POST = route<{ id: string }>(async ({ ctx, params }) => shufflePairs(ctx.db, ctx.user.id, params.id))
