import { route } from '@/lib/server/http'
import { dashboardData } from '@/lib/server/services/dashboard'

export const GET = route(async ({ ctx }) => dashboardData(ctx.db, ctx.user))
