'use client'

import { useEffect, useRef, useState } from 'react'
import { BookOpen, Headphones, Pause, Play, RotateCcw, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'

type TimerMode = 'pomodoro' | 'stopwatch'
const POMODORO_SECONDS = 25 * 60

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0')
  const seconds = (totalSeconds % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
}

export function ReadingRoom() {
  const [mode, setMode] = useState<TimerMode>('pomodoro')
  const [elapsed, setElapsed] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const startedAtRef = useRef<number | null>(null)
  const elapsedRef = useRef(0)
  elapsedRef.current = elapsed
  const currentTime = mode === 'pomodoro' ? Math.max(POMODORO_SECONDS - elapsed, 0) : elapsed
  const progress = mode === 'pomodoro' ? (elapsed / POMODORO_SECONDS) * 100 : (elapsed % POMODORO_SECONDS / POMODORO_SECONDS) * 100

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

  function changeMode(nextMode: TimerMode) {
    startedAtRef.current = null
    elapsedRef.current = 0
    setMode(nextMode)
    setElapsed(0)
    setIsRunning(false)
    setFinished(false)
  }

  function resetTimer() {
    startedAtRef.current = null
    elapsedRef.current = 0
    setElapsed(0)
    setIsRunning(false)
    setFinished(false)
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
    startedAtRef.current = Date.now() - elapsedRef.current * 1000
    setIsRunning(true)
  }

  return (
    <section className="reading-room" id="reading-room" aria-labelledby="reading-room-title">
      <div className="room-glow room-glow-one" aria-hidden="true" />
      <div className="room-glow room-glow-two" aria-hidden="true" />
      <div className="room-topline">
        <div className="room-title-wrap"><span className="room-title-icon"><BookOpen aria-hidden="true" /></span><div><p className="room-overline">YOUR READING ROOM</p><h2 id="reading-room-title">A little time for you</h2></div></div>
        <div className="room-sound"><Headphones aria-hidden="true" /><span>Quiet mode</span><span className="room-sound-dot" /></div>
      </div>

      <div className="room-content">
        <div className="timer-panel">
          <div className="timer-modes" role="group" aria-label="Timer mode">
            <button className={mode === 'pomodoro' ? 'selected' : ''} type="button" onClick={() => changeMode('pomodoro')} aria-pressed={mode === 'pomodoro'}>Pomodoro</button>
            <button className={mode === 'stopwatch' ? 'selected' : ''} type="button" onClick={() => changeMode('stopwatch')} aria-pressed={mode === 'stopwatch'}>Stopwatch</button>
          </div>
          <div className="timer-display">
            <svg className="timer-ring" viewBox="0 0 190 190" role="img" aria-label={`${formatTime(currentTime)} ${mode === 'pomodoro' ? 'remaining' : 'elapsed'}`}>
              <circle className="timer-ring-track" cx="95" cy="95" r="84" />
              <circle className="timer-ring-progress" cx="95" cy="95" r="84" style={{ strokeDashoffset: `${528 - (progress / 100) * 528}` }} />
            </svg>
            <div className="timer-center"><span className="timer-caption">{finished ? 'SESSION COMPLETE' : mode === 'pomodoro' ? 'TIME TO UNWIND' : 'YOU’RE IN THE ZONE'}</span><strong>{formatTime(currentTime)}</strong><span className="timer-status">{isRunning ? 'Focus mode is on' : finished ? 'Beautifully done.' : 'Your next chapter awaits'}</span></div>
          </div>
          <div className="timer-actions">
            <Button className={`start-session-button ${isRunning ? 'is-paused' : ''}`} onClick={toggleTimer}>
              {isRunning ? <Pause data-icon="inline-start" /> : <Play data-icon="inline-start" />}
              {isRunning ? 'Pause session' : finished ? 'Start another' : 'Start session'}
            </Button>
            <Button className="reset-timer-button" variant="ghost" size="icon" onClick={resetTimer} aria-label="Reset timer"><RotateCcw /></Button>
          </div>
        </div>

        <div className="current-book-panel">
          <div className="book-cover" aria-label="Decorative cover artwork for The Creative Act" role="img">
            <div className="cover-sun" /><span className="cover-edition">A WAY OF BEING</span><div className="cover-title">THE<br />CREATIVE<br />ACT</div><div className="cover-author">RICK RUBIN</div><div className="cover-lines" aria-hidden="true"><i /><i /><i /></div>
          </div>
          <div className="book-details">
            <span className="book-reading-label"><span /> CURRENTLY READING</span>
            <h3>The Creative Act</h3>
            <p className="book-author">Rick Rubin</p>
            <div className="book-progress-copy"><span>Where you left off</span><strong>p. 104 <span>of 432</span></strong></div>
            <div className="book-progress-track"><span style={{ width: '24%' }} /></div>
            <p className="book-note"><Sparkles aria-hidden="true" /> 3 buddies have read this one</p>
          </div>
        </div>
      </div>
      <p className="room-quote">“The act of creation is an act of courage.”</p>
    </section>
  )
}
