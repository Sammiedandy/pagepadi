import { PagePadiSignup } from '@/components/pagepadi-signup'

type PageProps = { searchParams: Promise<{ invite?: string | string[] }> }

export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams
  const invite = Array.isArray(params.invite) ? params.invite[0] ?? '' : params.invite ?? ''
  return <PagePadiSignup initialInviteCode={invite} />
}
