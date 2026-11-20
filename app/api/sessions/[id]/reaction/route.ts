import { route } from '@/lib/server/http'
import { setReaction } from '@/lib/server/services/social'

type Params = { id: string }

/** React to a buddy's reading update. */
export const PUT = route<Params>(async ({ ctx, params }) => setReaction(ctx.db, ctx.user.id, params.id, true))

/** Remove your reaction. */
export const DELETE = route<Params>(async ({ ctx, params }) => setReaction(ctx.db, ctx.user.id, params.id, false))
