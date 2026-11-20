import 'server-only'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCurrentUser, type SessionUser } from './auth'
import { getDb, type Database } from './db'
import { badRequest, HttpError } from './http-errors'
import { touchLastSeen } from './services/profile'

export * from './http-errors'

type Ctx = { db: Database; user: SessionUser }
type RouteParams<P> = { params: Promise<P> }

/**
 * Wraps an authenticated route handler: resolves the session (401 if missing),
 * parses the JSON body with `schema` when given, and maps errors to JSON responses.
 */
export function route<P = Record<string, never>, B extends z.ZodType = z.ZodNever>(
  handler: (args: { ctx: Ctx; params: P; body: z.infer<B>; request: Request }) => Promise<unknown>,
  schema?: B,
) {
  return async (request: Request, { params }: RouteParams<P>) => {
    try {
      const db = await getDb()
      const user = await getCurrentUser()
      if (!user) throw new HttpError(401, 'Please sign in to continue.')
      await touchLastSeen(db, user.id)

      let body = undefined as z.infer<B>
      if (schema) {
        // JSON only: a cross-site HTML form can't send this content type without a CORS preflight.
        if (!request.headers.get('content-type')?.includes('application/json')) {
          throw new HttpError(415, 'Send the request body as JSON.')
        }
        const raw = await request.json().catch(() => {
          throw badRequest('The request body must be JSON.')
        })
        const parsed = schema.safeParse(raw)
        if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? 'Invalid request.')
        body = parsed.data
      }

      const result = await handler({ ctx: { db, user }, params: await params, body, request })
      return result instanceof Response ? result : NextResponse.json(result ?? { ok: true })
    } catch (error) {
      if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status })
      console.error(error)
      return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
    }
  }
}
