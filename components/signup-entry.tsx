import { redirect } from 'next/navigation'
import { PagePadiSignup } from '@/components/pagepadi-signup'
import { getCurrentUser } from '@/lib/server/auth'
import { getDb } from '@/lib/server/db'
import { getProfile } from '@/lib/server/services/profile'

export type InviteSearchParams = Promise<{ invite?: string | string[] }>

/** Signup/landing page: sends set-up readers to the dashboard and half-set-up readers to the setup step. */
export async function SignupEntry({ searchParams }: { searchParams: InviteSearchParams }) {
  const params = await searchParams
  const invite = (Array.isArray(params.invite) ? params.invite[0] : params.invite)?.slice(0, 32) ?? ''

  const user = await getCurrentUser()
  if (user) {
    const profile = await getProfile(await getDb(), user.id)
    if (profile.onboardedAt) redirect(invite ? `/dashboard?invite=${encodeURIComponent(invite)}` : '/dashboard')
    return <PagePadiSignup initialInviteCode={invite} initialStage="setup" initialName={user.name} />
  }
  return <PagePadiSignup initialInviteCode={invite} />
}
