'use client'

import {
  ArrowUpRight,
  Bell,
  BookOpenCheck,
  ChevronDown,
  Home,
  LogOut,
  MessageCircle,
  Search,
  Settings2,
  Sparkles,
  UserRound,
  UsersRound,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useFirstLoad } from '@/components/motion'
import { useRefresh } from '@/components/use-refresh'
import { api } from '@/lib/api-client'
import { authClient } from '@/lib/auth-client'
import { firstName, greeting, initials, plural, timeAgo } from '@/lib/format'
import type { ShellData } from '@/lib/server/services/dashboard'

type NavKey = 'home' | 'reading' | 'peer' | 'community' | 'profile' | 'search'

const navItems: { key: Exclude<NavKey, 'search'>; href: string; label: string; short: string; icon: typeof Home }[] = [
  { key: 'home', href: '/dashboard', label: 'Home', short: 'Home', icon: Home },
  { key: 'reading', href: '/dashboard/reading', label: 'Reading Room', short: 'Reading', icon: BookOpenCheck },
  { key: 'peer', href: '/dashboard/peer', label: 'Reading Padi', short: 'Padi', icon: UsersRound },
  { key: 'community', href: '/dashboard/community', label: 'Book Community', short: 'Community', icon: UsersRound },
  { key: 'profile', href: '/dashboard/profile', label: 'Profile', short: 'Profile', icon: UserRound },
]

function activeKey(pathname: string): NavKey {
  if (pathname.startsWith('/dashboard/reading')) return 'reading'
  if (pathname.startsWith('/dashboard/peer')) return 'peer'
  if (pathname.startsWith('/dashboard/community')) return 'community'
  if (pathname.startsWith('/dashboard/profile')) return 'profile'
  if (pathname.startsWith('/dashboard/search')) return 'search'
  return 'home'
}

const headerCopy = (name: string): Record<NavKey, { eyebrow: string; title: string; subtitle: string }> => ({
  home: { eyebrow: 'YOUR LITTLE CORNER OF THE BOOK WORLD', title: `${greeting()}, ${firstName(name)}`, subtitle: 'One more page is always a good idea.' },
  reading: { eyebrow: 'A QUIETER PLACE TO READ', title: 'Your reading room', subtitle: 'Make a little time for the story you are in.' },
  peer: { eyebrow: 'YOUR PEOPLE, YOUR PAGES', title: 'Your reading Padi', subtitle: 'A little accountability goes a long way.' },
  community: { eyebrow: 'YOUR BOOK PEOPLE, ALL IN ONE PLACE', title: 'Book communities', subtitle: 'Read together, at your own pace.' },
  profile: { eyebrow: 'YOUR STORY, YOUR PAGES', title: 'Your reading profile', subtitle: 'Every little session adds up.' },
  search: { eyebrow: 'FIND YOUR WAY AROUND', title: 'Search', subtitle: 'Readers, books and your communities.' },
})

export async function signOut() {
  await authClient.signOut()
  window.location.assign('/signup')
}

function PagePadiMark() {
  return (
    <Link href="/dashboard" className="brand-mark" aria-label="PagePadi home">
      <span className="brand-icon"><img src="/icon.svg" alt="" /></span>
      <span className="brand-name">PagePadi<span>.</span></span>
    </Link>
  )
}

function Sidebar({ active, shell }: { active: NavKey; shell: ShellData }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { club, me } = shell
  return (
    <aside className="app-sidebar" aria-label="Main navigation">
      <PagePadiMark />
      <div className="sidebar-label">YOUR SPACE</div>
      <nav className="sidebar-nav">
        {navItems.map(({ key, href, label, icon: Icon }) => (
          <Link key={key} href={href} aria-current={active === key ? 'page' : undefined} aria-label={label} className={`sidebar-link ${active === key ? 'is-active' : ''}`}>
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
      <div className="sidebar-label sidebar-label-club">YOUR COMMUNITY</div>
      <Link className="club-card" href={club ? `/dashboard/community/${club.id}` : '/dashboard/community'}>
        <span className="club-avatars" aria-hidden="true"><i>{club ? initials(club.name) : '+'}</i></span>
        <span className="club-card-copy">
          <strong>{club ? club.name : 'Find your people'}</strong>
          <small>{club ? `${plural(club.members, 'reader')} · ${club.online} online` : 'Join or start a community'}</small>
        </span>
        <ArrowUpRight aria-hidden="true" />
      </Link>
      <div className="sidebar-bottom">
        <Link aria-label="Settings" className="sidebar-link" href="/dashboard/profile"><Settings2 aria-hidden="true" /><span>Settings</span></Link>
        <div className="sidebar-user-wrap">
          <button className="sidebar-user" type="button" aria-expanded={menuOpen} aria-haspopup="menu" onClick={() => setMenuOpen((open) => !open)}>
            <span className="user-avatar">{initials(me.name)}</span>
            <span className="sidebar-user-copy"><strong>{me.name}</strong><small>{me.bio || 'Curious reader'}</small></span>
            <ChevronDown aria-hidden="true" />
          </button>
          {menuOpen ? (
            <div className="popover-menu sidebar-user-menu" role="menu">
              <Link href="/dashboard/profile" role="menuitem" onClick={() => setMenuOpen(false)}><UserRound aria-hidden="true" />Your profile</Link>
              <button type="button" role="menuitem" onClick={signOut}><LogOut aria-hidden="true" />Sign out</button>
            </div>
          ) : null}
        </div>
      </div>
    </aside>
  )
}

function MobileNavigation({ active }: { active: NavKey }) {
  return (
    <nav className="mobile-nav" aria-label="Main navigation">
      {navItems.map(({ key, href, short, icon: Icon }) => (
        <Link key={key} href={href} className={`mobile-nav-item ${active === key ? 'is-active' : ''}`} aria-current={active === key ? 'page' : undefined}>
          <Icon aria-hidden="true" />
          <span>{short}</span>
        </Link>
      ))}
    </nav>
  )
}

function NotificationsButton({ shell }: { shell: ShellData }) {
  const [open, setOpen] = useState(false)
  const { refresh } = useRefresh()
  const ref = useRef<HTMLDivElement>(null)
  const { nudges, comments, pendingRequests, unread } = shell.notifications

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  async function toggle() {
    const next = !open
    setOpen(next)
    if (!next && (nudges.length || comments.length)) {
      await api('/api/notifications/read', { method: 'POST' }).catch(() => undefined)
      refresh()
    }
  }

  return (
    <div className="notification-wrap" ref={ref}>
      <button className="icon-button notification-button" type="button" aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'} aria-expanded={open} onClick={toggle}>
        <Bell aria-hidden="true" />{unread ? <span className="notification-dot" /> : null}
      </button>
      {open ? (
        <div className="popover-menu notification-panel" role="dialog" aria-label="Notifications">
          <strong className="popover-title">Notifications</strong>
          {pendingRequests ? (
            <Link href="/dashboard/peer" onClick={() => setOpen(false)}>
              <UsersRound aria-hidden="true" />{plural(pendingRequests, 'reader')} would like to read with you
            </Link>
          ) : null}
          {comments.map((c) => (
            <Link key={c.id} href="/dashboard/reading" onClick={() => setOpen(false)}>
              <MessageCircle aria-hidden="true" />
              <span suppressHydrationWarning><b>{firstName(c.name)}</b> replied{c.bookTitle ? ` on ${c.bookTitle}` : ''}: “{c.body.slice(0, 60)}” · {timeAgo(c.createdAt)}</span>
            </Link>
          ))}
          {nudges.map((nudge) => (
            <p key={nudge.id}><Sparkles aria-hidden="true" /><span suppressHydrationWarning><b>{firstName(nudge.name)}</b> sent you a nudge · {timeAgo(nudge.createdAt)}</span></p>
          ))}
          {!unread ? <p className="popover-empty">You&apos;re all caught up.</p> : null}
        </div>
      ) : null}
    </div>
  )
}

function SearchBox() {
  const router = useRouter()
  const params = useSearchParams()
  const pathname = usePathname()
  const [query, setQuery] = useState(pathname.startsWith('/dashboard/search') ? (params.get('q') ?? '') : '')
  const inputRef = useRef<HTMLInputElement>(null)

  // ⌘K / Ctrl+K focuses search.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const q = query.trim()
    router.push(q ? `/dashboard/search?q=${encodeURIComponent(q)}` : '/dashboard/search')
  }

  return (
    <form
      className="search-box"
      role="search"
      onSubmit={submit}
      onClick={() => {
        // On phones the field is hidden behind the icon, so open the search page instead.
        if (inputRef.current?.offsetParent === null) router.push('/dashboard/search')
        else inputRef.current?.focus()
      }}
    >
      <Search aria-hidden="true" />
      <input ref={inputRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a book or buddy" aria-label="Find a book or buddy" />
      <kbd>⌘ K</kbd>
    </form>
  )
}

export function AppShell({ shell, children }: { shell: ShellData; children: ReactNode }) {
  const pathname = usePathname()
  const active = activeKey(pathname)
  const firstLoad = useFirstLoad()
  // The greeting depends on the reader's clock, so it settles after hydration.
  const [copy, setCopy] = useState(() => headerCopy(shell.me.name))
  useEffect(() => setCopy(headerCopy(shell.me.name)), [shell.me.name])
  const header = copy[active]

  return (
    <div className={`dashboard-shell ${firstLoad ? 'is-entering' : ''}`} id="dashboard">
      <Sidebar active={active} shell={shell} />
      <main className="dashboard-main">
        <header className="topbar">
          <div className="mobile-brand"><PagePadiMark /></div>
          <div className="topbar-copy" key={active}>
            <p className="topbar-overline">{header.eyebrow}</p>
            <h1 suppressHydrationWarning>{header.title}{active === 'home' ? <span aria-hidden="true">✳</span> : null}</h1>
            <p>{header.subtitle}</p>
          </div>
          <div className="topbar-actions">
            <Suspense fallback={<div className="search-box" aria-hidden="true" />}>
              <SearchBox />
            </Suspense>
            <NotificationsButton shell={shell} />
            <Link className="topbar-profile" href="/dashboard/profile" aria-label={`${shell.me.name} profile`}>
              <span className="user-avatar">{initials(shell.me.name)}</span><ChevronDown aria-hidden="true" />
            </Link>
          </div>
        </header>
        <div className="dashboard-content dashboard-view" key={pathname}>{children}</div>
      </main>
      <MobileNavigation active={active} />
    </div>
  )
}
