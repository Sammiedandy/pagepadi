import type { Metadata } from 'next'
import { PagePadiDashboard } from '@/components/pagepadi-dashboard'

export const metadata: Metadata = {
  title: 'Your PagePadi dashboard',
  description: 'Track your reading habit, check in with your Padi, and meet your book community.',
}

export default function DashboardPage() {
  return <PagePadiDashboard />
}
