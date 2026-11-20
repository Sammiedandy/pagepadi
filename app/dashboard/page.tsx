import { redirect } from 'next/navigation'
import { HomeView } from '@/components/home-view'
import { requireReader } from '@/lib/server/page'
import { homeData } from '@/lib/server/services/dashboard'

type HomePageProps = { searchParams: Promise<{ invite?: string | string[] }> }

export default async function DashboardHomePage({ searchParams }: HomePageProps) {
  const params = await searchParams
  const invite = (Array.isArray(params.invite) ? params.invite[0] : params.invite)?.slice(0, 32)
  // Invite links land in the community section with the code filled in.
  if (invite) redirect(`/dashboard/community?invite=${encodeURIComponent(invite)}`)

  const { db, user } = await requireReader()
  return <HomeView data={await homeData(db, user)} />
}
