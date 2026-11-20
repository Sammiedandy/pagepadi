'use client'

import { Send, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, errorMessage } from '@/lib/api-client'
import { firstName, initials, timeAgo } from '@/lib/format'
import type { CommentItem } from '@/lib/server/services/social'

/** Loads and shows the replies on one reading session, with a box to add your own. */
export function CommentThread({ sessionId, canModerate = false, onCountChange }: { sessionId: string; canModerate?: boolean; onCountChange?: (count: number) => void }) {
  const [comments, setComments] = useState<CommentItem[] | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let alive = true
    api<{ comments: CommentItem[] }>(`/api/sessions/${sessionId}/comments`)
      .then(({ comments }) => alive && setComments(comments))
      .catch((e) => alive && setError(errorMessage(e)))
    inputRef.current?.focus()
    return () => {
      alive = false
    }
  }, [sessionId])

  useEffect(() => {
    if (comments) onCountChange?.(comments.length)
  }, [comments, onCountChange])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = draft.trim()
    if (!body) return
    setPending(true)
    setError('')
    try {
      const { comment } = await api<{ comment: CommentItem }>(`/api/sessions/${sessionId}/comments`, { body: { body } })
      setComments((list) => [...(list ?? []), comment])
      setDraft('')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setPending(false)
    }
  }

  async function remove(id: string) {
    const before = comments
    setComments((list) => list?.filter((c) => c.id !== id) ?? null)
    try {
      await api(`/api/comments/${id}`, { method: 'DELETE' })
    } catch (e) {
      setComments(before)
      setError(errorMessage(e))
    }
  }

  return (
    <div className="comment-thread">
      {comments === null && !error ? <p className="comment-empty">Loading replies…</p> : null}
      {comments?.length === 0 ? <p className="comment-empty">No replies yet. Say something kind.</p> : null}
      {comments?.length ? (
        <ul className="comment-list">
          {comments.map((c) => (
            <li key={c.id} className="comment-item">
              <span className="comment-avatar" aria-hidden="true">{initials(c.name)}</span>
              <div>
                <p><b>{c.isMine ? 'You' : firstName(c.name)}</b> <span suppressHydrationWarning>{timeAgo(c.createdAt)}</span></p>
                <p className="comment-body">{c.body}</p>
              </div>
              {c.isMine || canModerate ? (
                <button type="button" className="comment-delete" aria-label="Delete reply" onClick={() => remove(c.id)}><Trash2 aria-hidden="true" /></button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <form className="comment-form" onSubmit={submit}>
        <label className="sr-only" htmlFor={`reply-${sessionId}`}>Write a reply</label>
        <input id={`reply-${sessionId}`} ref={inputRef} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a reply…" maxLength={500} />
        <button type="submit" disabled={pending || !draft.trim()} aria-label="Send reply"><Send aria-hidden="true" /></button>
      </form>
      {error ? <p className="comment-error" role="alert">{error}</p> : null}
    </div>
  )
}
