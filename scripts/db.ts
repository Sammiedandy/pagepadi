/**
 * Database tasks for a real Postgres server (DATABASE_URL).
 *   pnpm db:migrate                 apply pending migrations
 *   tsx scripts/db.ts migrate --if-configured
 *                                   same, but skip quietly when DATABASE_URL isn't set
 *                                   (used by the Vercel build so every deploy is migrated)
 *
 * Local development without DATABASE_URL uses PGlite, which migrates itself.
 */
import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import * as schema from '../lib/server/db/schema'

async function main() {
  const task = process.argv[2]
  const ifConfigured = process.argv.includes('--if-configured')
  if (task !== 'migrate') throw new Error('Usage: tsx scripts/db.ts migrate [--if-configured]')

  // Schema changes go over a direct connection when one is available (Neon provides both).
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
  if (!url) {
    if (ifConfigured) {
      console.log('DATABASE_URL is not set; skipping migrations.')
      return
    }
    throw new Error('Set DATABASE_URL (for example in .env.local) before running this.')
  }

  const pool = new Pool({ connectionString: url })
  try {
    await migrate(drizzle(pool, { schema }), { migrationsFolder: 'drizzle' })
    console.log('Migrations applied.')
  } finally {
    await pool.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
