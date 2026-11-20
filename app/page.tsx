import { SignupEntry, type InviteSearchParams } from '@/components/signup-entry'

export default function Page({ searchParams }: { searchParams: InviteSearchParams }) {
  return <SignupEntry searchParams={searchParams} />
}
