import 'server-only'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { nextCookies } from 'better-auth/next-js'
import { sql } from 'drizzle-orm'
import { headers } from 'next/headers'
import { cache } from 'react'
import { getDb, getDbUnsafe, schema } from './db'

const DEV_SECRET = 'pagepadi-local-dev-secret-change-me-in-production-0000'

function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret && process.env.NODE_ENV === 'production') {
    throw new Error('BETTER_AUTH_SECRET is not set. Generate one with `openssl rand -base64 32`.')
  }

  // On Vercel, previews get their own URLs; trust them alongside the production domain.
  const vercelOrigins = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]
    .filter((host): host is string => !!host)
    .map((host) => `https://${host}`)

  return betterAuth({
    appName: 'PagePadi',
    secret: secret ?? DEV_SECRET,
    // Unset: worked out from each request, which suits Vercel's many preview URLs.
    baseURL: process.env.BETTER_AUTH_URL,
    trustedOrigins: vercelOrigins,
    database: drizzleAdapter(getDbUnsafe(), {
      provider: 'pg',
      schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
    }),
    user: {
      deleteUser: {
        enabled: true,
        // The reader's books, sessions, memberships and replies are removed by the database
        // (cascading foreign keys). Communities left with nobody in them go too.
        afterDelete: async () => {
          await getDbUnsafe().execute(
            sql`delete from community c where not exists (select 1 from community_member m where m.community_id = c.id)`,
          )
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    rateLimit: { enabled: true, window: 60, max: 60 },
    plugins: [nextCookies()],
  })
}

type Auth = ReturnType<typeof createAuth>
const globalForAuth = globalThis as unknown as { pagepadiAuth?: Auth }

/** Better Auth, created on first use so builds don't need production secrets or a database. */
export function getAuth(): Auth {
  globalForAuth.pagepadiAuth ??= createAuth()
  return globalForAuth.pagepadiAuth
}

export type SessionUser = { id: string; name: string; email: string }

/** The signed-in user for this request, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  // Read the request first: it marks the page as per-request so builds never pre-render it.
  const requestHeaders = await headers()
  await getDb()
  const session = await getAuth().api.getSession({ headers: requestHeaders })
  if (!session) return null
  return { id: session.user.id, name: session.user.name, email: session.user.email }
})
