'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { BookOpen, Check, LockKeyhole, Sparkles, UnlockKeyhole } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRefresh } from '@/components/use-refresh'
import { api, errorMessage } from '@/lib/api-client'
import type { DashboardData } from '@/lib/server/services/dashboard'

type QuickLogCardProps = {
  book: DashboardData['currentBook']
  /** Minutes from the reading-room timer, offered as the session length. */
  suggestedMinutes: number | null
  streak: number
}

export function QuickLogCard({ book, suggestedMinutes, streak }: QuickLogCardProps) {
  const { refresh } = useRefresh()
  const start = Math.max(1, book?.currentPage ?? 1)
  const [startPage, setStartPage] = useState(String(start))
  const [endPage, setEndPage] = useState(String(start + 15))
  const [minutes, setMinutes] = useState('25')
  const [takeaway, setTakeaway] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null)
  const [savedTakeaway, setSavedTakeaway] = useState('')
  const [pending, setPending] = useState(false)

  // Follow the bookmark when the current book changes (another tab, a new book…).
  useEffect(() => {
    setStartPage(String(start))
    setEndPage(String(start + 15))
  }, [start, book?.id])

  useEffect(() => {
    if (suggestedMinutes) setMinutes(String(Math.min(240, suggestedMinutes)))
  }, [suggestedMinutes])

  async function submitLog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const from = Number(startPage)
    const to = Number(endPage)
    const duration = Number(minutes)
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to <= from) {
      setNotice({ text: 'Add an ending page after your starting page.', error: true })
      return
    }
    if (!Number.isInteger(duration) || duration < 1 || duration > 240) {
      setNotice({ text: 'Add a session length between 1 and 240 minutes.', error: true })
      return
    }
    setPending(true)
    try {
      await api('/api/sessions', { body: { startPage: from, endPage: to, minutes: duration, takeaway: takeaway.trim(), isPublic } })
      const pages = to - from
      setSavedTakeaway(takeaway.trim())
      setNotice({ text: `${pages} pages logged in ${duration} minutes. ${streak > 0 ? 'Your reading streak keeps going!' : 'Your streak starts today!'}` })
      setTakeaway('')
      refresh()
    } catch (error) {
      setNotice({ text: errorMessage(error), error: true })
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="surface-card quick-log-card" id="quick-log" aria-labelledby="quick-log-heading">
      <div className="section-heading log-heading">
        <div className="section-heading-title">
          <span className="log-icon"><BookOpen aria-hidden="true" /></span>
          <div><span className="eyebrow">CAPTURE THE GOOD BITS</span><h2 id="quick-log-heading">Quick log</h2></div>
        </div>
        <span className="log-duration-label"><span /> {book ? book.title.toUpperCase().slice(0, 24) : 'SESSION READY'}</span>
      </div>
      <form onSubmit={submitLog}>
        <div className="log-fields-row">
          <fieldset className="page-range-field">
            <legend>Pages read</legend>
            <label className="sr-only" htmlFor="page-start">Starting page</label>
            <input id="page-start" inputMode="numeric" min="1" type="number" value={startPage} onChange={(event) => setStartPage(event.target.value)} />
            <span className="range-dash" aria-hidden="true">–</span>
            <label className="sr-only" htmlFor="page-end">Ending page</label>
            <input id="page-end" inputMode="numeric" min="1" type="number" value={endPage} onChange={(event) => setEndPage(event.target.value)} />
          </fieldset>
          <label className="minutes-field" htmlFor="minutes-spent">
            <span>Time spent</span>
            <span className="minutes-input">
              <input id="minutes-spent" inputMode="numeric" min="1" max="240" type="number" value={minutes} onChange={(event) => setMinutes(event.target.value)} />
              <small>min</small>
            </span>
          </label>
        </div>
        <label className="takeaway-field" htmlFor="session-takeaway">
          <span>Key takeaway <em>· optional</em></span>
          <textarea id="session-takeaway" placeholder="A thought, a quote, a little aha moment…" value={takeaway} onChange={(event) => setTakeaway(event.target.value)} rows={2} maxLength={500} />
        </label>
        <div className="log-footer">
          <button className="privacy-toggle" type="button" role="switch" aria-checked={isPublic} onClick={() => setIsPublic((value) => !value)}>
            <span className={`switch-track ${isPublic ? 'switch-on' : ''}`}><span /></span>
            {isPublic ? <UnlockKeyhole aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}
            <span>{isPublic ? 'Share with my buddies' : 'Keep this one private'}</span>
          </button>
          <Button className="log-submit-button" type="submit" disabled={pending}><Check data-icon="inline-start" />{pending ? 'Logging…' : 'Log session'}</Button>
        </div>
        <p className={`log-notice ${notice?.error ? 'is-error' : ''}`} aria-live="polite">
          {notice?.text || <span><Sparkles aria-hidden="true" /> Log what you read to keep your streak going.</span>}
        </p>
        {savedTakeaway ? <div className="saved-session-note"><span>YOUR LAST REFLECTION</span><p>“{savedTakeaway}”</p></div> : null}
      </form>
    </section>
  )
}
