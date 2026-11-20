import { toNextJsHandler } from 'better-auth/next-js'
import { getAuth } from '@/lib/server/auth'
import { dbReady } from '@/lib/server/db'

/** Better Auth endpoints: /api/auth/sign-up/email, /sign-in/email, /sign-out, /get-session … */
export async function GET(request: Request) {
  await dbReady()
  return toNextJsHandler(getAuth()).GET(request)
}

export async function POST(request: Request) {
  await dbReady()
  return toNextJsHandler(getAuth()).POST(request)
}
