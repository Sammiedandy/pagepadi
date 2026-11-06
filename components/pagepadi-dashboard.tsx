'use client'

import {
  ArrowUpRight,
  Bell,
  BookMarked,
  BookOpen,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  CircleHelp,
  Flame,
  Heart,
  Home,
  LibraryBig,
  Search,
  Settings2,
  Sparkles,
  UsersRound,
} from 'lucide-react'
import { useState } from 'react'
import { ReadingRoom } from '@/components/pagepadi-reading-room'
import { QuickLogCard } from '@/components/pagepadi-quick-log'
import { BuddyFeed } from '@/components/pagepadi-buddy-feed'

const navItems = [
  { label: 'Dashboard', href: '#dashboard', icon: Home },
  { label: 'My bookshelf', href: '#bookshelf', icon: LibraryBig },
  { label: 'Book buddies', href: '#buddies', icon: UsersRound, count: '3' },
  { label: 'Your progress', href: '#progress', icon: ChartNoAxesColumnIncreasing },
]

function PagePadiMark() {
  return (
    <a href="#dashboard" className="brand-mark" aria-label="PagePadi home">
      <span className="brand-icon"><BookOpen aria-hidden="true" /></span>
      <span className="brand-name">PagePadi<span>.</span></span>
    </a>
  )
}

function Sidebar() {
  return (
    <aside className="app-sidebar" aria-label="Main navigation">
      <PagePadiMark />
      <div className="sidebar-label">YOUR SPACE</div>
      <nav className="sidebar-nav">
        {navItems.map(({ label, href, icon: Icon, count }, index) => (
          <a
            aria-current={index === 0 ? 'page' : undefined}
            className={`sidebar-link ${index === 0 ? 'is-active' : ''}`}
            href={href}
            key={label}
          >
            <Icon aria-hidden="true" />
            <span>{label}</span>
            {count ? <span className="nav-count">{count}</span> : null}
          </a>
        ))}
      </nav>
      <div className="sidebar-label sidebar-label-club">YOUR CLUB</div>
      <a className="club-card" href="#buddies">
        <span className="club-avatars" aria-hidden="true"><i>SM</i><i>JL</i><i>AK</i></span>
        <span className="club-card-copy"><strong>The Sunday Pages</strong><small>4 readers · 2 online</small></span>
        <ArrowUpRight aria-hidden="true" />
      </a>
      <div className="sidebar-bottom">
        <a className="sidebar-link" href="#help"><CircleHelp aria-hidden="true" /><span>Help &amp; feedback</span></a>
        <a className="sidebar-link" href="#settings"><Settings2 aria-hidden="true" /><span>Settings</span></a>
        <div className="sidebar-user">
          <span className="user-avatar">WB</span>
          <span className="sidebar-user-copy"><strong>Wendi Brown</strong><small>Curious reader</small></span>
          <ChevronDown aria-hidden="true" />
        </div>
      </div>
    </aside>
  )
}

function DailyProgress({ pages }: { pages: number }) {
  const goal = 20
  const progress = Math.min((pages / goal) * 100, 100)
  const goalReached = pages >= goal

  return (
    <section className={`stat-card goal-card ${goalReached ? 'goal-complete' : ''}`} aria-label="Daily reading goal">
      <div className="stat-topline">
        <span className="stat-icon goal-icon"><BookMarked aria-hidden="true" /></span>
        <span className="stat-kicker">DAILY GOAL</span>
        {goalReached ? <span className="goal-done"><Sparkles aria-hidden="true" /> Done!</span> : <span className="goal-percent">{Math.round(progress)}%</span>}
      </div>
      <div className="goal-number"><strong>{pages}</strong><span> / {goal} pages</span></div>
      <div className="goal-track" role="progressbar" aria-label="Pages read toward today's goal" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(pages, goal)}>
        <span style={{ width: `${progress}%` }} />
      </div>
      <p>{goalReached ? 'Look at you, keeping the pages turning!' : `${goal - pages} pages to your daily goal. You’ve got this.`}</p>
    </section>
  )
}

function StatsRow({ pagesToday, totalPages }: { pagesToday: number; totalPages: number }) {
  return (
    <section className="stats-grid" id="progress" aria-label="Your reading stats">
      <article className="stat-card streak-card">
        <div className="stat-topline">
          <span className="stat-icon streak-icon"><Flame aria-hidden="true" /></span>
          <span className="stat-kicker">CURRENT STREAK</span>
          <span className="stat-corner-note">You’re on a roll</span>
        </div>
        <div className="stat-number"><strong>12</strong><span>days</span></div>
        <div className="streak-dots" aria-label="12 consecutive days of reading"><i /><i /><i /><i /><i /><i /><i /></div>
      </article>
      <article className="stat-card pages-card">
        <div className="stat-topline">
          <span className="stat-icon pages-icon"><BookOpen aria-hidden="true" /></span>
          <span className="stat-kicker">PAGES READ</span>
          <span className="stat-corner-note">All time</span>
        </div>
        <div className="stat-number"><strong>{(1248 + totalPages - 1248).toLocaleString()}</strong><span>pages</span></div>
        <div className="pages-subline"><span className="tiny-trend"><ArrowUpRight aria-hidden="true" /> 18%</span> more than last month</div>
      </article>
      <DailyProgress pages={pagesToday} />
    </section>
  )
}

function WeeklyCard({ pagesToday }: { pagesToday: number }) {
  const days = [
    { day: 'M', pages: 8 },
    { day: 'T', pages: 13 },
    { day: 'W', pages: 6 },
    { day: 'T', pages: 18 },
    { day: 'F', pages: pagesToday, current: true },
    { day: 'S', pages: 0 },
    { day: 'S', pages: 0 },
  ]
  const tallest = Math.max(...days.map((day) => day.pages), 20)

  return (
    <section className="surface-card weekly-card">
      <div className="section-heading">
        <div><span className="eyebrow">A LITTLE MOMENTUM</span><h2>Your reading week</h2></div>
        <button className="icon-button subtle-icon-button" aria-label="View reading progress details" type="button"><ArrowUpRight aria-hidden="true" /></button>
      </div>
      <div className="weekly-summary"><strong>{days.reduce((sum, day) => sum + day.pages, 0)} <span>pages</span></strong><span className="weekly-chip"><Flame aria-hidden="true" /> on track</span></div>
      <div className="week-chart" aria-label="Pages read this week">
        {days.map((day, index) => (
          <div className={`week-day ${day.current ? 'is-today' : ''}`} key={`${day.day}-${index}`}>
            <div className="bar-track"><span style={{ height: `${day.pages ? Math.max(14, (day.pages / tallest) * 100) : 5}%` }} /></div>
            <span className="week-day-label">{day.day}</span>
          </div>
        ))}
      </div>
      <div className="weekly-footer"><span><i className="legend-dot" />Pages read</span><span>Daily target: 20 pages</span></div>
    </section>
  )
}

export function PagePadiDashboard() {
  const [pagesToday, setPagesToday] = useState(15)
  const [totalPages, setTotalPages] = useState(1248)

  function handleLogSession(pages: number) {
    setPagesToday((current) => current + pages)
    setTotalPages((current) => current + pages)
  }

  return (
    <div className="dashboard-shell" id="dashboard">
      <Sidebar />
      <main className="dashboard-main">
        <header className="topbar">
          <div className="mobile-brand"><PagePadiMark /></div>
          <div className="topbar-copy">
            <p className="topbar-overline">YOUR LITTLE CORNER OF THE BOOK WORLD</p>
            <h1>Good morning, Wendi <span aria-hidden="true">✳</span></h1>
            <p>One more page is always a good idea.</p>
          </div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search aria-hidden="true" />
              <input type="search" placeholder="Find a book or buddy" aria-label="Find a book or buddy" />
              <kbd>⌘ K</kbd>
            </label>
            <button className="icon-button notification-button" type="button" aria-label="Notifications">
              <Bell aria-hidden="true" /><span className="notification-dot" />
            </button>
            <button className="topbar-profile" type="button" aria-label="Wendi Brown profile">
              <span className="user-avatar">WB</span><ChevronDown aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="dashboard-content">
          <StatsRow pagesToday={pagesToday} totalPages={totalPages} />

          <div className="dashboard-grid dashboard-grid-primary">
            <ReadingRoom />
            <BuddyFeed />
          </div>

          <div className="dashboard-grid dashboard-grid-secondary">
            <QuickLogCard onLogSession={handleLogSession} />
            <WeeklyCard pagesToday={pagesToday} />
          </div>

          <footer className="dashboard-footer">
            <span>Made for the love of a good story.</span>
            <span>Keep turning those pages <Heart aria-hidden="true" /></span>
          </footer>
        </div>
      </main>
    </div>
  )
}
