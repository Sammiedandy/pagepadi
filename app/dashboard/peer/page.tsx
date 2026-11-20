import type { Metadata } from 'next'
import { PeerHubView } from '@/components/pagepadi-views'
import { requireReader } from '@/lib/server/page'
import { padiOverview } from '@/lib/server/services/social'

export const metadata: Metadata = { title: 'Reading Padi' }

export default async function PeerPage() {
  const { db, user } = await requireReader()
  return <PeerHubView padi={await padiOverview(db, user.id)} />
}
