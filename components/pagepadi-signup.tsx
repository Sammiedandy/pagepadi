'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Apple, ArrowRight, BookOpen, Check, ChevronLeft, LockKeyhole, Sparkles, UsersRound } from 'lucide-react'
import { Button } from '@/components/ui/button'

type SignupStage = 'account' | 'setup' | 'complete'
type AuthMode = 'signup' | 'login'

const interests = ['Personal growth', 'Contemporary fiction', 'Memoir', 'Creativity', 'Mystery', 'History']

export function PagePadiSignup({ initialInviteCode = '' }: { initialInviteCode?: string }) {
  const [stage, setStage] = useState<SignupStage>('account')
  const [mode, setMode] = useState<AuthMode>('signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState(initialInviteCode)
  const [showInvite, setShowInvite] = useState(Boolean(initialInviteCode))
  const [targetMode, setTargetMode] = useState<'pages' | 'minutes'>('pages')
  const [target, setTarget] = useState('20')
  const [book, setBook] = useState('The Creative Act')
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['Personal growth', 'Creativity'])
  const [notice, setNotice] = useState('')

  function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('')
    if (mode === 'login') {
      setNotice('Sign-in is not connected in this local preview. You can explore the dashboard instead.')
      return
    }
    setStage('setup')
  }

  function toggleInterest(interest: string) {
    setSelectedInterests((current) => current.includes(interest) ? current.filter((item) => item !== interest) : [...current, interest])
  }

  function finishSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStage('complete')
  }

  if (stage === 'setup') {
    return (
      <main className="signup-shell signup-setup-shell">
        <header className="signup-header"><Link href="/signup" className="signup-brand" aria-label="PagePadi signup"><span className="signup-mark"><img src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Gemini_Generated_Image_1cn86z1cn86z1cn8-h5tk6Z0IGoO5U7dD4yY6v8hwLYkcKf.jpg" alt="" /></span><span>PagePadi<span>.</span></span></Link><span className="signup-step-label">YOUR READING RHYTHM <b>02 / 02</b></span></header>
        <section className="setup-card" aria-labelledby="setup-title">
          <button className="setup-back-link" type="button" onClick={() => setStage('account')}><ChevronLeft aria-hidden="true" />Back to your details</button>
          <span className="setup-sparkle"><Sparkles aria-hidden="true" /></span>
          <span className="eyebrow">A LITTLE SETUP, THEN YOU&apos;RE OFF</span>
          <h1 id="setup-title">Let&apos;s make reading yours.</h1>
          <p>Choose a gentle daily target and tell us what you love to read. You can change this any time.</p>
          <form onSubmit={finishSetup}>
            <fieldset className="setup-target-field"><legend>Your daily reading target</legend><div className="target-mode-toggle" role="group" aria-label="Daily target unit"><button type="button" className={targetMode === 'pages' ? 'is-selected' : ''} aria-pressed={targetMode === 'pages'} onClick={() => { setTargetMode('pages'); setTarget('20') }}>Pages</button><button type="button" className={targetMode === 'minutes' ? 'is-selected' : ''} aria-pressed={targetMode === 'minutes'} onClick={() => { setTargetMode('minutes'); setTarget('25') }}>Minutes</button></div><label className="target-number-field" htmlFor="daily-target"><input id="daily-target" type="number" min="1" max="240" value={target} onChange={(event) => setTarget(event.target.value)} required /><span>{targetMode} a day</span></label></fieldset>
            <fieldset className="setup-interest-field"><legend>What do you like to read?</legend><p>Choose a few so we can find your kind of reader.</p><div className="setup-interest-grid">{interests.map((interest) => <label className={`setup-interest-chip ${selectedInterests.includes(interest) ? 'is-selected' : ''}`} key={interest}><input type="checkbox" checked={selectedInterests.includes(interest)} onChange={() => toggleInterest(interest)} /><span>{interest}</span>{selectedInterests.includes(interest) ? <Check aria-hidden="true" /> : null}</label>)}</div></fieldset>
            <label className="setup-book-field" htmlFor="starting-book"><span>What are you reading right now?</span><span className="setup-book-input"><BookOpen aria-hidden="true" /><input id="starting-book" value={book} onChange={(event) => setBook(event.target.value)} placeholder="Enter a book title" required /></span><small>Not reading anything yet? Add a book you&apos;d like to start.</small></label>
            <Button className="signup-submit-button" type="submit">Start my first streak<ArrowRight data-icon="inline-end" /></Button>
          </form>
          {inviteCode ? <p className="signup-invite-status">You were invited with code <strong>{inviteCode}</strong>. Your community is part of this preview setup.</p> : null}
          <p className="signup-prototype-note"><LockKeyhole aria-hidden="true" />This preview doesn&apos;t save account details or setup choices.</p>
        </section>
      </main>
    )
  }

  if (stage === 'complete') {
    return (
      <main className="signup-shell signup-complete-shell">
        <header className="signup-header"><Link href="/signup" className="signup-brand" aria-label="PagePadi signup"><span className="signup-mark"><img src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Gemini_Generated_Image_1cn86z1cn86z1cn8-h5tk6Z0IGoO5U7dD4yY6v8hwLYkcKf.jpg" alt="" /></span><span>PagePadi<span>.</span></span></Link></header>
        <section className="signup-complete-card" aria-labelledby="complete-title"><span className="complete-check"><Check aria-hidden="true" /></span><span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span><h1 id="complete-title">You&apos;re in, {name.trim().split(/\s+/)[0] || 'reader'}.</h1><p>Your {target} {targetMode} goal is set. Your first read is already waiting.</p><div className="complete-book-row"><BookOpen aria-hidden="true" /><span><strong>{book}</strong><small>{selectedInterests.length ? selectedInterests.join(' · ') : 'Your reading interests'}</small></span></div><Link href="/dashboard" className="signup-submit-button signup-dashboard-link">Open my dashboard<ArrowRight aria-hidden="true" /></Link><p className="signup-prototype-note"><LockKeyhole aria-hidden="true" />This is a local product preview; no account was created.</p></section>
      </main>
    )
  }

  return (
    <main className="signup-shell">
      <header className="signup-header"><Link href="/" className="signup-brand" aria-label="PagePadi home"><span className="signup-mark"><img src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Gemini_Generated_Image_1cn86z1cn86z1cn8-h5tk6Z0IGoO5U7dD4yY6v8hwLYkcKf.jpg" alt="" /></span><span>PagePadi<span>.</span></span></Link><span className="signup-header-prompt">Already reading with us? <button type="button" onClick={() => { setMode('login'); setNotice('') }}>Log in</button><Link href="/dashboard">Preview dashboard</Link></span></header>
      <section className="signup-hero" aria-labelledby="signup-hero-title">
        <div className="signup-hero-copy"><span className="signup-kicker"><span /> READ A LITTLE. SHOW UP OFTEN.</span><h1 id="signup-hero-title">Build a reading habit <em>you won&apos;t quit.</em></h1><p>PagePadi connects you with accountability partners and private book clubs to keep your pages turning, your focus sharp, and your streaks alive.</p><div className="signup-hero-actions"><Button className="signup-hero-primary" type="button" onClick={() => { setMode('signup'); window.setTimeout(() => document.getElementById('account-name')?.focus(), 0) }}>Start your first streak<ArrowRight data-icon="inline-end" /></Button><button className="signup-hero-secondary" type="button" onClick={() => { setMode('signup'); setShowInvite(true); window.setTimeout(() => document.getElementById('invite-code')?.focus(), 0) }}>I have a club invite link<ArrowRight aria-hidden="true" /></button></div><div className="signup-social-proof"><span className="signup-proof-avatars"><i>SM</i><i>JL</i><i>AK</i></span><span><strong>Better together.</strong> One chapter at a time.</span></div></div>
        <section className="signup-form-card" id="account-card" aria-labelledby="signup-card-title"><div className="signup-card-top"><span className="signup-card-mark"><BookOpen aria-hidden="true" /></span><span className="signup-card-step">01 <i /> 02</span></div><span className="eyebrow">A PLACE FOR YOUR NEXT CHAPTER</span><h2 id="signup-card-title">{mode === 'signup' ? 'Welcome to the club.' : 'Welcome back.'}</h2><p className="signup-card-subtitle">{mode === 'signup' ? 'Let’s make your reading time count.' : 'Pick up where your last good chapter left off.'}</p>
          <div className="signup-mode-tabs" role="group" aria-label="Account access"><button type="button" aria-pressed={mode === 'signup'} className={mode === 'signup' ? 'is-selected' : ''} onClick={() => { setMode('signup'); setNotice('') }}>Sign up</button><button type="button" aria-pressed={mode === 'login'} className={mode === 'login' ? 'is-selected' : ''} onClick={() => { setMode('login'); setNotice('') }}>Log in</button></div>
          <div className="signup-social-buttons"><button type="button" onClick={() => setNotice('Google sign-in is not connected in this preview.')}><span className="social-letter social-google">G</span>Continue with Google</button><button type="button" onClick={() => setNotice('Apple sign-in is not connected in this preview.')}><Apple className="social-apple-icon" aria-hidden="true" />Continue with Apple</button></div>
          <div className="signup-divider"><span />or with email<span /></div>
          <form className="signup-account-form" onSubmit={submitAccount}>
            {mode === 'signup' ? <label htmlFor="account-name">Name or nickname<input id="account-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="How should we call you?" required /></label> : null}
            <label htmlFor="account-email">Email address<input id="account-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
            <label htmlFor="account-password">Password<input id="account-password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" required /></label>
            {showInvite ? <label htmlFor="invite-code">Club invite code<input id="invite-code" autoComplete="off" value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} placeholder="Paste your community code" /></label> : null}
            <Button className="signup-submit-button" type="submit">{mode === 'signup' ? 'Create my account' : 'Log in to PagePadi'}<ArrowRight data-icon="inline-end" /></Button>
          </form>
          <p className="signup-terms">By signing up, you agree to read more books and our <a href="#terms">Terms of Service</a>.</p>
          {notice ? <p className="signup-notice" aria-live="polite">{notice}</p> : <p className="signup-prototype-note"><LockKeyhole aria-hidden="true" />Prototype only — account details aren&apos;t saved.</p>}
        </section>
      </section>
      <section className="signup-features" aria-label="Why PagePadi"><article><span><UsersRound aria-hidden="true" /></span><h3>Find your reading Padi.</h3><p>Meet a like-minded reader, build a duo streak, and send a friendly nudge on the days life gets busy.</p></article><article><span><Sparkles aria-hidden="true" /></span><h3>Your club, in sync.</h3><p>Invite your book people, choose a shared read, and see how everyone is moving through it.</p></article><article><span><BookOpen aria-hidden="true" /></span><h3>Make room to read.</h3><p>Focus with a simple timer, log your pages, and keep the good thoughts from each session.</p></article></section>
      <footer className="signup-footer"><span>© 2026 PagePadi. Read consistently. Together.</span><nav aria-label="Footer links"><a href="#about">About</a><a href="#contact">Contact</a><a href="#privacy">Privacy</a><a href="#terms">Terms</a><Link href="/dashboard">Preview dashboard</Link></nav></footer>
    </main>
  )
}
