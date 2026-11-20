import 'server-only'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { getCurrentUser } from './auth'
import { getDb } from './db'
import { getProfile, touchLastSeen } from './services/profile'

/**
 * For dashboard pages: the database and signed-in reader.
 * Sends signed-out readers to /signup and readers who haven't finished setup back to it.
 */
export const requireReader = cache(async () => {
  const user = await getCurrentUser()
  if (!user) redirect('/signup')
  const db = await getDb()
  const profile = await getProfile(db, user.id)
  if (!profile.onboardedAt) redirect('/signup')
  await touchLastSeen(db, user.id)
  return { db, user }
})
