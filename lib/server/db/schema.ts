import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

const id = () => text('id').primaryKey().$defaultFn(() => crypto.randomUUID())
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())

/* ------------------------------------------------------------------ */
/* Better Auth tables (names and fields follow Better Auth's defaults) */
/* ------------------------------------------------------------------ */

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    token: text('token').notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (t) => [index('session_user_idx').on(t.userId)],
)

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    password: text('password'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('account_user_idx').on(t.userId)],
)

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

/* ------------------------------------------------------------------ */
/* PagePadi domain                                                     */
/* ------------------------------------------------------------------ */

export const targetUnit = pgEnum('target_unit', ['pages', 'minutes'])
export const bookStatus = pgEnum('book_status', ['reading', 'finished'])
export const memberRole = pgEnum('member_role', ['admin', 'member'])
export const padiRequestStatus = pgEnum('padi_request_status', ['pending', 'accepted', 'declined', 'withdrawn', 'ended'])

/** Reading preferences and public profile details, one row per user. */
export const profile = pgTable('profile', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  bio: text('bio').notNull().default(''),
  location: text('location').notNull().default(''),
  dailyTarget: integer('daily_target').notNull().default(20),
  targetUnit: targetUnit('target_unit').notNull().default('pages'),
  interests: text('interests')
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  timezone: text('timezone').notNull().default('UTC'),
  onboardedAt: timestamp('onboarded_at', { withTimezone: true }),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
  /** When the reader last opened notifications; newer comments count as unread. */
  notificationsSeenAt: timestamp('notifications_seen_at', { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const book = pgTable(
  'book',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    author: text('author').notNull().default(''),
    totalPages: integer('total_pages'),
    currentPage: integer('current_page').notNull().default(0),
    status: bookStatus('status').notNull().default('reading'),
    startedAt: createdAt(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (t) => [index('book_user_status_idx').on(t.userId, t.status)],
)

export const readingSession = pgTable(
  'reading_session',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    bookId: text('book_id').references(() => book.id, { onDelete: 'set null' }),
    bookTitle: text('book_title').notNull().default(''),
    startPage: integer('start_page').notNull(),
    endPage: integer('end_page').notNull(),
    pages: integer('pages').notNull(),
    minutes: integer('minutes').notNull(),
    takeaway: text('takeaway').notNull().default(''),
    isPublic: boolean('is_public').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index('reading_session_user_created_idx').on(t.userId, t.createdAt)],
)

export const reaction = pgTable(
  'reaction',
  {
    sessionId: text('session_id')
      .notNull()
      .references(() => readingSession.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.userId] })],
)

/** A short reply on someone's reading update. */
export const comment = pgTable(
  'comment',
  {
    id: id(),
    sessionId: text('session_id')
      .notNull()
      .references(() => readingSession.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('comment_session_idx').on(t.sessionId, t.createdAt)],
)

export const nudge = pgTable(
  'nudge',
  {
    id: id(),
    fromUserId: text('from_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    toUserId: text('to_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index('nudge_to_idx').on(t.toUserId, t.createdAt)],
)

/** A request to become reading partners. An accepted request is an active Padi pair. */
export const padiRequest = pgTable(
  'padi_request',
  {
    id: id(),
    fromUserId: text('from_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    toUserId: text('to_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    status: padiRequestStatus('status').notNull().default('pending'),
    createdAt: createdAt(),
    respondedAt: timestamp('responded_at', { withTimezone: true }),
  },
  (t) => [index('padi_request_from_idx').on(t.fromUserId), index('padi_request_to_idx').on(t.toUserId)],
)

export const community = pgTable('community', {
  id: id(),
  name: text('name').notNull(),
  inviteCode: text('invite_code').notNull().unique(),
  currentBook: text('current_book').notNull().default(''),
  pollOpen: boolean('poll_open').notNull().default(true),
  createdBy: text('created_by').references(() => user.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
})

export const communityMember = pgTable(
  'community_member',
  {
    communityId: text('community_id')
      .notNull()
      .references(() => community.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    role: memberRole('role').notNull().default('member'),
    joinedAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.communityId, t.userId] }), index('community_member_user_idx').on(t.userId)],
)

/** Accountability pairs inside a community, rebuilt when an admin shuffles. */
export const communityPair = pgTable(
  'community_pair',
  {
    id: id(),
    communityId: text('community_id')
      .notNull()
      .references(() => community.id, { onDelete: 'cascade' }),
    userA: text('user_a')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    userB: text('user_b')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [index('community_pair_community_idx').on(t.communityId)],
)

export const nomination = pgTable(
  'nomination',
  {
    id: id(),
    communityId: text('community_id')
      .notNull()
      .references(() => community.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    author: text('author').notNull().default(''),
    nominatedBy: text('nominated_by').references(() => user.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('nomination_community_title_idx').on(t.communityId, sql`lower(${t.title})`)],
)

/** One vote per member per community poll. */
export const pollVote = pgTable(
  'poll_vote',
  {
    communityId: text('community_id')
      .notNull()
      .references(() => community.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    nominationId: text('nomination_id')
      .notNull()
      .references(() => nomination.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.communityId, t.userId] })],
)

export const userRelations = relations(user, ({ one, many }) => ({
  profile: one(profile, { fields: [user.id], references: [profile.userId] }),
  books: many(book),
  sessions: many(readingSession),
}))
