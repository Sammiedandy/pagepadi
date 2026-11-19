'use client'

import { useState, type FormEvent } from 'react'
import { BookOpen, Check, LockKeyhole, Sparkles, UnlockKeyhole } from 'lucide-react'
import { Button } from '@/components/ui/button'

export type LoggedSession = {
  pages: number
  minutes: number
  takeaway: string
}

type QuickLogCardProps = {
  onLogSession: (session: LoggedSession) => void
}

export function QuickLogCard({ onLogSession }: QuickLogCardProps) {
  const [startPage, setStartPage] = useState('105')
  const [endPage, setEndPage] = useState('119')
  const [minutes, setMinutes] = useState('25')
  const [takeaway, setTakeaway] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [notice, setNotice] = useState('')
  const [savedTakeaway, setSavedTakeaway] = useState('')

  function submitLog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const start = Number(startPage)
    const end = Number(endPage)
    const duration = Number(minutes)
    const pages = end - start
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || pages <= 0) {
      setNotice('Add an ending page after your starting page.')
      return
    }
    if (!Number.isInteger(duration) || duration < 1 || duration > 240) {
      setNotice('Add a session length between 1 and 240 minutes.')
      return
    }
    onLogSession({ pages, minutes: duration, takeaway: takeaway.trim() })
    setSavedTakeaway(takeaway.trim())
    setNotice(`${pages} pages logged in ${duration} minutes. Your reading streak keeps going!`)
    setStartPage(String(end))
    setEndPage(String(end + 15))
    setTakeaway('')
  }

  return (
    <section className="surface-card quick-log-card" aria-labelledby="quick-log-heading">
      <div className="section-heading log-heading">
        <div className="section-heading-title"><span className="log-icon"><BookOpen aria-hidden="true" /></span><div><span className="eyebrow">CAPTURE THE GOOD BITS</span><h2 id="quick-log-heading">Quick log</h2></div></div>
        <span className="log-duration-label"><span /> SESSION READY</span>
      </div>
      <form onSubmit={submitLog}>
        <div className="log-fields-row">
          <fieldset className="page-range-field">
            <legend>Pages read</legend>
            <label className="sr-only" htmlFor="page-start">Starting page</label>
            <input id="page-start" aria-label="Starting page" inputMode="numeric" min="1" type="number" value={startPage} onChange={(event) => setStartPage(event.target.value)} />
            <span className="range-dash" aria-hidden="true">–</span>
            <label className="sr-only" htmlFor="page-end">Ending page</label>
            <input id="page-end" aria-label="Ending page" inputMode="numeric" min="1" type="number" value={endPage} onChange={(event) => setEndPage(event.target.value)} />
          </fieldset>
          <label className="minutes-field" htmlFor="minutes-spent"><span>Time spent</span><span className="minutes-input"><input id="minutes-spent" inputMode="numeric" min="1" max="240" type="number" value={minutes} onChange={(event) => setMinutes(event.target.value)} /><small>min</small></span></label>
        </div>
        <label className="takeaway-field" htmlFor="session-takeaway"><span>Key takeaway <em>· optional</em></span><textarea id="session-takeaway" placeholder="A thought, a quote, a little aha moment…" value={takeaway} onChange={(event) => setTakeaway(event.target.value)} rows={2} /></label>
        <div className="log-footer">
          <button className="privacy-toggle" type="button" role="switch" aria-checked={isPublic} onClick={() => setIsPublic((value) => !value)}>
            <span className={`switch-track ${isPublic ? 'switch-on' : ''}`}><span /></span>
            {isPublic ? <UnlockKeyhole aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}
            <span>{isPublic ? 'Share with my buddies' : 'Keep this one private'}</span>
          </button>
          <Button className="log-submit-button" type="submit"><Check data-icon="inline-start" />Log session</Button>
        </div>
        <p className={`log-notice ${notice && (notice.includes('Add an') || notice.includes('session length')) ? 'is-error' : ''}`} aria-live="polite">{notice || <span><Sparkles aria-hidden="true" /> Your buddy crew is cheering you on.</span>}</p>
        {savedTakeaway ? <div className="saved-session-note"><span>YOUR LAST REFLECTION</span><p>“{savedTakeaway}”</p></div> : null}
      </form>
    </section>
  )
}
