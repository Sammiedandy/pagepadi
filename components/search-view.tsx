'use client'

import { BookOpen, Check, ChevronRight, Plus, Search, UsersRound } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { api, errorMessage } from '@/lib/api-client'
import { avatarTone, firstName, initials, plural } from '@/lib/format'
import type { SearchResults } from '@/lib/server/services/search'

const peerTone = (id: string) => `peer-avatar-${avatarTone(id) === 'teal' ? 'green' : avatarTone(id)}`

function SearchField({ initial }: { initial: string }) {
  const router = useRouter()
  const [value, setValue] = useState(initial)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const q = value.trim()
    router.push(q ? `/dashboard/search?q=${encodeURIComponent(q)}` : '/dashboard/search')
  }
  return (
    <form className="search-page-field" role="search" onSubmit={submit}>
      <Search aria-hidden="true" />
      <label className="sr-only" htmlFor="search-page-input">Search PagePadi</label>
      <input id="search-page-input" type="search" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Readers, books, communities…" autoFocus={!initial} />
      <button type="submit">Search</button>
    </form>
  )
}

export function SearchView({ results }: { results: SearchResults }) {
  const [requested, setRequested] = useState<Record<string, boolean>>({})
  const [notice, setNotice] = useState('')
  const { query, readers, communities, books } = results
  const total = readers.length + communities.length + books.length

  async function request(id: string, name: string) {
    setRequested((r) => ({ ...r, [id]: true }))
    try {
      await api('/api/padi/requests', { body: { toUserId: id } })
      setNotice(`Reading request sent to ${firstName(name)}.`)
    } catch (error) {
      setRequested((r) => ({ ...r, [id]: false }))
      setNotice(errorMessage(error))
    }
  }

  if (query.length < 2) {
    return (
      <section className="workspace-page search-page">
        <SearchField initial={query} />
        <div className="empty-community search-empty">
          <Search aria-hidden="true" />
          <h3>What are you looking for?</h3>
          <p>Search for readers by name or city, books by title or author, and your communities. Press ⌘K (Ctrl+K) from anywhere.</p>
        </div>
      </section>
    )
  }

  return (
    <section className="workspace-page search-page" aria-labelledby="search-title">
      <SearchField key={query} initial={query} />
      <h2 id="search-title" className="search-summary">
        {total ? <>{plural(total, 'result')} for <q>{query}</q></> : <>Nothing matched <q>{query}</q></>}
      </h2>

      {!total ? (
        <div className="empty-community search-empty">
          <Search aria-hidden="true" />
          <h3>No matches yet</h3>
          <p>Try a shorter word, a reader&apos;s first name, or an author. Private communities only show up once you&apos;ve joined them.</p>
        </div>
      ) : null}

      {readers.length ? (
        <div className="search-group">
          <h3 className="search-group-title"><UsersRound aria-hidden="true" />Readers</h3>
          <div className="search-results">
            {readers.map((r) => (
              <article className="search-result" key={r.id}>
                <span className={`peer-avatar ${peerTone(r.id)}`}>{initials(r.name)}</span>
                <div>
                  <strong>{r.name}</strong>
                  <small>{[r.location, r.interests.slice(0, 2).join(', ')].filter(Boolean).join(' · ') || 'PagePadi reader'}</small>
                </div>
                <button className={`match-request-button ${requested[r.id] ? 'is-requested' : ''}`} type="button" disabled={requested[r.id]} onClick={() => request(r.id, r.name)}>
                  {requested[r.id] ? <><Check aria-hidden="true" />Request sent</> : <><Plus aria-hidden="true" />Read together</>}
                </button>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {books.length ? (
        <div className="search-group">
          <h3 className="search-group-title"><BookOpen aria-hidden="true" />Books</h3>
          <div className="search-results">
            {books.map((b) => (
              <article className="search-result" key={b.title}>
                <span className="search-book-cover" aria-hidden="true"><BookOpen /></span>
                <div>
                  <strong>{b.title}</strong>
                  <small>
                    {[b.author || null, b.mine ? 'On your shelf' : null, b.readers.length ? `Read by ${b.readers.slice(0, 2).map(firstName).join(' and ')}${b.readers.length > 2 ? ` +${b.readers.length - 2}` : ''}` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {communities.length ? (
        <div className="search-group">
          <h3 className="search-group-title"><UsersRound aria-hidden="true" />Your communities</h3>
          <div className="search-results">
            {communities.map((c) => (
              <Link className="search-result is-link" key={c.id} href={`/dashboard/community/${c.id}`}>
                <span className="community-list-icon"><UsersRound aria-hidden="true" /></span>
                <div>
                  <strong>{c.name}</strong>
                  <small>{c.currentBook ? `Reading ${c.currentBook}` : 'Choosing the first book'} · {c.role === 'admin' ? 'Admin' : 'Member'}</small>
                </div>
                <ChevronRight aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      ) : null}
      <p className="view-live-notice" aria-live="polite">{notice}</p>
    </section>
  )
}
