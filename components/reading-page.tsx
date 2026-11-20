'use client'

import { BookOpen, Check, ChevronDown, Clock3, Heart, LockKeyhole, MessageCircle, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { CommentThread } from '@/components/comment-thread'
import { CountUp } from '@/components/motion'
import { QuickLogCard } from '@/components/pagepadi-quick-log'
import { ReadingRoom } from '@/components/pagepadi-reading-room'
import { useRefresh } from '@/components/use-refresh'
import { api, errorMessage } from '@/lib/api-client'
import { plural } from '@/lib/format'
import type { ReadingPageData } from '@/lib/server/services/dashboard'
import type { HistoryItem } from '@/lib/server/services/reading'

type Book = ReadingPageData['currentBook']

function dayHeading(iso: string) {
  const date = new Date(iso)
  const today = new Date()
  const yesterday = new Date(Date.now() - 86_400_000)
  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
}

/** The book you're reading: progress, page count, finishing it, or switching to another. */
function BookCard({ book, finishedCount }: { book: Book; finishedCount: number }) {
  const { refresh } = useRefresh()
  const [mode, setMode] = useState<'view' | 'switch'>(book ? 'view' : 'switch')
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [pages, setPages] = useState('')
  const [totalPages, setTotalPages] = useState(String(book?.totalPages ?? ''))
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const percent = book?.totalPages ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100)) : null

  async function run(action: () => Promise<string>) {
    setBusy(true)
    setNotice('')
    try {
      setNotice(await action())
      refresh()
    } catch (error) {
      setNotice(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  function startBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    run(async () => {
      await api('/api/books/current', { method: 'PUT', body: { title: title.trim(), author: author.trim() || undefined, totalPages: pages ? Number(pages) : null, currentPage: 0 } })
      setMode('view')
      setTitle('')
      setAuthor('')
      setPages('')
      return `Enjoy ${title.trim()}!`
    })
  }

  function savePages(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!book) return
    run(async () => {
      await api('/api/books/current', { method: 'PUT', body: { title: book.title, totalPages: totalPages ? Number(totalPages) : null } })
      return 'Page count saved.'
    })
  }

  return (
    <section className="surface-card book-card" aria-labelledby="book-card-title">
      <div className="section-heading">
        <div><span className="eyebrow">ON YOUR NIGHTSTAND</span><h2 id="book-card-title">{book && mode === 'view' ? book.title : 'Start a book'}</h2></div>
        <span className="community-count">{plural(finishedCount, 'book')} finished</span>
      </div>

      {book && mode === 'view' ? (
        <>
          <p className="book-card-author">{book.author || 'Unknown author'}</p>
          <div className="book-card-progress">
            <div className="book-card-ring" style={{ ['--pct' as string]: `${percent ?? 0}` }} aria-hidden="true">
              <span>{percent === null ? '–' : `${percent}%`}</span>
            </div>
            <div>
              <strong>Page <CountUp value={book.currentPage} /></strong>
              <small>{book.totalPages ? `of ${book.totalPages} · ${Math.max(0, book.totalPages - book.currentPage)} to go` : 'Add the page count to see your progress'}</small>
            </div>
          </div>
          <form className="book-card-pages" onSubmit={savePages}>
            <label htmlFor="book-total-pages">Pages in this book</label>
            <div>
              <input id="book-total-pages" type="number" inputMode="numeric" min="1" value={totalPages} onChange={(e) => setTotalPages(e.target.value)} placeholder="e.g. 320" />
              <button type="submit" disabled={busy || totalPages === String(book.totalPages ?? '')}>Save</button>
            </div>
          </form>
          <div className="book-card-actions">
            <button className="manage-community-button" type="button" disabled={busy} onClick={() => run(async () => {
              await api('/api/books/current/finish', { method: 'POST' })
              setMode('switch')
              return `${book.title} is on your bookshelf. What's next?`
            })}><Check aria-hidden="true" />Mark as finished</button>
            <button className="leave-community-button" type="button" onClick={() => setMode('switch')}><Plus aria-hidden="true" />Start a different book</button>
          </div>
        </>
      ) : (
        <form className="book-card-new" onSubmit={startBook}>
          <label htmlFor="new-book-title">Title</label>
          <input id="new-book-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What are you reading?" maxLength={200} required />
          <div>
            <span>
              <label htmlFor="new-book-author">Author</label>
              <input id="new-book-author" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Optional" maxLength={120} />
            </span>
            <span>
              <label htmlFor="new-book-pages">Pages</label>
              <input id="new-book-pages" type="number" inputMode="numeric" min="1" value={pages} onChange={(e) => setPages(e.target.value)} placeholder="Optional" />
            </span>
          </div>
          <div className="book-card-actions">
            <button className="manage-community-button" type="submit" disabled={busy || !title.trim()}><BookOpen aria-hidden="true" />Start reading</button>
            {book ? <button className="leave-community-button" type="button" onClick={() => setMode('view')}>Keep reading {book.title}</button> : null}
          </div>
        </form>
      )}
      <p className="view-live-notice" aria-live="polite">{notice}</p>
    </section>
  )
}

/** Every session you've logged, grouped by day, with replies and a way to remove mistakes. */
function ReadingJournal({ initial }: { initial: ReadingPageData['history'] }) {
  const { refresh } = useRefresh()
  const [items, setItems] = useState<HistoryItem[]>(initial.items)
  const [cursor, setCursor] = useState(initial.nextCursor)
  const [loading, setLoading] = useState(false)
  const [openThread, setOpenThread] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [notice, setNotice] = useState('')

  // A new session logged on this page shows up at the top after the refresh.
  const known = new Set(items.map((i) => i.id))
  const merged = [...initial.items.filter((i) => !known.has(i.id)), ...items]

  async function loadMore() {
    if (!cursor) return
    setLoading(true)
    try {
      const page = await api<ReadingPageData['history']>(`/api/sessions?before=${encodeURIComponent(cursor)}`)
      setItems((list) => [...list, ...page.items])
      setCursor(page.nextCursor)
    } catch (error) {
      setNotice(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  async function remove(id: string) {
    if (confirmDelete !== id) {
      setConfirmDelete(id)
      return
    }
    try {
      await api(`/api/sessions/${id}`, { method: 'DELETE' })
      setItems((list) => list.filter((i) => i.id !== id))
      setConfirmDelete(null)
      setNotice('Session deleted. Your streak and totals have been updated.')
      refresh()
    } catch (error) {
      setNotice(errorMessage(error))
    }
  }

  const groups: { day: string; items: HistoryItem[] }[] = []
  for (const item of merged) {
    const day = dayHeading(item.createdAt)
    const group = groups[groups.length - 1]
    if (group?.day === day) group.items.push(item)
    else groups.push({ day, items: [item] })
  }

  return (
    <section className="surface-card journal-card" id="history" aria-labelledby="journal-title">
      <div className="section-heading">
        <div><span className="eyebrow">EVERY PAGE COUNTS</span><h2 id="journal-title">Reading journal</h2></div>
        <span className="community-count">{plural(merged.length, 'session')}{cursor ? '+' : ''}</span>
      </div>
      {groups.length ? (
        <ol className="journal">
          {groups.map((group) => (
            <li key={group.day} className="journal-day">
              <h3 suppressHydrationWarning>{group.day}</h3>
              <ul>
                {group.items.map((s) => (
                  <li key={s.id} className="journal-entry">
                    <span className="journal-dot" aria-hidden="true" />
                    <div className="journal-main">
                      <p className="journal-line">
                        <strong>{plural(s.pages, 'page')}</strong>
                        {s.bookTitle ? <> of <em>{s.bookTitle}</em></> : null}
                        <span className="journal-range">p. {s.startPage}–{s.endPage}</span>
                      </p>
                      {s.takeaway ? <p className="journal-takeaway">“{s.takeaway}”</p> : null}
                      <div className="journal-meta">
                        <span suppressHydrationWarning><Clock3 aria-hidden="true" />{s.minutes} min · {new Date(s.createdAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
                        {s.isPublic ? null : <span><LockKeyhole aria-hidden="true" />Private</span>}
                        {s.reactions ? <span><Heart aria-hidden="true" />{s.reactions}</span> : null}
                        {s.isPublic ? (
                          <button type="button" className={`comment-button ${openThread === s.id ? 'is-open' : ''}`} aria-expanded={openThread === s.id} onClick={() => setOpenThread((id) => (id === s.id ? null : s.id))}>
                            <MessageCircle aria-hidden="true" />{s.comments ? plural(s.comments, 'reply', 'replies') : 'Reply'}
                          </button>
                        ) : null}
                        <button type="button" className={`journal-delete ${confirmDelete === s.id ? 'is-confirming' : ''}`} onClick={() => remove(s.id)} onBlur={() => setConfirmDelete(null)}>
                          <Trash2 aria-hidden="true" />{confirmDelete === s.id ? 'Delete for good?' : 'Delete'}
                        </button>
                      </div>
                      {openThread === s.id ? <CommentThread sessionId={s.id} canModerate /> : null}
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      ) : (
        <div className="empty-community"><BookOpen aria-hidden="true" /><h3>Your journal is empty</h3><p>Log your first session above and it will appear here.</p></div>
      )}
      {cursor ? (
        <button className="secondary-view-action journal-more" type="button" onClick={loadMore} disabled={loading}>
          <ChevronDown aria-hidden="true" />{loading ? 'Loading…' : 'Show older sessions'}
        </button>
      ) : null}
      <p className="view-live-notice" aria-live="polite">{notice}</p>
    </section>
  )
}

export function ReadingPage({ data }: { data: ReadingPageData }) {
  const [sessionMinutes, setSessionMinutes] = useState<number | null>(null)

  return (
    <div className="reading-page">
      <div className="reading-page-hero">
        <ReadingRoom
          book={data.currentBook}
          onUseMinutes={(minutes) => {
            setSessionMinutes(minutes)
            window.setTimeout(() => document.getElementById('quick-log')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 40)
          }}
        />
        <BookCard book={data.currentBook} finishedCount={data.finishedBooks.length} />
      </div>
      <div className="reading-page-grid">
        <QuickLogCard book={data.currentBook} suggestedMinutes={sessionMinutes} streak={data.stats.streak} />
        <ReadingJournal initial={data.history} />
      </div>
    </div>
  )
}
