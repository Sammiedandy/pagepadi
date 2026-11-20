'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, BookOpen, Check, LockKeyhole, Sparkles, UsersRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { api, errorMessage } from '@/lib/api-client'
import { authClient } from '@/lib/auth-client'
import { READING_INTERESTS } from '@/lib/constants'
import { firstName } from '@/lib/format'

type SignupStage = 'account' | 'setup' | 'complete'
type AuthMode = 'signup' | 'login'

type SignupProps = {
  initialInviteCode?: string
  /** Signed in but not set up yet: start on the reading-rhythm step. */
  initialStage?: SignupStage
  initialName?: string
}

function SignupHeader({ href, label, children }: { href: string; label: string; children?: ReactNode }) {
  return (
    <header className="signup-header">
      <Link href={href} className="signup-brand" aria-label={label}>
        <span className="signup-mark"><img src="/icon.svg" alt="" /></span>
        <span>PagePadi<span>.</span></span>
      </Link>
      {children}
    </header>
  )
}

export function PagePadiSignup({ initialInviteCode = '', initialStage = 'account', initialName = '' }: SignupProps) {
  const router = useRouter()
  const [stage, setStage] = useState<SignupStage>(initialStage)
  const [mode, setMode] = useState<AuthMode>('signup')
  const [name, setName] = useState(initialName)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState(initialInviteCode)
  const [showInvite, setShowInvite] = useState(Boolean(initialInviteCode))
  const [targetMode, setTargetMode] = useState<'pages' | 'minutes'>('pages')
  const [target, setTarget] = useState('20')
  const [book, setBook] = useState('')
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['Personal growth', 'Creativity'])
  const [notice, setNotice] = useState('')
  const [inviteNotice, setInviteNotice] = useState('')
  const [pending, setPending] = useState(false)

  function switchMode(next: AuthMode) {
    setMode(next)
    setNotice('')
  }

  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('')
    setPending(true)
    try {
      if (mode === 'login') {
        const { error } = await authClient.signIn.email({ email, password })
        if (error) throw new Error(error.message ?? 'That email and password do not match.')
        router.push(inviteCode ? `/dashboard?invite=${encodeURIComponent(inviteCode)}` : '/dashboard')
        router.refresh()
        return
      }
      const { error } = await authClient.signUp.email({ name: name.trim(), email, password })
      if (error) throw new Error(error.message ?? 'We could not create your account.')
      setStage('setup')
    } catch (error) {
      setNotice(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  function toggleInterest(interest: string) {
    setSelectedInterests((current) => (current.includes(interest) ? current.filter((item) => item !== interest) : [...current, interest]))
  }

  async function finishSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('')
    setPending(true)
    try {
      await api('/api/me', {
        method: 'PATCH',
        body: {
          dailyTarget: Number(target),
          targetUnit: targetMode,
          interests: selectedInterests,
          currentBook: book.trim() ? { title: book.trim() } : undefined,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          completeOnboarding: true,
        },
      })
      if (inviteCode.trim()) {
        try {
          const { community } = await api<{ community: { name: string } }>('/api/communities/join', { body: { code: inviteCode } })
          setInviteNotice(`You joined ${community.name}.`)
        } catch (error) {
          setInviteNotice(`${errorMessage(error)} You can join from your dashboard later.`)
        }
      }
      setStage('complete')
    } catch (error) {
      setNotice(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  if (stage === 'setup') {
    return (
      <main className="signup-shell signup-setup-shell">
        <SignupHeader href="/signup" label="PagePadi signup">
          <span className="signup-step-label">YOUR READING RHYTHM <b>02 / 02</b></span>
        </SignupHeader>
        <section className="setup-card" aria-labelledby="setup-title">
          <span className="setup-sparkle"><Sparkles aria-hidden="true" /></span>
          <span className="eyebrow">A LITTLE SETUP, THEN YOU&apos;RE OFF</span>
          <h1 id="setup-title">Let&apos;s make reading yours.</h1>
          <p>Choose a gentle daily target and tell us what you love to read. You can change this any time.</p>
          <form onSubmit={finishSetup}>
            <fieldset className="setup-target-field">
              <legend>Your daily reading target</legend>
              <div className="target-mode-toggle" role="group" aria-label="Daily target unit">
                <button type="button" className={targetMode === 'pages' ? 'is-selected' : ''} aria-pressed={targetMode === 'pages'} onClick={() => { setTargetMode('pages'); setTarget('20') }}>Pages</button>
                <button type="button" className={targetMode === 'minutes' ? 'is-selected' : ''} aria-pressed={targetMode === 'minutes'} onClick={() => { setTargetMode('minutes'); setTarget('25') }}>Minutes</button>
              </div>
              <label className="target-number-field" htmlFor="daily-target">
                <input id="daily-target" type="number" inputMode="numeric" min="1" max="240" value={target} onChange={(event) => setTarget(event.target.value)} required />
                <span>{targetMode} a day</span>
              </label>
            </fieldset>
            <fieldset className="setup-interest-field">
              <legend>What do you like to read?</legend>
              <p>Choose a few so we can find your kind of reader.</p>
              <div className="setup-interest-grid">
                {READING_INTERESTS.map((interest) => {
                  const selected = selectedInterests.includes(interest)
                  return (
                    <label className={`setup-interest-chip ${selected ? 'is-selected' : ''}`} key={interest}>
                      <input type="checkbox" checked={selected} onChange={() => toggleInterest(interest)} />
                      <span>{interest}</span>
                      {selected ? <Check aria-hidden="true" /> : null}
                    </label>
                  )
                })}
              </div>
            </fieldset>
            <label className="setup-book-field" htmlFor="starting-book">
              <span>What are you reading right now?</span>
              <span className="setup-book-input">
                <BookOpen aria-hidden="true" />
                <input id="starting-book" value={book} onChange={(event) => setBook(event.target.value)} placeholder="Enter a book title" maxLength={200} />
              </span>
              <small>Not reading anything yet? Add a book you&apos;d like to start, or skip this for now.</small>
            </label>
            <Button className="signup-submit-button" type="submit" disabled={pending}>
              {pending ? 'Saving…' : 'Start my first streak'}<ArrowRight data-icon="inline-end" />
            </Button>
          </form>
          {notice ? <p className="signup-notice" role="alert">{notice}</p> : null}
          {inviteCode ? <p className="signup-invite-status">You were invited with code <strong>{inviteCode}</strong>. We&apos;ll add you to that community when you finish.</p> : null}
        </section>
      </main>
    )
  }

  if (stage === 'complete') {
    return (
      <main className="signup-shell signup-complete-shell">
        <SignupHeader href="/dashboard" label="PagePadi dashboard" />
        <section className="signup-complete-card" aria-labelledby="complete-title">
          <span className="complete-check"><Check aria-hidden="true" /></span>
          <span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span>
          <h1 id="complete-title">You&apos;re in, {firstName(name)}.</h1>
          <p>Your {target} {targetMode} goal is set. {book.trim() ? 'Your first read is already waiting.' : 'Add a book from your dashboard whenever you are ready.'}</p>
          <div className="complete-book-row">
            <BookOpen aria-hidden="true" />
            <span>
              <strong>{book.trim() || 'Your next great read'}</strong>
              <small>{selectedInterests.length ? selectedInterests.join(' · ') : 'Your reading interests'}</small>
            </span>
          </div>
          <Link href="/dashboard" className="signup-submit-button signup-dashboard-link">Open my dashboard<ArrowRight aria-hidden="true" /></Link>
          {inviteNotice ? <p className="signup-invite-status" aria-live="polite">{inviteNotice}</p> : null}
        </section>
      </main>
    )
  }

  return (
    <main className="signup-shell">
      <SignupHeader href="/" label="PagePadi home">
        <span className="signup-header-prompt">
          Already reading with us? <button type="button" onClick={() => switchMode('login')}>Log in</button>
        </span>
      </SignupHeader>
      <section className="signup-hero" aria-labelledby="signup-hero-title">
        <div className="signup-hero-copy">
          <span className="signup-kicker"><span /> READ A LITTLE. SHOW UP OFTEN.</span>
          <h1 id="signup-hero-title">Build a reading habit <em>you won&apos;t quit.</em></h1>
          <p>PagePadi connects you with accountability partners and private book clubs to keep your pages turning, your focus sharp, and your streaks alive.</p>
          <div className="signup-hero-actions">
            <Button className="signup-hero-primary" type="button" onClick={() => { switchMode('signup'); window.setTimeout(() => document.getElementById('account-name')?.focus(), 0) }}>
              Start your first streak<ArrowRight data-icon="inline-end" />
            </Button>
            <button className="signup-hero-secondary" type="button" onClick={() => { switchMode('signup'); setShowInvite(true); window.setTimeout(() => document.getElementById('invite-code')?.focus(), 0) }}>
              I have a club invite link<ArrowRight aria-hidden="true" />
            </button>
          </div>
          <div className="signup-social-proof">
            <span><strong>Better together.</strong> One chapter at a time.</span>
          </div>
        </div>
        <section className="signup-form-card" id="account-card" aria-labelledby="signup-card-title">
          <div className="signup-card-top">
            <span className="signup-card-mark"><BookOpen aria-hidden="true" /></span>
            <span className="signup-card-step">01 <i /> 02</span>
          </div>
          <span className="eyebrow">A PLACE FOR YOUR NEXT CHAPTER</span>
          <h2 id="signup-card-title">{mode === 'signup' ? 'Welcome to the club.' : 'Welcome back.'}</h2>
          <p className="signup-card-subtitle">{mode === 'signup' ? 'Let’s make your reading time count.' : 'Pick up where your last good chapter left off.'}</p>
          <div className="signup-mode-tabs" role="group" aria-label="Account access">
            <button type="button" aria-pressed={mode === 'signup'} className={mode === 'signup' ? 'is-selected' : ''} onClick={() => switchMode('signup')}>Sign up</button>
            <button type="button" aria-pressed={mode === 'login'} className={mode === 'login' ? 'is-selected' : ''} onClick={() => switchMode('login')}>Log in</button>
          </div>
          <form className="signup-account-form" onSubmit={submitAccount}>
            {mode === 'signup' ? (
              <label htmlFor="account-name">Name or nickname
                <input id="account-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="How should we call you?" maxLength={80} required />
              </label>
            ) : null}
            <label htmlFor="account-email">Email address
              <input id="account-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
            </label>
            <label htmlFor="account-password">Password
              <input id="account-password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" required />
            </label>
            {showInvite ? (
              <label htmlFor="invite-code">Club invite code
                <input id="invite-code" autoComplete="off" value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} placeholder="Paste your community code" />
              </label>
            ) : null}
            <Button className="signup-submit-button" type="submit" disabled={pending}>
              {pending ? 'One moment…' : mode === 'signup' ? 'Create my account' : 'Log in to PagePadi'}<ArrowRight data-icon="inline-end" />
            </Button>
          </form>
          {notice ? (
            <p className="signup-notice" role="alert">{notice}</p>
          ) : (
            <p className="signup-prototype-note"><LockKeyhole aria-hidden="true" />Your password is stored securely as a hash and never shared.</p>
          )}
        </section>
      </section>
      <section className="signup-features" aria-label="Why PagePadi">
        <article><span><UsersRound aria-hidden="true" /></span><h3>Find your reading Padi.</h3><p>Meet a like-minded reader, build a duo streak, and send a friendly nudge on the days life gets busy.</p></article>
        <article><span><Sparkles aria-hidden="true" /></span><h3>Your club, in sync.</h3><p>Invite your book people, choose a shared read, and see how everyone is moving through it.</p></article>
        <article><span><BookOpen aria-hidden="true" /></span><h3>Make room to read.</h3><p>Focus with a simple timer, log your pages, and keep the good thoughts from each session.</p></article>
      </section>
      <footer className="signup-footer">
        <span>© 2026 PagePadi. Read consistently. Together.</span>
      </footer>
    </main>
  )
}
