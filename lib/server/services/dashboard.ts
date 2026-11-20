import type { SessionUser } from '../auth'
import type { Database } from '../db'
import { listCommunities } from './communities'
import { finishedBooks, getCurrentBook, getProfile, type ProfileRow } from './profile'
import { readingStats, sessionHistory } from './reading'
import { buddyFeed, notifications, padiOverview } from './social'

function meView(me: SessionUser, profile: ProfileRow) {
  return {
    id: me.id,
    name: me.name,
    email: me.email,
    bio: profile.bio,
    location: profile.location,
    interests: profile.interests,
    dailyTarget: profile.dailyTarget,
    targetUnit: profile.targetUnit,
    timezone: profile.timezone,
    onboarded: !!profile.onboardedAt,
  }
}

async function currentBookView(db: Database, userId: string) {
  const current = await getCurrentBook(db, userId)
  return current
    ? { id: current.id, title: current.title, author: current.author, totalPages: current.totalPages, currentPage: current.currentPage }
    : null
}

async function shelfView(db: Database, userId: string) {
  return (await finishedBooks(db, userId)).map((b) => ({ ...b, finishedAt: b.finishedAt?.toISOString() ?? null }))
}

/** What the sidebar and top bar need on every dashboard page. */
export async function shellData(db: Database, me: SessionUser) {
  const [profile, communities, inbox] = await Promise.all([getProfile(db, me.id), listCommunities(db, me.id), notifications(db, me.id)])
  return { me: meView(me, profile), club: communities[0] ?? null, notifications: inbox }
}

export async function homeData(db: Database, me: SessionUser) {
  const [currentBook, stats, feed] = await Promise.all([currentBookView(db, me.id), readingStats(db, me.id), buddyFeed(db, me.id, 3)])
  return { currentBook, stats, feed }
}

export async function readingPageData(db: Database, me: SessionUser) {
  const [currentBook, stats, history, shelf] = await Promise.all([
    currentBookView(db, me.id),
    readingStats(db, me.id),
    sessionHistory(db, me.id, { limit: 15 }),
    shelfView(db, me.id),
  ])
  return { currentBook, stats, history, finishedBooks: shelf }
}

export async function profilePageData(db: Database, me: SessionUser) {
  const [profile, currentBook, shelf, stats, communities] = await Promise.all([
    getProfile(db, me.id),
    currentBookView(db, me.id),
    shelfView(db, me.id),
    readingStats(db, me.id),
    listCommunities(db, me.id),
  ])
  return { me: meView(me, profile), currentBook, finishedBooks: shelf, stats, communities }
}

/** Everything at once, for API clients (`GET /api/dashboard`). */
export async function dashboardData(db: Database, me: SessionUser) {
  const [profile, currentBook, shelf, stats, feed, padi, communities, inbox] = await Promise.all([
    getProfile(db, me.id),
    currentBookView(db, me.id),
    shelfView(db, me.id),
    readingStats(db, me.id),
    buddyFeed(db, me.id, 12),
    padiOverview(db, me.id),
    listCommunities(db, me.id),
    notifications(db, me.id),
  ])
  return { me: meView(me, profile), currentBook, finishedBooks: shelf, stats, feed, padi, communities, notifications: inbox }
}

export type DashboardData = Awaited<ReturnType<typeof dashboardData>>
export type ShellData = Awaited<ReturnType<typeof shellData>>
export type HomeData = Awaited<ReturnType<typeof homeData>>
export type ReadingPageData = Awaited<ReturnType<typeof readingPageData>>
export type ProfilePageData = Awaited<ReturnType<typeof profilePageData>>
