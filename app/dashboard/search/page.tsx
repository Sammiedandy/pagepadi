import type { Metadata } from 'next'
import { SearchView } from '@/components/search-view'
import { requireReader } from '@/lib/server/page'
import { search } from '@/lib/server/services/search'

export const metadata: Metadata = { title: 'Search' }

type SearchPageProps = { searchParams: Promise<{ q?: string | string[] }> }

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams
  const q = (Array.isArray(params.q) ? params.q[0] : params.q)?.slice(0, 80) ?? ''
  const { db, user } = await requireReader()
  return <SearchView results={await search(db, user.id, q)} />
}
