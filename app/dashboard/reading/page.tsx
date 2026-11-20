import type { Metadata } from 'next'
import { ReadingPage } from '@/components/reading-page'
import { requireReader } from '@/lib/server/page'
import { readingPageData } from '@/lib/server/services/dashboard'

export const metadata: Metadata = { title: 'Reading room' }

export default async function ReadingRoomPage() {
  const { db, user } = await requireReader()
  return <ReadingPage data={await readingPageData(db, user)} />
}
