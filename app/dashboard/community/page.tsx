import type { Metadata } from 'next'
import { BookCommunityView } from '@/components/pagepadi-views'
import { requireReader } from '@/lib/server/page'
import { listCommunities } from '@/lib/server/services/communities'

export const metadata: Metadata = { title: 'Book communities' }

type CommunityPageProps = { searchParams: Promise<{ invite?: string | string[] }> }

export default async function CommunityPage({ searchParams }: CommunityPageProps) {
  const params = await searchParams
  const invite = (Array.isArray(params.invite) ? params.invite[0] : params.invite)?.slice(0, 32) ?? ''
  const { db, user } = await requireReader()
  return <BookCommunityView communities={await listCommunities(db, user.id)} initialInviteCode={invite} />
}
