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
  BookOpenCheck,
  Search,
  Settings2,
  Sparkles,
  UserRound,
  UsersRound,
} from 'lucide-react'
import { useState } from 'react'
import { ReadingRoom } from '@/components/pagepadi-reading-room'
import { QuickLogCard, type LoggedSession } from '@/components/pagepadi-quick-log'
import { BuddyFeed } from '@/components/pagepadi-buddy-feed'
import { BookCommunityView, PeerHubView, ProfileView } from '@/components/pagepadi-views'

type NavKey = 'home' | 'peer' | 'reading' | 'community' | 'profile'
type PageRange = 'today' | 'week' | 'month' | 'all-time'

const navItems: { key: NavKey; label: string; icon: typeof Home }[] = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'peer', label: 'Peer', icon: UsersRound },
  { key: 'reading', label: 'Reading Room', icon: BookOpenCheck },
  { key: 'community', label: 'Book Community', icon: UsersRound },
  { key: 'profile', label: 'Profile', icon: UserRound },
]

function PagePadiMark() {
  return (
    <a href="#dashboard" className="brand-mark" aria-label="PagePadi home">
      <span className="brand-icon"><img src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Gemini_Generated_Image_1cn86z1cn86z1cn8-h5tk6Z0IGoO5U7dD4yY6v8hwLYkcKf.jpg" alt="" /></span>
      <span className="brand-name">PagePadi<span>.</span></span>
    </a>
  )
}

function Sidebar({ active, onNavigate }: { active: NavKey; onNavigate: (key: NavKey) => void }) {
  return (
    <aside className="app-sidebar" aria-label="Main navigation">
      <PagePadiMark />
      <div className="sidebar-label">YOUR SPACE</div>
      <nav className="sidebar-nav">
        {navItems.map(({ label, key, icon: Icon }) => (
          <button
            aria-current={active === key ? 'page' : undefined}
            aria-label={label}
            className={`sidebar-link ${active === key ? 'is-active' : ''}`}
            data-nav={key}
            key={key}
            onClick={() => onNavigate(key)}
            type="button"
          >
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-label sidebar-label-club">YOUR COMMUNITY</div>
      <button className="club-card" type="button" onClick={() => onNavigate('community')}>
        <span className="club-avatars" aria-hidden="true"><i>SM</i><i>JL</i><i>AK</i></span>
        <span className="club-card-copy"><strong>The Sunday Pages</strong><small>4 readers · 2 online</small></span>
        <ArrowUpRight aria-hidden="true" />
      </button>
      <div className="sidebar-bottom">
        <a aria-label="Help and feedback" className="sidebar-link" href="#help"><CircleHelp aria-hidden="true" /><span>Help &amp; feedback</span></a>
        <a aria-label="Settings" className="sidebar-link" href="#settings"><Settings2 aria-hidden="true" /><span>Settings</span></a>
        <div className="sidebar-user">
          <span className="user-avatar">WB</span>
          <span className="sidebar-user-copy"><strong>Wendi Brown</strong><small>Curious reader</small></span>
          <ChevronDown aria-hidden="true" />
        </div>
      </div>
    </aside>
  )
}

function MobileNavigation({ active, onNavigate }: { active: NavKey; onNavigate: (key: NavKey) => void }) {
  return (
    <nav className="mobile-nav" aria-label="Main navigation">
      {navItems.map(({ key, label, icon: Icon }) => <button className={`mobile-nav-item ${active === key ? 'is-active' : ''}`} data-nav={key} type="button" key={key} aria-current={active === key ? 'page' : undefined} onClick={() => onNavigate(key)}><Icon aria-hidden="true" /><span>{label === 'Book Community' ? 'Community' : label}</span></button>)}
    </nav>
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

function StatsRow({ pagesToday, pagesThisWeek, pagesThisMonth, totalPages, range, onRangeChange }: { pagesToday: number; pagesThisWeek: number; pagesThisMonth: number; totalPages: number; range: PageRange; onRangeChange: (range: PageRange) => void }) {
  const rangeValues: Record<PageRange, number> = { today: pagesToday, week: pagesThisWeek, month: pagesThisMonth, 'all-time': totalPages }
  const rangeLabels: Record<PageRange, string> = { today: 'Today', week: '1 week', month: '1 month', 'all-time': 'All-time' }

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
          <span className="stat-corner-note">{rangeLabels[range]}</span>
        </div>
        <div className="stat-number"><strong>{rangeValues[range].toLocaleString()}</strong><span>pages</span></div>
        <div className="stat-range-toggle" role="group" aria-label="Pages read time range">
          {([{ key: 'today', label: 'Today' }, { key: 'week', label: '1W' }, { key: 'month', label: '1M' }, { key: 'all-time', label: 'All' }] as const).map(({ key, label }) => <button type="button" key={key} aria-label={rangeLabels[key]} aria-pressed={range === key} className={range === key ? 'is-selected' : ''} onClick={() => onRangeChange(key)}>{label}</button>)}
        </div>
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
  const [pagesThisWeek, setPagesThisWeek] = useState(60)
  const [pagesThisMonth, setPagesThisMonth] = useState(286)
  const [totalPages, setTotalPages] = useState(1248)
  const [readingMinutes, setReadingMinutes] = useState(1980)
  const [range, setRange] = useState<PageRange>('today')
  const [activePanel, setActivePanel] = useState<NavKey>('home')
  const [activeNav, setActiveNav] = useState<NavKey>('home')

  function handleLogSession(session: LoggedSession) {
    setPagesToday((current) => current + session.pages)
    setPagesThisWeek((current) => current + session.pages)
    setPagesThisMonth((current) => current + session.pages)
    setTotalPages((current) => current + session.pages)
    setReadingMinutes((current) => current + session.minutes)
  }

  function navigate(key: NavKey) {
    if (key === 'reading') {
      setActivePanel('home')
      setActiveNav('reading')
      window.setTimeout(() => document.getElementById('reading-room')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40)
      return
    }
    setActivePanel(key)
    setActiveNav(key)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const headerCopy: Record<NavKey, { eyebrow: string; title: string; subtitle: string }> = {
    home: { eyebrow: 'YOUR LITTLE CORNER OF THE BOOK WORLD', title: 'Good morning, Wendi', subtitle: 'One more page is always a good idea.' },
    peer: { eyebrow: 'YOUR PEOPLE, YOUR PAGES', title: 'Find your reading Padi', subtitle: 'A little accountability goes a long way.' },
    reading: { eyebrow: 'A QUIETER PLACE TO READ', title: 'Your reading room', subtitle: 'Make a little time for the story you are in.' },
    community: { eyebrow: 'YOUR BOOK PEOPLE, ALL IN ONE PLACE', title: 'Book communities', subtitle: 'Read together, at your own pace.' },
    profile: { eyebrow: 'YOUR STORY, YOUR PAGES', title: 'Your reading profile', subtitle: 'Every little session adds up.' },
  }

  return (
    <div className="dashboard-shell" id="dashboard">
      <Sidebar active={activeNav} onNavigate={navigate} />
      <main className="dashboard-main">
        <header className="topbar">
          <div className="mobile-brand"><PagePadiMark /></div>
          <div className="topbar-copy">
            <p className="topbar-overline">{headerCopy[activeNav].eyebrow}</p>
            <h1>{headerCopy[activeNav].title}{activeNav === 'home' ? <span aria-hidden="true">✳</span> : null}</h1>
            <p>{headerCopy[activeNav].subtitle}</p>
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
            <button className="topbar-profile" type="button" aria-label="Wendi Brown profile" onClick={() => navigate('profile')}>
              <span className="user-avatar">WB</span><ChevronDown aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="dashboard-content dashboard-view" hidden={activePanel !== 'home'}>
          <StatsRow pagesToday={pagesToday} pagesThisWeek={pagesThisWeek} pagesThisMonth={pagesThisMonth} totalPages={totalPages} range={range} onRangeChange={setRange} />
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
        <div className="dashboard-content dashboard-view" hidden={activePanel !== 'peer'}><PeerHubView pagesToday={pagesToday} /></div>
        <div className="dashboard-content dashboard-view" hidden={activePanel !== 'community'}><BookCommunityView /></div>
        <div className="dashboard-content dashboard-view" hidden={activePanel !== 'profile'}><ProfileView pagesRead={totalPages} streak={12} readingHours={readingMinutes / 60} pagesPerWeek={pagesThisWeek} onViewCommunities={() => navigate('community')} /></div>
      </main>
      <MobileNavigation active={activeNav} onNavigate={navigate} />
    </div>
  )
}
