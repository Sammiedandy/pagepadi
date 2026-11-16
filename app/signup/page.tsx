import type { Metadata } from 'next'
import { PagePadiSignup } from '@/components/pagepadi-signup'

export const metadata: Metadata = {
  title: 'Join PagePadi — build a reading habit together',
  description: 'Find your reading partner, set a gentle daily goal, and keep your book club in sync with PagePadi.',
}

type SignupPageProps = { searchParams: Promise<{ invite?: string | string[] }> }

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams
  const invite = Array.isArray(params.invite) ? params.invite[0] ?? '' : params.invite ?? ''
  return <PagePadiSignup initialInviteCode={invite} />
}
