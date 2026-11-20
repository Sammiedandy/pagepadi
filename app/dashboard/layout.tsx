import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { AppShell } from '@/components/app-shell'
import { requireReader } from '@/lib/server/page'
import { shellData } from '@/lib/server/services/dashboard'

// Every dashboard page is personal, so it is always rendered per request.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: { default: 'Your PagePadi dashboard', template: '%s · PagePadi' },
  description: 'Track your reading habit, check in with your Padi, and meet your book community.',
}

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const { db, user } = await requireReader()
  const shell = await shellData(db, user)
  return <AppShell shell={shell}>{children}</AppShell>
}
