# PagePadi

Build a reading habit together: daily goals, streaks, a focus timer, reading partners ("Padis") and private book communities.

Next.js 16 (App Router) · Postgres + Drizzle ORM · Better Auth (email + password) · Zod

## Run it locally

```bash
corepack pnpm install
corepack pnpm dev
```

Open http://localhost:3000. With no `DATABASE_URL`, the app uses **PGlite**, an embedded Postgres stored in `.data/pglite`. It runs migrations itself, so there is nothing else to install. The database starts empty: create an account at `/signup`. Delete `.data/` to start over.

> pnpm is configured with `nodeLinker: hoisted` (see `pnpm-workspace.yaml`) because some Windows accounts can't create the symlinks pnpm uses by default.

## Use a real Postgres database

1. Create a database (Neon, Supabase, or local Postgres) and copy `.env.example` to `.env.local`.
2. Set `DATABASE_URL`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) and `BETTER_AUTH_URL`.
3. Apply migrations:

```bash
corepack pnpm db:migrate
```

On Vercel, set the same three variables in the project settings and run `db:migrate` against the production database before deploying.

## Changing the schema

Edit `lib/server/db/schema.ts`, then:

```bash
corepack pnpm db:generate   # writes a new SQL migration to drizzle/
corepack pnpm db:migrate    # applies it (PGlite applies it automatically on next start)
```

## How the backend is organised

```
lib/server/db/schema.ts        tables (Better Auth's user/session/account/verification + PagePadi's own)
lib/server/db/index.ts         connection: Postgres when DATABASE_URL is set, otherwise PGlite
lib/server/auth.ts             Better Auth config and getCurrentUser()
lib/server/http.ts             route() wrapper: session check, JSON body validation, error → JSON
lib/server/services/*.ts       all business logic (reading stats, social, communities, profile)
lib/validation.ts              Zod schemas for every request body
app/api/**/route.ts            thin HTTP handlers that call the services
```

Each dashboard section is its own server-rendered page. `app/dashboard/layout.tsx` checks the session (via `requireReader()` in `lib/server/page.ts`) and renders the shared sidebar, top bar and mobile nav:

| Page | Route |
| --- | --- |
| Home | `/dashboard` |
| Reading room (timer, book, reading journal) | `/dashboard/reading` |
| Reading Padi | `/dashboard/peer` |
| Communities / one community | `/dashboard/community`, `/dashboard/community/:id` |
| Profile | `/dashboard/profile` |
| Search | `/dashboard/search?q=` |

Each page loads only its own data (`lib/server/services/dashboard.ts`). After a change, the client calls the API and then `router.refresh()`.

## API

All routes except `/api/auth/*` need a signed-in session cookie. They return JSON, and errors come back as `{ "error": "message" }` with a 4xx/5xx status.

| Method | Route | What it does |
| --- | --- | --- |
| * | `/api/auth/*` | Better Auth: `sign-up/email`, `sign-in/email`, `sign-out`, `get-session` |
| GET | `/api/dashboard` | Everything the dashboard shows |
| GET / PATCH | `/api/me` | Profile, goal, interests, time zone, current book, finish onboarding |
| PUT | `/api/books/current` | Start a new book or update the current one |
| POST | `/api/books/current/finish` | Move the current book to the bookshelf |
| GET / POST | `/api/sessions` | Your reading history (`?before=` cursor) / log a session (moves the bookmark forward) |
| DELETE | `/api/sessions/:id` | Delete one of your sessions; streaks and totals recalculate |
| PUT / DELETE | `/api/sessions/:id/reaction` | React to a buddy's session |
| GET / POST | `/api/sessions/:id/comments` | Replies on a session you can see / add one |
| DELETE | `/api/comments/:id` | Delete your reply, or any reply on your own session |
| GET | `/api/search?q=` | Readers, books in your circle, and your communities |
| POST | `/api/nudges` | Nudge someone in your circle (once a day each) |
| GET | `/api/notifications` | Unread nudges, new replies and pending Padi requests |
| POST | `/api/notifications/read` | Mark them read |
| GET / DELETE | `/api/padi` | Your Padi, requests and suggestions / end the pair |
| POST | `/api/padi/requests` | Send a Padi request (accepts theirs if they already asked you) |
| PATCH | `/api/padi/requests/:id` | `accept`, `decline` or `withdraw` |
| GET / POST | `/api/communities` | Your communities / create one (you become admin) |
| POST | `/api/communities/join` | Join with an invite code |
| GET / PATCH | `/api/communities/:id` | Details / set the community book (admin) |
| DELETE | `/api/communities/:id/membership` | Leave (admin is handed to the longest-standing member) |
| POST | `/api/communities/:id/nominations` | Nominate a book |
| PUT | `/api/communities/:id/vote` | Vote, change your vote, or clear it with `null` |
| POST | `/api/communities/:id/poll` | `close` (winner becomes the book) or `open` a new poll (admin) |
| POST | `/api/communities/:id/pairs` | Shuffle accountability pairs (admin) |

Streaks and "today" are calculated in each reader's own time zone, which is saved at sign-up.

## Not built yet

- Google and Apple sign-in (Better Auth supports both once OAuth keys exist)
- Email verification and password reset (these need an email provider such as Resend)
