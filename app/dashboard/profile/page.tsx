import type { Metadata } from 'next'
import { ProfileView } from '@/components/pagepadi-views'
import { requireReader } from '@/lib/server/page'
import { profilePageData } from '@/lib/server/services/dashboard'

export const metadata: Metadata = { title: 'Your profile' }

export default async function ProfilePage() {
  const { db, user } = await requireReader()
  return <ProfileView data={await profilePageData(db, user)} />
}
