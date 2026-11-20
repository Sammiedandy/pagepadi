import { and, desc, eq, gte, inArray, lt, sql } from 'drizzle-orm'
import type { Database } from '../db'
import { book, comment, profile, reaction, readingSession } from '../db/schema'
import { badRequest, notFound } from '../http-errors'
import { getCurrentBook, getProfile } from './profile'
import { addDays, currentStreak, dayKey, longestStreak, weekdayIndex } from './time'

export type LogSessionInput = { startPage: number; endPage: number; minutes: number; takeaway?: string; isPublic?: boolean }

export async function logSession(db: Database, userId: string, input: LogSessionInput) {
  const pages = input.endPage - input.startPage
  if (pages <= 0) throw badRequest('Add an ending page after your starting page.')

  const current = await getCurrentBook(db, userId)
  if (current?.totalPages && input.endPage > current.totalPages) {
    throw badRequest(`${current.title} has ${current.totalPages} pages. Check your ending page.`)
  }

  const [created] = await db
    .insert(readingSession)
    .values({
      userId,
      bookId: current?.id ?? null,
      bookTitle: current?.title ?? '',
      startPage: input.startPage,
      endPage: input.endPage,
      pages,
      minutes: input.minutes,
      takeaway: input.takeaway?.trim() ?? '',
      isPublic: input.isPublic ?? true,
    })
    .returning()

  if (current && input.endPage > current.currentPage) {
    await db.update(book).set({ currentPage: input.endPage }).where(eq(book.id, current.id))
  }
  return created
}

/** Your logged sessions, newest first, with a cursor for "load more". */
export async function sessionHistory(db: Database, userId: string, options: { before?: Date; limit?: number } = {}) {
  const limit = Math.min(options.limit ?? 20, 50)
  const rows = await db
    .select({
      id: readingSession.id,
      bookTitle: readingSession.bookTitle,
      startPage: readingSession.startPage,
      endPage: readingSession.endPage,
      pages: readingSession.pages,
      minutes: readingSession.minutes,
      takeaway: readingSession.takeaway,
      isPublic: readingSession.isPublic,
      createdAt: readingSession.createdAt,
      comments: sql<number>`(select count(*)::int from ${comment} where ${comment.sessionId} = ${readingSession.id})`,
      reactions: sql<number>`(select count(*)::int from ${reaction} where ${reaction.sessionId} = ${readingSession.id})`,
    })
    .from(readingSession)
    .where(options.before ? and(eq(readingSession.userId, userId), lt(readingSession.createdAt, options.before)) : eq(readingSession.userId, userId))
    .orderBy(desc(readingSession.createdAt))
    .limit(limit + 1)
  const items = rows.slice(0, limit).map((r) => ({ ...r, comments: Number(r.comments), reactions: Number(r.reactions), createdAt: r.createdAt.toISOString() }))
  return { items, nextCursor: rows.length > limit ? items[items.length - 1].createdAt : null }
}

export type HistoryItem = Awaited<ReturnType<typeof sessionHistory>>['items'][number]

/** Removes one of your own sessions. Streaks and totals are recalculated from what's left. */
export async function deleteSession(db: Database, userId: string, sessionId: string) {
  const deleted = await db
    .delete(readingSession)
    .where(and(eq(readingSession.id, sessionId), eq(readingSession.userId, userId)))
    .returning({ id: readingSession.id })
  if (!deleted.length) throw notFound('That session could not be found.')
}

type DayTotals = Map<string, { pages: number; minutes: number }>

async function dailyTotals(db: Database, userIds: string[], since?: Date) {
  if (!userIds.length) return new Map<string, DayTotals>()
  const profiles = await db
    .select({ userId: profile.userId, timezone: profile.timezone })
    .from(profile)
    .where(inArray(profile.userId, userIds))
  const tz = new Map(profiles.map((p) => [p.userId, p.timezone]))

  const where = since
    ? and(inArray(readingSession.userId, userIds), gte(readingSession.createdAt, since))
    : inArray(readingSession.userId, userIds)
  const rows = await db
    .select({ userId: readingSession.userId, pages: readingSession.pages, minutes: readingSession.minutes, createdAt: readingSession.createdAt })
    .from(readingSession)
    .where(where)

  const result = new Map<string, DayTotals>()
  for (const r of rows) {
    const key = dayKey(r.createdAt, tz.get(r.userId) ?? 'UTC')
    const days = result.get(r.userId) ?? new Map()
    const day = days.get(key) ?? { pages: 0, minutes: 0 }
    day.pages += r.pages
    day.minutes += r.minutes
    days.set(key, day)
    result.set(r.userId, days)
  }
  return result
}

/** Today's pages and minutes for each reader, in their own time zone. */
export async function todayTotals(db: Database, userIds: string[]) {
  const profiles = userIds.length
    ? await db.select({ userId: profile.userId, timezone: profile.timezone, dailyTarget: profile.dailyTarget, targetUnit: profile.targetUnit }).from(profile).where(inArray(profile.userId, userIds))
    : []
  const totals = await dailyTotals(db, userIds, new Date(Date.now() - 2 * 86_400_000))
  return new Map(
    profiles.map((p) => {
      const today = totals.get(p.userId)?.get(dayKey(new Date(), p.timezone)) ?? { pages: 0, minutes: 0 }
      const done = p.targetUnit === 'pages' ? today.pages : today.minutes
      return [p.userId, { ...today, target: p.dailyTarget, unit: p.targetUnit, metGoal: done >= p.dailyTarget }]
    }),
  )
}

export async function readingStats(db: Database, userId: string) {
  const me = await getProfile(db, userId)
  const days = (await dailyTotals(db, [userId])).get(userId) ?? new Map()
  const today = dayKey(new Date(), me.timezone)

  const sumSince = (daysBack: number) => {
    let pages = 0
    for (let i = 0; i < daysBack; i++) pages += days.get(addDays(today, -i))?.pages ?? 0
    return pages
  }

  let totalPages = 0
  let totalMinutes = 0
  for (const d of days.values()) {
    totalPages += d.pages
    totalMinutes += d.minutes
  }

  const active = new Set([...days.entries()].filter(([, d]) => d.pages > 0).map(([k]) => k))
  const monday = addDays(today, -weekdayIndex(today))
  const week = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, i) => {
    const key = addDays(monday, i)
    return { label, date: key, pages: days.get(key)?.pages ?? 0, isToday: key === today, isFuture: key > today }
  })

  const todayTotals = days.get(today) ?? { pages: 0, minutes: 0 }
  return {
    today: todayTotals,
    pagesThisWeek: sumSince(7),
    pagesThisMonth: sumSince(30),
    totalPages,
    totalMinutes,
    streak: currentStreak(active, today),
    longestStreak: longestStreak(active),
    week,
    goal: {
      target: me.dailyTarget,
      unit: me.targetUnit,
      done: me.targetUnit === 'pages' ? todayTotals.pages : todayTotals.minutes,
    },
  }
}

/** Consecutive days (ending today or yesterday) on which both readers met their daily goal. */
export async function duoStreak(db: Database, a: string, b: string) {
  const [pa, pb] = await Promise.all([getProfile(db, a), getProfile(db, b)])
  const totals = await dailyTotals(db, [a, b], new Date(Date.now() - 400 * 86_400_000))
  const met = (p: typeof pa) => {
    const set = new Set<string>()
    for (const [k, d] of totals.get(p.userId) ?? []) if ((p.targetUnit === 'pages' ? d.pages : d.minutes) >= p.dailyTarget) set.add(k)
    return set
  }
  const ma = met(pa)
  const both = new Set([...met(pb)].filter((k) => ma.has(k)))
  return currentStreak(both, dayKey(new Date(), pa.timezone))
}
