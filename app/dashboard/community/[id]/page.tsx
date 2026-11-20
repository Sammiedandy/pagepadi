import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CommunityDetailView } from '@/components/pagepadi-views'
import { HttpError } from '@/lib/server/http-errors'
import { requireReader } from '@/lib/server/page'
import { communityDetail } from '@/lib/server/services/communities'

type Params = { params: Promise<{ id: string }> }

async function load(id: string) {
  const { db, user } = await requireReader()
  try {
    return await communityDetail(db, user.id, id)
  } catch (error) {
    // Not a member, or it doesn't exist: show the 404 page rather than leaking which.
    if (error instanceof HttpError) notFound()
    throw error
  }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const community = await load((await params).id)
  return { title: community.name }
}

export default async function CommunityDetailPage({ params }: Params) {
  const community = await load((await params).id)
  return <CommunityDetailView key={community.id} community={community} />
}
