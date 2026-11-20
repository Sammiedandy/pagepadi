'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BookOpen, NotebookPen, Pause, Play, RotateCcw, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRefresh } from '@/components/use-refresh'
import { api, errorMessage } from '@/lib/api-client'
import type { DashboardData } from '@/lib/server/services/dashboard'

type TimerMode = 'pomodoro' | 'stopwatch'
type CurrentBook = DashboardData['currentBook']

const POMODORO_SECONDS = 25 * 60
const QUOTES = [
  '“The act of creation is an act of courage.”',
  '“A reader lives a thousand lives before he dies.”',
  '“Once you learn to read, you will be forever free.”',
  '“There is no friend as loyal as a book.”',
]

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0')
  const seconds = (totalSeconds % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
}

/** Breaks a title into at most three short lines for the drawn cover. */
function coverLines(title: string) {
  const words = title.toUpperCase().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  for (const word of words) {
    const last = lines[lines.length - 1]
    if (last && last.length + word.length < 11 && lines.length) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  if (lines.length <= 3) return lines
  return [...lines.slice(0, 2), `${lines[2]}…`]
}

function StartBookForm() {
  const { refresh } = useRefresh()
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [totalPages, setTotalPages] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setNotice('')
    try {
      await api('/api/books/current', {
        method: 'PUT',
        body: { title: title.trim(), author: author.trim() || undefined, totalPages: totalPages ? Number(totalPages) : null, currentPage: 0 },
      })
      refresh()
    } catch (error) {
      setNotice(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="book-details start-book-form" onSubmit={submit}>
      <span className="book-reading-label"><span /> NOTHING ON THE NIGHTSTAND</span>
      <h3>What are you reading?</h3>
      <label className="sr-only" htmlFor="start-book-title">Book title</label>
      <input id="start-book-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Book title" maxLength={200} required />
      <div>
        <label className="sr-only" htmlFor="start-book-author">Author</label>
        <input id="start-book-author" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author (optional)" maxLength={120} />
        <label className="sr-only" htmlFor="start-book-pages">Total pages</label>
        <input id="start-book-pages" value={totalPages} onChange={(e) => setTotalPages(e.target.value)} placeholder="Pages" type="number" inputMode="numeric" min="1" />
      </div>
      <button type="submit" disabled={pending || !title.trim()}>{pending ? 'Saving…' : 'Start reading'}</button>
      {notice ? <p className="book-note" role="alert">{notice}</p> : null}
    </form>
  )
}

export function ReadingRoom({ book, onUseMinutes }: { book: CurrentBook; onUseMinutes: (minutes: number) => void }) {
  const [mode, setMode] = useState<TimerMode>('pomodoro')
  const [elapsed, setElapsed] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const [quote, setQuote] = useState(QUOTES[0])
  const startedAtRef = useRef<number | null>(null)
  const elapsedRef = useRef(0)
  elapsedRef.current = elapsed
  const currentTime = mode === 'pomodoro' ? Math.max(POMODORO_SECONDS - elapsed, 0) : elapsed
  const progress = mode === 'pomodoro' ? (elapsed / POMODORO_SECONDS) * 100 : ((elapsed % POMODORO_SECONDS) / POMODORO_SECONDS) * 100
  const minutesRead = Math.max(1, Math.round(elapsed / 60))

  useEffect(() => setQuote(QUOTES[new Date().getDate() % QUOTES.length]), [])

  useEffect(() => {
    if (!isRunning) return
    startedAtRef.current = Date.now() - elapsedRef.current * 1000
    const interval = window.setInterval(() => {
      const startedAt = startedAtRef.current
      if (startedAt === null) return
      const nextElapsed = Math.floor((Date.now() - startedAt) / 1000)
      if (mode === 'pomodoro' && nextElapsed >= POMODORO_SECONDS) {
        elapsedRef.current = POMODORO_SECONDS
        setElapsed(POMODORO_SECONDS)
        setIsRunning(false)
        setFinished(true)
        return
      }
      elapsedRef.current = nextElapsed
      setElapsed(nextElapsed)
    }, 250)
    return () => window.clearInterval(interval)
  }, [isRunning, mode])

  function resetTimer() {
    startedAtRef.current = null
    elapsedRef.current = 0
    setElapsed(0)
    setIsRunning(false)
    setFinished(false)
  }

  function changeMode(nextMode: TimerMode) {
    setMode(nextMode)
    resetTimer()
  }

  function toggleTimer() {
    if (isRunning) {
      const startedAt = startedAtRef.current
      const nextElapsed = startedAt === null ? elapsedRef.current : Math.floor((Date.now() - startedAt) / 1000)
      startedAtRef.current = null
      elapsedRef.current = nextElapsed
      setElapsed(nextElapsed)
      setIsRunning(false)
      return
    }
    if (finished) resetTimer()
    startedAtRef.current = Date.now() - elapsedRef.current * 1000
    setIsRunning(true)
  }

  const percent = book?.totalPages ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100)) : null

  return (
    <section className={`reading-room ${isRunning ? 'is-running' : ''} ${finished ? 'is-finished' : ''}`} id="reading-room" aria-labelledby="reading-room-title">
      <div className="room-glow room-glow-one" aria-hidden="true" />
      <div className="room-glow room-glow-two" aria-hidden="true" />
      <div className="room-lamp" aria-hidden="true" />
      <div className="room-topline">
        <div className="room-title-wrap">
          <span className="room-title-icon"><BookOpen aria-hidden="true" /></span>
          <div><p className="room-overline">YOUR READING ROOM</p><h2 id="reading-room-title">A little time for you</h2></div>
        </div>
      </div>

      <div className="room-content">
        <div className="timer-panel">
          <div className="timer-modes" role="group" aria-label="Timer mode">
            <button className={mode === 'pomodoro' ? 'selected' : ''} type="button" onClick={() => changeMode('pomodoro')} aria-pressed={mode === 'pomodoro'}>Pomodoro</button>
            <button className={mode === 'stopwatch' ? 'selected' : ''} type="button" onClick={() => changeMode('stopwatch')} aria-pressed={mode === 'stopwatch'}>Stopwatch</button>
          </div>
          <div className="timer-display">
            <svg className="timer-ring" viewBox="0 0 190 190" role="img" aria-label={`${formatTime(currentTime)} ${mode === 'pomodoro' ? 'remaining' : 'elapsed'}`}>
              <defs>
                <linearGradient id="timer-gradient" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#f3b75b" />
                  <stop offset=".55" stopColor="#f08872" />
                  <stop offset="1" stopColor="#d96aa0" />
                </linearGradient>
              </defs>
              <circle className="timer-ring-track" cx="95" cy="95" r="84" />
              <circle className="timer-ring-progress" cx="95" cy="95" r="84" stroke="url(#timer-gradient)" style={{ strokeDashoffset: `${528 - (progress / 100) * 528}` }} />
              {progress > 0 ? (
                <circle
                  className="timer-ring-tip"
                  cx={95 + 84 * Math.cos((progress / 100) * Math.PI * 2)}
                  cy={95 + 84 * Math.sin((progress / 100) * Math.PI * 2)}
                  r="5"
                />
              ) : null}
            </svg>
            <div className="timer-center">
              <span className="timer-caption">{finished ? 'SESSION COMPLETE' : mode === 'pomodoro' ? 'TIME TO UNWIND' : 'YOU’RE IN THE ZONE'}</span>
              <strong>{formatTime(currentTime)}</strong>
              <span className="timer-status">{isRunning ? 'Focus mode is on' : finished ? 'Beautifully done.' : 'Your next chapter awaits'}</span>
            </div>
          </div>
          <div className="timer-actions">
            <Button className={`start-session-button ${isRunning ? 'is-paused' : ''}`} onClick={toggleTimer}>
              {isRunning ? <Pause data-icon="inline-start" /> : <Play data-icon="inline-start" />}
              {isRunning ? 'Pause session' : finished ? 'Start another' : elapsed > 0 ? 'Resume' : 'Start session'}
            </Button>
            {elapsed >= 60 && !isRunning ? (
              <Button className="reset-timer-button" variant="ghost" size="icon" onClick={() => onUseMinutes(minutesRead)} aria-label={`Log ${minutesRead} minutes in Quick log`} title="Log this time">
                <NotebookPen />
              </Button>
            ) : null}
            <Button className="reset-timer-button" variant="ghost" size="icon" onClick={resetTimer} aria-label="Reset timer"><RotateCcw /></Button>
          </div>
        </div>

        <div className="current-book-panel">
          <div className="book-stage">
          <div className="book-cover" aria-label={book ? `Decorative cover artwork for ${book.title}` : 'Empty book cover'} role="img">
            <div className="cover-sun" />
            <span className="cover-edition">{book ? 'NOW READING' : 'YOUR NEXT READ'}</span>
            <div className="cover-title">
              {(book ? coverLines(book.title) : ['YOUR', 'NEXT', 'BOOK']).map((line, i) => <span key={i}>{line}<br /></span>)}
            </div>
            <div className="cover-author">{book?.author?.toUpperCase() || 'PAGEPADI'}</div>
            <div className="cover-lines" aria-hidden="true"><i /><i /><i /></div>
          </div>
          <span className="book-pages" aria-hidden="true" />
          </div>
          {book ? (
            <div className="book-details">
              <span className="book-reading-label"><span /> CURRENTLY READING</span>
              <h3>{book.title}</h3>
              <p className="book-author">{book.author || 'Unknown author'}</p>
              <div className="book-progress-copy">
                <span>Where you left off</span>
                <strong>p. {book.currentPage} {book.totalPages ? <span>of {book.totalPages}</span> : null}</strong>
              </div>
              <div className="book-progress-track"><span style={{ width: `${percent ?? 0}%` }} /></div>
              <p className="book-note">
                <Sparkles aria-hidden="true" />
                {percent === null ? 'Add the page count in your profile to track progress' : percent >= 100 ? 'You reached the last page!' : `${percent}% of the way there`}
              </p>
            </div>
          ) : (
            <StartBookForm />
          )}
        </div>
      </div>
      <p className="room-quote">{quote}</p>
    </section>
  )
}
