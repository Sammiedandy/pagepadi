import { and, desc, eq, gte, inArray, ne, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type { Database } from '../db'
import { comment, communityMember, nudge, padiRequest, profile, reaction, readingSession, user } from '../db/schema'
import { badRequest, conflict, forbidden, notFound } from '../http-errors'
import { getCurrentBook, getProfile } from './profile'
import { duoStreak, todayTotals } from './reading'
import { isOnline } from './time'

/* ------------------------------- Padi pair ------------------------------- */

/** The accepted Padi request that pairs this reader with someone, if any. */
export async function activePair(db: Database, userId: string) {
  const [row] = await db
    .select()
    .from(padiRequest)
    .where(and(eq(padiRequest.status, 'accepted'), or(eq(padiRequest.fromUserId, userId), eq(padiRequest.toUserId, userId))))
    .orderBy(desc(padiRequest.respondedAt))
    .limit(1)
  if (!row) return null
  return { requestId: row.id, partnerId: row.fromUserId === userId ? row.toUserId : row.fromUserId, since: row.respondedAt ?? row.createdAt }
}

/** Everyone whose reading this reader can see: their Padi plus people in their communities. */
export async function readingCircle(db: Database, userId: string) {
  const ids = new Set<string>()
  const pair = await activePair(db, userId)
  if (pair) ids.add(pair.partnerId)
  const mine = db.select({ id: communityMember.communityId }).from(communityMember).where(eq(communityMember.userId, userId))
  const coMembers = await db
    .selectDistinct({ userId: communityMember.userId })
    .from(communityMember)
    .where(and(inArray(communityMember.communityId, mine), ne(communityMember.userId, userId)))
  for (const m of coMembers) ids.add(m.userId)
  return [...ids]
}

async function assertInCircle(db: Database, userId: string, otherId: string) {
  if (otherId === userId) throw badRequest('That is you!')
  const circle = await readingCircle(db, userId)
  if (!circle.includes(otherId)) throw forbidden('You can only do that with readers in your circle.')
}

/* --------------------------------- Feed ---------------------------------- */

export async function buddyFeed(db: Database, userId: string, limit = 12): Promise<{ circleSize: number; onlineCount: number; items: FeedItem[] }> {
  const circle = await readingCircle(db, userId)
  if (!circle.length) return { circleSize: 0, onlineCount: 0, items: [] as FeedItem[] }

  const since = new Date(Date.now() - 14 * 86_400_000)
  const rows = await db
    .select({
      id: readingSession.id,
      userId: readingSession.userId,
      name: user.name,
      bookTitle: readingSession.bookTitle,
      pages: readingSession.pages,
      takeaway: readingSession.takeaway,
      createdAt: readingSession.createdAt,
      lastSeenAt: profile.lastSeenAt,
      reactions: sql<number>`(select count(*)::int from ${reaction} where ${reaction.sessionId} = ${readingSession.id})`,
      reacted: sql<boolean>`exists(select 1 from ${reaction} where ${reaction.sessionId} = ${readingSession.id} and ${reaction.userId} = ${userId})`,
      comments: sql<number>`(select count(*)::int from ${comment} where ${comment.sessionId} = ${readingSession.id})`,
    })
    .from(readingSession)
    .innerJoin(user, eq(user.id, readingSession.userId))
    .leftJoin(profile, eq(profile.userId, readingSession.userId))
    .where(and(inArray(readingSession.userId, circle), eq(readingSession.isPublic, true), gte(readingSession.createdAt, since)))
    .orderBy(desc(readingSession.createdAt))
    .limit(limit)

  const nudged = await nudgedToday(db, userId)
  const presence = await db.select({ userId: profile.userId, lastSeenAt: profile.lastSeenAt }).from(profile).where(inArray(profile.userId, circle))
  const now = Date.now()

  const items = rows.map((r) => ({
    id: r.id,
    userId: r.userId,
    name: r.name,
    bookTitle: r.bookTitle,
    pages: r.pages,
    note: r.takeaway,
    createdAt: r.createdAt.toISOString(),
    online: isOnline(r.lastSeenAt, now),
    readingNow: now - r.createdAt.getTime() < 15 * 60_000,
    reactions: Number(r.reactions),
    reacted: Boolean(r.reacted),
    comments: Number(r.comments),
    nudged: nudged.has(r.userId),
  }))
  return { circleSize: circle.length, onlineCount: presence.filter((p) => isOnline(p.lastSeenAt, now)).length, items }
}

export type FeedItem = {
  id: string
  userId: string
  name: string
  bookTitle: string
  pages: number
  note: string
  createdAt: string
  online: boolean
  readingNow: boolean
  reactions: number
  reacted: boolean
  comments: number
  nudged: boolean
}

/** A reading update this reader may see: their own, or a public one from their circle. */
async function visibleSession(db: Database, userId: string, sessionId: string) {
  const [target] = await db.select().from(readingSession).where(eq(readingSession.id, sessionId)).limit(1)
  if (!target || (!target.isPublic && target.userId !== userId)) throw notFound('That reading update no longer exists.')
  if (target.userId !== userId) await assertInCircle(db, userId, target.userId)
  return target
}

export async function setReaction(db: Database, userId: string, sessionId: string, on: boolean) {
  await visibleSession(db, userId, sessionId)

  if (on) await db.insert(reaction).values({ sessionId, userId }).onConflictDoNothing()
  else await db.delete(reaction).where(and(eq(reaction.sessionId, sessionId), eq(reaction.userId, userId)))

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(reaction).where(eq(reaction.sessionId, sessionId))
  return { reacted: on, reactions: Number(count) }
}

/* -------------------------------- Comments ------------------------------- */

export type CommentItem = { id: string; userId: string; name: string; body: string; createdAt: string; isMine: boolean }

export async function listComments(db: Database, userId: string, sessionId: string): Promise<CommentItem[]> {
  await visibleSession(db, userId, sessionId)
  const rows = await db
    .select({ id: comment.id, userId: comment.userId, name: user.name, body: comment.body, createdAt: comment.createdAt })
    .from(comment)
    .innerJoin(user, eq(user.id, comment.userId))
    .where(eq(comment.sessionId, sessionId))
    .orderBy(comment.createdAt)
    .limit(100)
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString(), isMine: r.userId === userId }))
}

export async function addComment(db: Database, userId: string, sessionId: string, body: string): Promise<CommentItem> {
  await visibleSession(db, userId, sessionId)
  const [created] = await db.insert(comment).values({ sessionId, userId, body }).returning()
  const [me] = await db.select({ name: user.name }).from(user).where(eq(user.id, userId))
  return { id: created.id, userId, name: me.name, body: created.body, createdAt: created.createdAt.toISOString(), isMine: true }
}

/** Authors can delete their comment; the session's owner can remove any comment on it. */
export async function deleteComment(db: Database, userId: string, commentId: string) {
  const [row] = await db
    .select({ id: comment.id, authorId: comment.userId, ownerId: readingSession.userId })
    .from(comment)
    .innerJoin(readingSession, eq(readingSession.id, comment.sessionId))
    .where(eq(comment.id, commentId))
  if (!row) throw notFound('That comment no longer exists.')
  if (row.authorId !== userId && row.ownerId !== userId) throw forbidden('You can only delete your own comments.')
  await db.delete(comment).where(eq(comment.id, commentId))
}

/* -------------------------------- Nudges --------------------------------- */

async function nudgedToday(db: Database, userId: string) {
  const rows = await db
    .select({ toUserId: nudge.toUserId })
    .from(nudge)
    .where(and(eq(nudge.fromUserId, userId), gte(nudge.createdAt, new Date(Date.now() - 20 * 3_600_000))))
  return new Set(rows.map((r) => r.toUserId))
}

export async function sendNudge(db: Database, userId: string, toUserId: string) {
  await assertInCircle(db, userId, toUserId)
  if ((await nudgedToday(db, userId)).has(toUserId)) throw conflict('You already nudged them today. Give them a little time.')
  await db.insert(nudge).values({ fromUserId: userId, toUserId })
}

/** Unread nudges, new comments on your sessions and pending Padi requests, for the bell in the top bar. */
export async function notifications(db: Database, userId: string) {
  const from = alias(user, 'from_user')
  const me = await getProfile(db, userId)
  const nudges = await db
    .select({ id: nudge.id, name: from.name, createdAt: nudge.createdAt })
    .from(nudge)
    .innerJoin(from, eq(from.id, nudge.fromUserId))
    .where(and(eq(nudge.toUserId, userId), sql`${nudge.readAt} is null`))
    .orderBy(desc(nudge.createdAt))
    .limit(20)
  const comments = await db
    .select({ id: comment.id, name: from.name, body: comment.body, bookTitle: readingSession.bookTitle, createdAt: comment.createdAt })
    .from(comment)
    .innerJoin(readingSession, eq(readingSession.id, comment.sessionId))
    .innerJoin(from, eq(from.id, comment.userId))
    .where(
      and(
        eq(readingSession.userId, userId),
        ne(comment.userId, userId),
        me.notificationsSeenAt ? gte(comment.createdAt, me.notificationsSeenAt) : gte(comment.createdAt, new Date(Date.now() - 7 * 86_400_000)),
      ),
    )
    .orderBy(desc(comment.createdAt))
    .limit(20)
  const [{ count: pendingRequests }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(padiRequest)
    .where(and(eq(padiRequest.toUserId, userId), eq(padiRequest.status, 'pending')))
  return {
    nudges: nudges.map((n) => ({ id: n.id, name: n.name, createdAt: n.createdAt.toISOString() })),
    comments: comments.map((c) => ({ id: c.id, name: c.name, body: c.body, bookTitle: c.bookTitle, createdAt: c.createdAt.toISOString() })),
    pendingRequests: Number(pendingRequests),
    unread: nudges.length + comments.length + Number(pendingRequests),
  }
}

/** Marks nudges read and moves the "seen" mark for comment notifications to now. */
export async function markNotificationsRead(db: Database, userId: string) {
  await db.update(nudge).set({ readAt: new Date() }).where(and(eq(nudge.toUserId, userId), sql`${nudge.readAt} is null`))
  await db.update(profile).set({ notificationsSeenAt: new Date() }).where(eq(profile.userId, userId))
}

/* ----------------------------- Padi matching ----------------------------- */

const sharedInterests = (a: string[], b: string[]) => {
  const mine = new Set(a.map((i) => i.toLowerCase()))
  return b.filter((i) => mine.has(i.toLowerCase()))
}

export async function padiOverview(db: Database, userId: string) {
  const me = await getProfile(db, userId)
  const pair = await activePair(db, userId)

  let partner = null
  if (pair) {
    const [p] = await db
      .select({ id: user.id, name: user.name, lastSeenAt: profile.lastSeenAt })
      .from(user)
      .leftJoin(profile, eq(profile.userId, user.id))
      .where(eq(user.id, pair.partnerId))
    const today = await todayTotals(db, [userId, pair.partnerId])
    partner = {
      id: p.id,
      name: p.name,
      online: isOnline(p.lastSeenAt),
      requestId: pair.requestId,
      duoStreak: await duoStreak(db, userId, pair.partnerId),
      progress: today.get(pair.partnerId) ?? null,
      myProgress: today.get(userId) ?? null,
      nudged: (await nudgedToday(db, userId)).has(pair.partnerId),
    }
  }

  const requester = alias(user, 'requester')
  const incomingRows = await db
    .select({ id: padiRequest.id, fromUserId: padiRequest.fromUserId, name: requester.name, interests: profile.interests })
    .from(padiRequest)
    .innerJoin(requester, eq(requester.id, padiRequest.fromUserId))
    .leftJoin(profile, eq(profile.userId, padiRequest.fromUserId))
    .where(and(eq(padiRequest.toUserId, userId), eq(padiRequest.status, 'pending')))
    .orderBy(desc(padiRequest.createdAt))
  const incoming = incomingRows.map((r) => ({ id: r.id, userId: r.fromUserId, name: r.name, sharedInterests: sharedInterests(me.interests, r.interests ?? []) }))

  const outgoing = await db
    .select({ id: padiRequest.id, toUserId: padiRequest.toUserId })
    .from(padiRequest)
    .where(and(eq(padiRequest.fromUserId, userId), eq(padiRequest.status, 'pending')))

  const exclude = new Set([userId, ...(pair ? [pair.partnerId] : []), ...incoming.map((i) => i.userId)])
  const candidates = await db
    .select({ id: user.id, name: user.name, location: profile.location, interests: profile.interests })
    .from(user)
    .innerJoin(profile, eq(profile.userId, user.id))
    .where(sql`${profile.onboardedAt} is not null`)
    .orderBy(desc(profile.lastSeenAt))
    .limit(200)

  const scored = candidates
    .filter((c) => !exclude.has(c.id))
    .map((c) => ({ ...c, shared: sharedInterests(me.interests, c.interests) }))
    .sort((a, b) => b.shared.length - a.shared.length)
    .slice(0, 6)

  const suggestions = await Promise.all(
    scored.map(async (c) => {
      const current = await getCurrentBook(db, c.id)
      const request = outgoing.find((o) => o.toUserId === c.id)
      return {
        id: c.id,
        name: c.name,
        location: c.location,
        interests: c.shared.length ? c.shared : c.interests.slice(0, 2),
        sharedCount: c.shared.length,
        currentBook: current?.title ?? null,
        pendingRequestId: request?.id ?? null,
      }
    }),
  )

  return { partner, incoming, suggestions }
}

export async function sendPadiRequest(db: Database, userId: string, toUserId: string) {
  if (toUserId === userId) throw badRequest('You cannot send a reading request to yourself.')
  const [target] = await db.select({ id: user.id }).from(user).where(eq(user.id, toUserId))
  if (!target) throw notFound('That reader could not be found.')

  const [theirs] = await db
    .select()
    .from(padiRequest)
    .where(and(eq(padiRequest.fromUserId, toUserId), eq(padiRequest.toUserId, userId), eq(padiRequest.status, 'pending')))
  if (theirs) return respondToPadiRequest(db, userId, theirs.id, 'accept')

  const [mine] = await db
    .select()
    .from(padiRequest)
    .where(and(eq(padiRequest.fromUserId, userId), eq(padiRequest.toUserId, toUserId), eq(padiRequest.status, 'pending')))
  if (mine) return { id: mine.id, status: mine.status }

  const [created] = await db.insert(padiRequest).values({ fromUserId: userId, toUserId }).returning()
  return { id: created.id, status: created.status }
}

export async function withdrawPadiRequest(db: Database, userId: string, requestId: string) {
  const [updated] = await db
    .update(padiRequest)
    .set({ status: 'withdrawn', respondedAt: new Date() })
    .where(and(eq(padiRequest.id, requestId), eq(padiRequest.fromUserId, userId), eq(padiRequest.status, 'pending')))
    .returning()
  if (!updated) throw notFound('That request is no longer pending.')
  return { id: updated.id, status: updated.status }
}

export async function respondToPadiRequest(db: Database, userId: string, requestId: string, action: 'accept' | 'decline') {
  const [request] = await db
    .select()
    .from(padiRequest)
    .where(and(eq(padiRequest.id, requestId), eq(padiRequest.toUserId, userId), eq(padiRequest.status, 'pending')))
  if (!request) throw notFound('That request is no longer pending.')

  if (action === 'accept') {
    // Each reader has one Padi at a time, so end any pairs either reader already has.
    for (const id of [userId, request.fromUserId]) {
      await db
        .update(padiRequest)
        .set({ status: 'ended' })
        .where(and(eq(padiRequest.status, 'accepted'), or(eq(padiRequest.fromUserId, id), eq(padiRequest.toUserId, id))))
    }
  }
  const [updated] = await db
    .update(padiRequest)
    .set({ status: action === 'accept' ? 'accepted' : 'declined', respondedAt: new Date() })
    .where(eq(padiRequest.id, requestId))
    .returning()
  return { id: updated.id, status: updated.status }
}

export async function endPair(db: Database, userId: string) {
  const pair = await activePair(db, userId)
  if (!pair) throw notFound('You do not have a reading Padi right now.')
  await db.update(padiRequest).set({ status: 'ended' }).where(eq(padiRequest.id, pair.requestId))
}
