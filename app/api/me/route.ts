import { route } from '@/lib/server/http'
import { dashboardData } from '@/lib/server/services/dashboard'
import { updateProfile } from '@/lib/server/services/profile'
import { profileUpdate } from '@/lib/validation'

/** The signed-in reader's profile, stats and current book. */
export const GET = route(async ({ ctx }) => {
  const data = await dashboardData(ctx.db, ctx.user)
  return { me: data.me, currentBook: data.currentBook, finishedBooks: data.finishedBooks, stats: data.stats }
})

/** Update profile details, reading goal, interests or current book. */
export const PATCH = route(async ({ ctx, body }) => {
  await updateProfile(ctx.db, ctx.user.id, body)
  return { ok: true }
}, profileUpdate)
