import { and, desc, eq, ilike, inArray, ne, or, sql } from 'drizzle-orm'
import type { Database } from '../db'
import { book, community, communityMember, profile, user } from '../db/schema'
import { readingCircle } from './social'

const escapeLike = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`)

/**
 * Finds readers, your communities and books matching `query`.
 * Communities are private, so only ones you belong to are searched.
 * Books come from your own shelf and from what your circle is reading.
 */
export async function search(db: Database, userId: string, query: string) {
  const q = query.trim()
  if (q.length < 2) return { query: q, readers: [], communities: [], books: [] }
  const pattern = `%${escapeLike(q)}%`

  const readers = await db
    .select({ id: user.id, name: user.name, location: profile.location, interests: profile.interests })
    .from(user)
    .innerJoin(profile, eq(profile.userId, user.id))
    .where(and(ne(user.id, userId), sql`${profile.onboardedAt} is not null`, or(ilike(user.name, pattern), ilike(profile.location, pattern))))
    .orderBy(desc(profile.lastSeenAt))
    .limit(8)

  const communities = await db
    .select({ id: community.id, name: community.name, currentBook: community.currentBook, role: communityMember.role })
    .from(communityMember)
    .innerJoin(community, eq(community.id, communityMember.communityId))
    .where(and(eq(communityMember.userId, userId), or(ilike(community.name, pattern), ilike(community.currentBook, pattern))))
    .limit(8)

  const circle = await readingCircle(db, userId)
  const owners = [userId, ...circle]
  const bookRows = await db
    .select({ title: book.title, author: book.author, userId: book.userId, name: user.name, status: book.status })
    .from(book)
    .innerJoin(user, eq(user.id, book.userId))
    .where(and(inArray(book.userId, owners), or(ilike(book.title, pattern), ilike(book.author, pattern))))
    .orderBy(desc(book.startedAt))
    .limit(40)

  // One row per title, listing who in your circle has it.
  const byTitle = new Map<string, { title: string; author: string; readers: string[]; mine: boolean }>()
  for (const row of bookRows) {
    const key = row.title.toLowerCase()
    const entry = byTitle.get(key) ?? { title: row.title, author: row.author, readers: [], mine: false }
    if (row.userId === userId) entry.mine = true
    else if (!entry.readers.includes(row.name)) entry.readers.push(row.name)
    if (!entry.author && row.author) entry.author = row.author
    byTitle.set(key, entry)
  }

  return { query: q, readers, communities, books: [...byTitle.values()].slice(0, 8) }
}

export type SearchResults = Awaited<ReturnType<typeof search>>
