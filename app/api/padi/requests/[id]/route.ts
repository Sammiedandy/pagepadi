import { route } from '@/lib/server/http'
import { respondToPadiRequest, withdrawPadiRequest } from '@/lib/server/services/social'
import { padiAction } from '@/lib/validation'

/** Accept or decline a request sent to you, or withdraw one you sent. */
export const PATCH = route<{ id: string }, typeof padiAction>(async ({ ctx, params, body }) => {
  const request =
    body.action === 'withdraw'
      ? await withdrawPadiRequest(ctx.db, ctx.user.id, params.id)
      : await respondToPadiRequest(ctx.db, ctx.user.id, params.id, body.action)
  return { request }
}, padiAction)
