'use client'

import { ArrowUpRight, BookMarked, BookOpen, Flame, Heart, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Celebration, CountUp } from '@/components/motion'
import { BuddyFeed } from '@/components/pagepadi-buddy-feed'
import { QuickLogCard } from '@/components/pagepadi-quick-log'
import { ReadingRoom } from '@/components/pagepadi-reading-room'
import { plural } from '@/lib/format'
import type { HomeData } from '@/lib/server/services/dashboard'

type Stats = HomeData['stats']
type PageRange = 'today' | 'week' | 'month' | 'all-time'

export function DailyProgress({ goal }: { goal: Stats['goal'] }) {
  const progress = Math.min((goal.done / goal.target) * 100, 100)
  const goalReached = goal.done >= goal.target
  const left = goal.target - goal.done

  return (
    <section className={`stat-card goal-card ${goalReached ? 'goal-complete' : ''}`} aria-label="Daily reading goal">
      <div className="stat-topline">
        <span className="stat-icon goal-icon"><BookMarked aria-hidden="true" /></span>
        <span className="stat-kicker">DAILY GOAL</span>
        {goalReached ? <span className="goal-done"><Sparkles aria-hidden="true" /> Done!</span> : <span className="goal-percent">{Math.round(progress)}%</span>}
        <Celebration trigger={goalReached} />
      </div>
      <div className="goal-number"><strong><CountUp value={goal.done} /></strong><span> / {goal.target} {goal.unit}</span></div>
      <div className="goal-track" role="progressbar" aria-label={`${goal.unit} read toward today's goal`} aria-valuemin={0} aria-valuemax={goal.target} aria-valuenow={Math.min(goal.done, goal.target)}>
        <span style={{ width: `${progress}%` }} />
      </div>
      <p>{goalReached ? 'Look at you, keeping the pages turning!' : `${left} ${goal.unit} to your daily goal. You’ve got this.`}</p>
    </section>
  )
}

export function StatsRow({ stats }: { stats: Stats }) {
  const [range, setRange] = useState<PageRange>('today')
  const rangeValues: Record<PageRange, number> = { today: stats.today.pages, week: stats.pagesThisWeek, month: stats.pagesThisMonth, 'all-time': stats.totalPages }
  const rangeLabels: Record<PageRange, string> = { today: 'Today', week: '1 week', month: '1 month', 'all-time': 'All-time' }
  const streakNote = stats.streak === 0 ? 'Start one today' : stats.today.pages > 0 ? 'You’re on a roll' : 'Read today to keep it'

  return (
    <section className="stats-grid" id="progress" aria-label="Your reading stats">
      <article className="stat-card streak-card">
        <div className="stat-topline">
          <span className="stat-icon streak-icon"><Flame aria-hidden="true" /></span>
          <span className="stat-kicker">CURRENT STREAK</span>
          <span className="stat-corner-note">{streakNote}</span>
        </div>
        <div className="stat-number"><strong><CountUp value={stats.streak} /></strong><span>{stats.streak === 1 ? 'day' : 'days'}</span></div>
        <div className="streak-dots" aria-label={`${plural(stats.streak, 'consecutive day')} of reading`}>
          {Array.from({ length: 7 }, (_, i) => <i key={i} className={i < Math.min(stats.streak, 7) ? '' : 'is-empty'} />)}
        </div>
      </article>
      <article className="stat-card pages-card">
        <div className="stat-topline">
          <span className="stat-icon pages-icon"><BookOpen aria-hidden="true" /></span>
          <span className="stat-kicker">PAGES READ</span>
          <span className="stat-corner-note">{rangeLabels[range]}</span>
        </div>
        <div className="stat-number"><strong><CountUp value={rangeValues[range]} duration={600} /></strong><span>pages</span></div>
        <div className="stat-range-toggle" role="group" aria-label="Pages read time range">
          {([{ key: 'today', label: 'Today' }, { key: 'week', label: '1W' }, { key: 'month', label: '1M' }, { key: 'all-time', label: 'All' }] as const).map(({ key, label }) => (
            <button type="button" key={key} aria-label={rangeLabels[key]} aria-pressed={range === key} className={range === key ? 'is-selected' : ''} onClick={() => setRange(key)}>{label}</button>
          ))}
        </div>
      </article>
      <DailyProgress goal={stats.goal} />
    </section>
  )
}

export function WeeklyCard({ stats }: { stats: Stats }) {
  const target = stats.goal.unit === 'pages' ? stats.goal.target : 20
  const tallest = Math.max(...stats.week.map((day) => day.pages), target)
  const total = stats.week.reduce((sum, day) => sum + day.pages, 0)
  const daysSoFar = stats.week.filter((day) => !day.isFuture).length
  const onTrack = total >= target * daysSoFar * 0.8

  return (
    <section className="surface-card weekly-card">
      <div className="section-heading">
        <div><span className="eyebrow">A LITTLE MOMENTUM</span><h2>Your reading week</h2></div>
        <Link className="icon-button subtle-icon-button" aria-label="See your reading history" href="/dashboard/reading#history"><ArrowUpRight aria-hidden="true" /></Link>
      </div>
      <div className="weekly-summary">
        <strong><CountUp value={total} /> <span>pages</span></strong>
        <span className="weekly-chip"><Flame aria-hidden="true" /> {onTrack ? 'on track' : 'warming up'}</span>
      </div>
      <div className="week-chart" aria-label="Pages read this week">
        {stats.week.map((day) => (
          <div className={`week-day ${day.isToday ? 'is-today' : ''}`} key={day.date} title={`${day.pages} pages`}>
            <div className="bar-track"><span style={{ height: `${day.pages ? Math.max(14, (day.pages / tallest) * 100) : 5}%` }} /></div>
            <span className="week-day-label">{day.label}</span>
          </div>
        ))}
      </div>
      <div className="weekly-footer">
        <span><i className="legend-dot" />Pages read</span>
        <span>Daily target: {stats.goal.target} {stats.goal.unit}</span>
      </div>
    </section>
  )
}

export function HomeView({ data }: { data: HomeData }) {
  const router = useRouter()
  const [sessionMinutes, setSessionMinutes] = useState<number | null>(null)

  function applyTimerMinutes(minutes: number) {
    setSessionMinutes(minutes)
    window.setTimeout(() => document.getElementById('quick-log')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 40)
  }

  return (
    <>
      <StatsRow stats={data.stats} />
      <div className="dashboard-grid dashboard-grid-primary">
        <ReadingRoom book={data.currentBook} onUseMinutes={applyTimerMinutes} />
        <BuddyFeed feed={data.feed} onFindPeople={() => router.push('/dashboard/peer')} />
      </div>
      <div className="dashboard-grid dashboard-grid-secondary">
        <QuickLogCard book={data.currentBook} suggestedMinutes={sessionMinutes} streak={data.stats.streak} />
        <WeeklyCard stats={data.stats} />
      </div>
      <footer className="dashboard-footer">
        <span>Made for the love of a good story.</span>
        <span>Keep turning those pages <Heart aria-hidden="true" /></span>
      </footer>
    </>
  )
}
