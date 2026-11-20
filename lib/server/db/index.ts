import 'server-only'
import path from 'node:path'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import * as schema from './schema'

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>

const MIGRATIONS_FOLDER = path.join(process.cwd(), 'drizzle')

type DbState = { db: Database; ready: Promise<void> }
const globalForDb = globalThis as unknown as { pagepadiDb?: DbState }

/**
 * With DATABASE_URL set, connects to that Postgres server (production, Neon, Supabase…).
 * Without it, falls back to PGlite, an embedded Postgres stored in `.data/pglite`,
 * so the app runs locally with nothing to install. PGlite migrates itself on first
 * use; real Postgres is migrated with `pnpm db:migrate`.
 */
function createDb(): DbState {
  const url = process.env.DATABASE_URL
  if (url) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool } = require('pg') as typeof import('pg')
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { drizzle } = require('drizzle-orm/node-postgres') as typeof import('drizzle-orm/node-postgres')
    const pool = new Pool({ connectionString: url, max: 5 })
    return { db: drizzle(pool, { schema }) as unknown as Database, ready: Promise.resolve() }
  }

  if (process.env.NODE_ENV === 'production' && !process.env.ALLOW_PGLITE) {
    throw new Error('DATABASE_URL is not set. Add it to your environment before running in production.')
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require('@electric-sql/pglite') as typeof import('@electric-sql/pglite')
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { drizzle } = require('drizzle-orm/pglite') as typeof import('drizzle-orm/pglite')
  const dataDir = process.env.PGLITE_DIR ?? path.join(process.cwd(), '.data', 'pglite')
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ;(require('node:fs') as typeof import('node:fs')).mkdirSync(path.dirname(dataDir), { recursive: true })
  const client = new PGlite(dataDir)
  const db = drizzle(client, { schema }) as unknown as Database
  const ready = (async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { migrate } = require('drizzle-orm/pglite/migrator') as typeof import('drizzle-orm/pglite/migrator')
    await migrate(db as never, { migrationsFolder: MIGRATIONS_FOLDER })
  })()
  return { db, ready }
}

function state() {
  if (!globalForDb.pagepadiDb) {
    const created = createDb()
    // If startup fails (e.g. migrations), forget it so the next request retries instead of failing forever.
    created.ready.catch(() => {
      if (globalForDb.pagepadiDb === created) globalForDb.pagepadiDb = undefined
    })
    globalForDb.pagepadiDb = created
  }
  return globalForDb.pagepadiDb
}

/** The database, once migrations have finished. */
export async function getDb(): Promise<Database> {
  const { db, ready } = state()
  await ready
  return db
}

/** The database handle without waiting for migrations. Only for wiring libraries at startup. */
export function getDbUnsafe(): Database {
  return state().db
}

export function dbReady() {
  return state().ready
}

export { schema }
