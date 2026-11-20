import { route } from '@/lib/server/http'
import { notifications } from '@/lib/server/services/social'

export const GET = route(async ({ ctx }) => notifications(ctx.db, ctx.user.id))
