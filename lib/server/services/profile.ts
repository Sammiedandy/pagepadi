import { and, desc, eq, sql } from 'drizzle-orm'
import type { Database } from '../db'
import { book, profile, user } from '../db/schema'
import { isValidTimeZone } from './time'

export type ProfileRow = typeof profile.$inferSelect

/** Records activity for the "online" dots, at most once every two minutes per reader. */
export async function touchLastSeen(db: Database, userId: string) {
  await db
    .insert(profile)
    .values({ userId, lastSeenAt: new Date() })
    .onConflictDoUpdate({
      target: profile.userId,
      set: { lastSeenAt: new Date() },
      setWhere: sql`${profile.lastSeenAt} is null or ${profile.lastSeenAt} < now() - interval '2 minutes'`,
    })
}

export async function getProfile(db: Database, userId: string): Promise<ProfileRow> {
  const [row] = await db.select().from(profile).where(eq(profile.userId, userId)).limit(1)
  if (row) return row
  const [created] = await db.insert(profile).values({ userId }).onConflictDoNothing().returning()
  return created ?? (await db.select().from(profile).where(eq(profile.userId, userId)))[0]
}

export type ProfileUpdate = {
  name?: string
  bio?: string
  location?: string
  dailyTarget?: number
  targetUnit?: 'pages' | 'minutes'
  interests?: string[]
  timezone?: string
  completeOnboarding?: boolean
  currentBook?: { title: string; author?: string; totalPages?: number | null; currentPage?: number }
}

export async function updateProfile(db: Database, userId: string, input: ProfileUpdate) {
  await getProfile(db, userId)
  if (input.name !== undefined) await db.update(user).set({ name: input.name }).where(eq(user.id, userId))

  const changes: Partial<typeof profile.$inferInsert> = {}
  if (input.bio !== undefined) changes.bio = input.bio
  if (input.location !== undefined) changes.location = input.location
  if (input.dailyTarget !== undefined) changes.dailyTarget = input.dailyTarget
  if (input.targetUnit !== undefined) changes.targetUnit = input.targetUnit
  if (input.interests !== undefined) changes.interests = [...new Set(input.interests)]
  if (input.timezone !== undefined && isValidTimeZone(input.timezone)) changes.timezone = input.timezone
  if (input.completeOnboarding) changes.onboardedAt = new Date()
  if (Object.keys(changes).length) await db.update(profile).set(changes).where(eq(profile.userId, userId))

  if (input.currentBook) await setCurrentBook(db, userId, input.currentBook)
}

/** The book being read now: the most recently started one that is not finished. */
export async function getCurrentBook(db: Database, userId: string) {
  const [row] = await db
    .select()
    .from(book)
    .where(and(eq(book.userId, userId), eq(book.status, 'reading')))
    .orderBy(desc(book.startedAt))
    .limit(1)
  return row ?? null
}

export async function setCurrentBook(
  db: Database,
  userId: string,
  input: { title: string; author?: string; totalPages?: number | null; currentPage?: number },
) {
  const current = await getCurrentBook(db, userId)
  if (current && current.title.toLowerCase() === input.title.toLowerCase()) {
    const [updated] = await db
      .update(book)
      .set({
        author: input.author ?? current.author,
        totalPages: input.totalPages === undefined ? current.totalPages : input.totalPages,
        currentPage: input.currentPage ?? current.currentPage,
      })
      .where(eq(book.id, current.id))
      .returning()
    return updated
  }
  const [created] = await db
    .insert(book)
    .values({ userId, title: input.title, author: input.author ?? '', totalPages: input.totalPages ?? null, currentPage: input.currentPage ?? 0 })
    .returning()
  return created
}

export async function finishCurrentBook(db: Database, userId: string) {
  const current = await getCurrentBook(db, userId)
  if (!current) return null
  const [finished] = await db
    .update(book)
    .set({ status: 'finished', finishedAt: new Date(), currentPage: current.totalPages ?? current.currentPage })
    .where(eq(book.id, current.id))
    .returning()
  return finished
}

export async function finishedBooks(db: Database, userId: string) {
  return db
    .select({ id: book.id, title: book.title, author: book.author, finishedAt: book.finishedAt })
    .from(book)
    .where(and(eq(book.userId, userId), eq(book.status, 'finished')))
    .orderBy(desc(book.finishedAt))
}
