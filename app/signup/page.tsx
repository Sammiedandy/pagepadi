import type { Metadata } from 'next'
import { SignupEntry, type InviteSearchParams } from '@/components/signup-entry'

export const metadata: Metadata = {
  title: 'Join PagePadi — build a reading habit together',
  description: 'Find your reading partner, set a gentle daily goal, and keep your book club in sync with PagePadi.',
}

export default function SignupPage({ searchParams }: { searchParams: InviteSearchParams }) {
  return <SignupEntry searchParams={searchParams} />
}
