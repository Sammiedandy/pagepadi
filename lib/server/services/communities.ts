import { and, asc, count, eq, inArray, or, sql } from 'drizzle-orm'
import type { Database } from '../db'
import { book, community, communityMember, communityPair, nomination, pollVote, profile, user } from '../db/schema'
import { badRequest, conflict, forbidden, notFound } from '../http-errors'
import { isOnline } from './time'

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generateInviteCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
}

export const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')

async function membership(db: Database, userId: string, communityId: string) {
  const [m] = await db
    .select({ role: communityMember.role })
    .from(communityMember)
    .where(and(eq(communityMember.communityId, communityId), eq(communityMember.userId, userId)))
  if (!m) throw notFound('That community could not be found, or you are not a member.')
  return m
}

async function requireAdmin(db: Database, userId: string, communityId: string) {
  const m = await membership(db, userId, communityId)
  if (m.role !== 'admin') throw forbidden('Only community admins can do that.')
}

export async function listCommunities(db: Database, userId: string) {
  const rows = await db
    .select({ id: community.id, name: community.name, currentBook: community.currentBook, role: communityMember.role, inviteCode: community.inviteCode })
    .from(communityMember)
    .innerJoin(community, eq(community.id, communityMember.communityId))
    .where(eq(communityMember.userId, userId))
    .orderBy(asc(communityMember.role), asc(communityMember.joinedAt), asc(community.name))
  if (!rows.length) return []

  const members = await db
    .select({ communityId: communityMember.communityId, lastSeenAt: profile.lastSeenAt })
    .from(communityMember)
    .leftJoin(profile, eq(profile.userId, communityMember.userId))
    .where(inArray(communityMember.communityId, rows.map((r) => r.id)))
  const now = Date.now()
  return rows.map((r) => {
    const mine = members.filter((m) => m.communityId === r.id)
    return { ...r, members: mine.length, online: mine.filter((m) => isOnline(m.lastSeenAt, now)).length }
  })
}

export async function createCommunity(db: Database, userId: string, input: { name: string; currentBook?: string }) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const [created] = await db
      .insert(community)
      .values({ name: input.name, currentBook: input.currentBook ?? '', inviteCode: generateInviteCode(), createdBy: userId })
      .onConflictDoNothing()
      .returning()
    if (created) {
      await db.insert(communityMember).values({ communityId: created.id, userId, role: 'admin' })
      return created
    }
  }
  throw new Error('Could not generate a unique invite code.')
}

export async function joinCommunity(db: Database, userId: string, rawCode: string) {
  const code = normalizeCode(rawCode)
  const [target] = await db.select().from(community).where(eq(community.inviteCode, code))
  if (!target) throw notFound('That invite code is not active. Check it with your organizer.')
  const inserted = await db.insert(communityMember).values({ communityId: target.id, userId }).onConflictDoNothing().returning()
  if (!inserted.length) throw conflict(`You are already in ${target.name}.`)
  return { id: target.id, name: target.name }
}

export async function leaveCommunity(db: Database, userId: string, communityId: string) {
  const { role } = await membership(db, userId, communityId)
  await db.delete(communityMember).where(and(eq(communityMember.communityId, communityId), eq(communityMember.userId, userId)))
  await db
    .delete(communityPair)
    .where(and(eq(communityPair.communityId, communityId), or(eq(communityPair.userA, userId), eq(communityPair.userB, userId))))

  const remaining = await db
    .select({ userId: communityMember.userId, role: communityMember.role })
    .from(communityMember)
    .where(eq(communityMember.communityId, communityId))
    .orderBy(asc(communityMember.joinedAt))
  if (!remaining.length) {
    await db.delete(community).where(eq(community.id, communityId))
  } else if (role === 'admin' && !remaining.some((m) => m.role === 'admin')) {
    // Hand the community to its longest-standing member so it is never left without an admin.
    await db
      .update(communityMember)
      .set({ role: 'admin' })
      .where(and(eq(communityMember.communityId, communityId), eq(communityMember.userId, remaining[0].userId)))
  }
}

export async function communityDetail(db: Database, userId: string, communityId: string) {
  const { role } = await membership(db, userId, communityId)
  const [c] = await db.select().from(community).where(eq(community.id, communityId))

  const memberRows = await db
    .select({ id: user.id, name: user.name, role: communityMember.role, lastSeenAt: profile.lastSeenAt })
    .from(communityMember)
    .innerJoin(user, eq(user.id, communityMember.userId))
    .leftJoin(profile, eq(profile.userId, communityMember.userId))
    .where(eq(communityMember.communityId, communityId))
    .orderBy(asc(communityMember.joinedAt))

  const pairs = await db.select().from(communityPair).where(eq(communityPair.communityId, communityId))
  const myPair = pairs.find((p) => p.userA === userId || p.userB === userId)
  const padiId = myPair ? (myPair.userA === userId ? myPair.userB : myPair.userA) : null

  // Where the group is in the shared book: the average page of members reading it.
  let progress = 0
  if (c.currentBook) {
    const [row] = await db
      .select({ avg: sql<number>`coalesce(round(avg(${book.currentPage})), 0)::int` })
      .from(book)
      .where(
        and(
          inArray(book.userId, memberRows.map((m) => m.id)),
          eq(book.status, 'reading'),
          sql`lower(${book.title}) = lower(${c.currentBook})`,
        ),
      )
    progress = Number(row?.avg ?? 0)
  }

  const noms = await db
    .select({ id: nomination.id, title: nomination.title, author: nomination.author, votes: count(pollVote.userId) })
    .from(nomination)
    .leftJoin(pollVote, eq(pollVote.nominationId, nomination.id))
    .where(eq(nomination.communityId, communityId))
    .groupBy(nomination.id)
    .orderBy(asc(nomination.createdAt), asc(nomination.id))
  const [myVote] = await db
    .select({ nominationId: pollVote.nominationId })
    .from(pollVote)
    .where(and(eq(pollVote.communityId, communityId), eq(pollVote.userId, userId)))

  const now = Date.now()
  return {
    id: c.id,
    name: c.name,
    inviteCode: c.inviteCode,
    currentBook: c.currentBook,
    progress,
    pollOpen: c.pollOpen,
    role,
    members: memberRows.map((m) => ({
      id: m.id,
      name: m.name,
      role: m.role,
      online: isOnline(m.lastSeenAt, now),
      isMe: m.id === userId,
      isMyPadi: m.id === padiId,
    })),
    padi: padiId ? (memberRows.find((m) => m.id === padiId)?.name ?? null) : null,
    nominations: noms.map((n) => ({ ...n, votes: Number(n.votes) })),
    myVote: myVote?.nominationId ?? null,
  }
}

export type CommunityDetail = Awaited<ReturnType<typeof communityDetail>>

export async function setCommunityBook(db: Database, userId: string, communityId: string, title: string) {
  await requireAdmin(db, userId, communityId)
  await db.update(community).set({ currentBook: title }).where(eq(community.id, communityId))
}

export async function nominateBook(db: Database, userId: string, communityId: string, input: { title: string; author?: string }) {
  await membership(db, userId, communityId)
  const [c] = await db.select({ pollOpen: community.pollOpen }).from(community).where(eq(community.id, communityId))
  if (!c.pollOpen) throw badRequest('The poll is closed. Ask your admin to open a new one.')
  const created = await db
    .insert(nomination)
    .values({ communityId, title: input.title, author: input.author || 'Community nomination', nominatedBy: userId })
    .onConflictDoNothing()
    .returning()
  if (!created.length) throw conflict('That book is already in the poll.')
  return created[0]
}

export async function castVote(db: Database, userId: string, communityId: string, nominationId: string | null) {
  await membership(db, userId, communityId)
  const [c] = await db.select({ pollOpen: community.pollOpen }).from(community).where(eq(community.id, communityId))
  if (!c.pollOpen) throw badRequest('The poll is closed.')
  if (nominationId === null) {
    await db.delete(pollVote).where(and(eq(pollVote.communityId, communityId), eq(pollVote.userId, userId)))
    return
  }
  const [n] = await db.select().from(nomination).where(and(eq(nomination.id, nominationId), eq(nomination.communityId, communityId)))
  if (!n) throw notFound('That book is not in this poll.')
  await db
    .insert(pollVote)
    .values({ communityId, userId, nominationId })
    .onConflictDoUpdate({ target: [pollVote.communityId, pollVote.userId], set: { nominationId, createdAt: new Date() } })
}

/** Closes the poll and makes the most-voted book (earliest nominated on a tie) the community book. */
export async function closePoll(db: Database, userId: string, communityId: string) {
  await requireAdmin(db, userId, communityId)
  const [winner] = await db
    .select({ title: nomination.title, votes: count(pollVote.userId) })
    .from(nomination)
    .leftJoin(pollVote, eq(pollVote.nominationId, nomination.id))
    .where(eq(nomination.communityId, communityId))
    .groupBy(nomination.id)
    .orderBy(sql`count(${pollVote.userId}) desc`, asc(nomination.createdAt), asc(nomination.id))
    .limit(1)
  await db
    .update(community)
    .set({ pollOpen: false, ...(winner ? { currentBook: winner.title } : {}) })
    .where(eq(community.id, communityId))
  return { winner: winner?.title ?? null }
}

/** Starts a fresh poll: clears old nominations and votes. */
export async function openPoll(db: Database, userId: string, communityId: string) {
  await requireAdmin(db, userId, communityId)
  await db.delete(nomination).where(eq(nomination.communityId, communityId))
  await db.update(community).set({ pollOpen: true }).where(eq(community.id, communityId))
}

/** Randomly re-pairs members. With an odd count, one reader sits out until the next shuffle. */
export async function shufflePairs(db: Database, userId: string, communityId: string) {
  await requireAdmin(db, userId, communityId)
  const members = await db.select({ userId: communityMember.userId }).from(communityMember).where(eq(communityMember.communityId, communityId))
  const ids = members.map((m) => m.userId)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1)
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  await db.delete(communityPair).where(eq(communityPair.communityId, communityId))
  const pairs = []
  for (let i = 0; i + 1 < ids.length; i += 2) pairs.push({ communityId, userA: ids[i], userB: ids[i + 1] })
  if (pairs.length) await db.insert(communityPair).values(pairs)
  return { pairs: pairs.length }
}
