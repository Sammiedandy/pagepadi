'use client'

import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleCheck,
  Copy,
  Flame,
  HeartHandshake,
  LockKeyhole,
  Plus,
  Send,
  Sparkles,
  UsersRound,
} from 'lucide-react'

type BookCommunity = {
  id: string
  name: string
  members: number
  online: number
  role: 'Admin' | 'Member'
  book: string
  progress: number
  code: string
}

const initialCommunities: BookCommunity[] = [
  { id: 'sunday-pages', name: 'The Sunday Pages', members: 4, online: 2, role: 'Admin', book: 'The Creative Act', progress: 104, code: 'SUNDAYPAGES' },
  { id: 'after-hours', name: 'After Hours Readers', members: 12, online: 5, role: 'Member', book: 'The Midnight Library', progress: 186, code: 'AFTERHOURS' },
]

type BookNomination = { id: string; title: string; author: string; votes: number }

const initialBookNominations: BookNomination[] = [
  { id: 'project-hail-mary', title: 'Project Hail Mary', author: 'Andy Weir', votes: 4 },
  { id: 'a-man-called-ove', title: 'A Man Called Ove', author: 'Fredrik Backman', votes: 2 },
  { id: 'the-housemaid', title: 'The Housemaid', author: 'Freida McFadden', votes: 1 },
]

const readingInterests = ['Personal growth', 'Contemporary fiction', 'Memoir', 'Creativity']

const matchSuggestions = [
  { id: 'noor', name: 'Noor Adebayo', initials: 'NA', location: 'Lagos, Nigeria', overlap: '3 shared interests', interests: 'Personal growth · Memoir', book: 'Educated', color: 'peer-avatar-gold' },
  { id: 'miles', name: 'Miles Okafor', initials: 'MO', location: 'Abuja, Nigeria', overlap: '2 shared interests', interests: 'Contemporary fiction · Creativity', book: 'Tomorrow, and Tomorrow, and Tomorrow', color: 'peer-avatar-blue' },
  { id: 'ivy', name: 'Ivy Chen', initials: 'IC', location: 'Accra, Ghana', overlap: '2 shared interests', interests: 'Personal growth · Creativity', book: 'Atomic Habits', color: 'peer-avatar-green' },
]

export function PeerHubView({ pagesToday }: { pagesToday: number }) {
  const [requested, setRequested] = useState<string[]>([])
  const [nudgeSent, setNudgeSent] = useState(false)
  const [incomingStatus, setIncomingStatus] = useState<'pending' | 'accepted' | 'declined'>('pending')
  const [notice, setNotice] = useState('')

  function requestMatch(id: string, name: string) {
    if (requested.includes(id)) {
      setRequested((current) => current.filter((item) => item !== id))
      setNotice(`Your request to ${name} was withdrawn.`)
      return
    }
    setRequested((current) => [...current, id])
    setNotice(`Reading request sent to ${name}.`)
  }

  return (
    <section className="workspace-page" aria-labelledby="peer-page-title">
      <div className="workspace-intro">
        <span className="eyebrow">A GOOD BOOK IS BETTER SHARED</span>
        <h2 id="peer-page-title">Your reading Padi</h2>
        <p>Find a little accountability, celebrate the small wins, and keep each other turning pages.</p>
      </div>

      <section className="duo-card" aria-labelledby="duo-heading">
        <div className="duo-card-main">
          <div className="duo-icon"><HeartHandshake aria-hidden="true" /></div>
          <div>
            <span className="duo-kicker">YOUR DUO STREAK</span>
            <h3 id="duo-heading">7 days, side by side</h3>
            <p>Your shared streak stays alive when you both meet your daily goal.</p>
          </div>
        </div>
        <div className="duo-meters">
          <div className="duo-meter-row"><span className="duo-avatar peer-avatar-coral">WB</span><div className="duo-meter-copy"><div><strong>You</strong><span>{Math.min(pagesToday, 20)} / 20 pages</span></div><div className="duo-meter-track" role="progressbar" aria-label="Your daily reading goal" aria-valuemin={0} aria-valuemax={20} aria-valuenow={Math.min(pagesToday, 20)}><span style={{ width: `${Math.min((pagesToday / 20) * 100, 100)}%` }} /></div></div></div>
          <div className="duo-meter-row"><span className="duo-avatar peer-avatar-purple">SM</span><div className="duo-meter-copy"><div><strong>Sarah Miller</strong><span>15 / 20 pages</span></div><div className="duo-meter-track" role="progressbar" aria-label="Sarah's daily reading goal" aria-valuemin={0} aria-valuemax={20} aria-valuenow={15}><span style={{ width: '75%' }} /></div></div></div>
          <button className={`view-action ${nudgeSent ? 'is-complete' : ''}`} type="button" onClick={() => { setNudgeSent(true); setNotice('A friendly nudge is on its way to Sarah.') }}><Send aria-hidden="true" />{nudgeSent ? 'Nudge sent' : 'Send Sarah a nudge'}</button>
        </div>
      </section>

      <section className="incoming-request-card" aria-labelledby="incoming-request-title">
        <span className="peer-avatar peer-avatar-gold">JR</span>
        <div className="incoming-request-copy"><span className="eyebrow">INCOMING READING REQUEST</span><h3 id="incoming-request-title">Jamie Rivers would like to read with you.</h3><p>You both enjoy memoirs and personal growth books.</p></div>
        {incomingStatus === 'pending' ? <div className="incoming-request-actions"><button type="button" className="decline-request-button" onClick={() => { setIncomingStatus('declined'); setNotice('Jamie’s request was declined.') }}>Decline</button><button type="button" className="accept-request-button" onClick={() => { setIncomingStatus('accepted'); setNotice('You’re paired with Jamie. Your shared streak starts with today’s reading.') }}>Accept Padi request</button></div> : <span className={`incoming-request-status ${incomingStatus}`}>{incomingStatus === 'accepted' ? 'You’re now Padi with Jamie' : 'Request declined'}</span>}
      </section>

      <div className="peer-section-heading"><div><span className="eyebrow">GOOD READERS, SIMILAR RHYTHM</span><h3>Readers you might click with</h3></div><span className="matching-pill"><Sparkles aria-hidden="true" /> Matched by interests</span></div>
      <div className="peer-match-grid">
        {matchSuggestions.map((match) => {
          const isRequested = requested.includes(match.id)
          return (
            <article className="peer-match-card" key={match.id}>
              <div className="peer-card-top"><span className={`peer-avatar ${match.color}`}>{match.initials}</span><span className="match-overlap"><CircleCheck aria-hidden="true" />{match.overlap}</span></div>
              <h4>{match.name}</h4><p className="peer-location">{match.location}</p>
              <div className="peer-interests">{match.interests.split(' · ').map((interest) => <span key={interest}>{interest}</span>)}</div>
              <p className="peer-current-book"><BookOpen aria-hidden="true" />Reading <strong>{match.book}</strong></p>
              <button className={`match-request-button ${isRequested ? 'is-requested' : ''}`} type="button" aria-pressed={isRequested} onClick={() => requestMatch(match.id, match.name)}>{isRequested ? <><Check aria-hidden="true" /> Request sent</> : <><Plus aria-hidden="true" /> Send a reading request</>}</button>
            </article>
          )
        })}
      </div>
      <p className="view-live-notice" aria-live="polite">{notice || 'Your interests are only used to help find a good reading match.'}</p>
    </section>
  )
}

export function BookCommunityView() {
  const [communities, setCommunities] = useState(initialCommunities)
  const [activeCommunityId, setActiveCommunityId] = useState<string | null>(null)
  const [inviteCode, setInviteCode] = useState('')
  const [notice, setNotice] = useState('')
  const [pendingLeaveId, setPendingLeaveId] = useState<string | null>(null)
  const [bookDraft, setBookDraft] = useState('')
  const [pairingsUpdated, setPairingsUpdated] = useState(false)
  const [nominations, setNominations] = useState(initialBookNominations)
  const [myVote, setMyVote] = useState<string | null>(null)
  const [pollOpen, setPollOpen] = useState(true)
  const [nominationTitle, setNominationTitle] = useState('')

  const activeCommunity = communities.find((community) => community.id === activeCommunityId)

  function joinCommunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = inviteCode.trim().toUpperCase()
    if (code === 'MORNINGPAGES') {
      if (communities.some((community) => community.code === code)) {
        setNotice('You are already in this community.')
      } else {
        const newCommunity: BookCommunity = { id: 'morning-pages', name: 'Morning Pages Club', members: 8, online: 3, role: 'Member', book: 'Atomic Habits', progress: 48, code }
        setCommunities((current) => [...current, newCommunity])
        setNotice('You joined Morning Pages Club.')
        setInviteCode('')
      }
      return
    }
    setNotice('That invite code is not active in this preview. Try MORNINGPAGES.')
  }

  async function copyInviteLink(code: string) {
    const inviteLink = `${window.location.origin}/signup?invite=${encodeURIComponent(code)}`
    try {
      await navigator.clipboard.writeText(inviteLink)
      setNotice('Invite link copied to your clipboard.')
    } catch {
      setNotice(`Share this invite code: ${code}`)
    }
  }

  function leaveCommunity(id: string) {
    if (pendingLeaveId !== id) {
      setPendingLeaveId(id)
      setNotice('Select Leave again to confirm you want to leave this community.')
      return
    }
    const leaving = communities.find((community) => community.id === id)
    setCommunities((current) => current.filter((community) => community.id !== id))
    setPendingLeaveId(null)
    setNotice(leaving ? `You left ${leaving.name}.` : 'Community left.')
  }

  function saveBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeCommunity || !bookDraft.trim()) return
    setCommunities((current) => current.map((community) => community.id === activeCommunity.id ? { ...community, book: bookDraft.trim(), progress: 0 } : community))
    setBookDraft('')
    setNotice('The community book has been updated.')
  }

  function castBookVote(id: string) {
    if (!pollOpen) return
    const nextVote = myVote === id ? null : id
    setNominations((current) => current.map((book) => ({ ...book, votes: book.votes + (book.id === id ? (nextVote === id ? 1 : -1) : book.id === myVote ? -1 : 0) })))
    setMyVote(nextVote)
    setNotice(nextVote ? 'Your vote has been added.' : 'Your vote has been removed.')
  }

  function addNomination(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = nominationTitle.trim()
    if (!title || !pollOpen) return
    if (nominations.some((book) => book.title.toLowerCase() === title.toLowerCase())) {
      setNotice('That book is already in the poll.')
      return
    }
    const id = `nomination-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
    setNominations((current) => [...current, { id, title, author: 'Community nomination', votes: 0 }])
    setNominationTitle('')
    setNotice(`${title} was added to the poll.`)
  }

  function closeBookPoll() {
    if (!activeCommunity) return
    const winner = [...nominations].sort((first, second) => second.votes - first.votes)[0]
    if (winner) {
      setCommunities((current) => current.map((community) => community.id === activeCommunity.id ? { ...community, book: winner.title, progress: 0 } : community))
      setNotice(`${winner.title} won the vote and is now your community book.`)
    }
    setPollOpen(false)
  }

  if (activeCommunity) {
    return (
      <section className="workspace-page" aria-labelledby="community-detail-title">
        <button className="back-link" type="button" onClick={() => { setActiveCommunityId(null); setNotice('') }}><ArrowLeft aria-hidden="true" />All book communities</button>
        <div className="community-detail-banner">
          <div className="community-detail-icon"><UsersRound aria-hidden="true" /></div>
          <div className="community-detail-copy"><span className="eyebrow">YOUR BOOK COMMUNITY</span><h2 id="community-detail-title">{activeCommunity.name}</h2><p>{activeCommunity.members} readers · {activeCommunity.online} here now</p></div>
          <span className="role-pill">{activeCommunity.role}</span>
        </div>
        <div className="community-detail-grid">
          <section className="surface-card community-book-card" aria-labelledby="current-club-book">
            <div className="section-heading"><div><span className="eyebrow">READING TOGETHER</span><h3 id="current-club-book">Current community book</h3></div><span className="community-progress-pill">p. {activeCommunity.progress}</span></div>
            <div className="community-book-summary"><span className="community-book-icon"><BookOpen aria-hidden="true" /></span><div><h4>{activeCommunity.book}</h4><p>{activeCommunity.role === 'Admin' ? 'Set the book your community is reading now.' : 'Your community is reading this together.'}</p></div></div>
            {activeCommunity.role === 'Admin' ? <form className="club-book-form" onSubmit={saveBook}><label htmlFor="club-book-input">Update the active book</label><div><input id="club-book-input" value={bookDraft} onChange={(event) => setBookDraft(event.target.value)} placeholder="Enter a real book title" /><button type="submit" disabled={!bookDraft.trim()}>Save book</button></div></form> : null}
          </section>
          <section className="surface-card community-pair-card" aria-labelledby="pairing-heading">
            <div className="section-heading"><div><span className="eyebrow">ACCOUNTABILITY PAIR</span><h3 id="pairing-heading">Your community Padi</h3></div><HeartHandshake aria-hidden="true" /></div>
            <div className="community-pair-row"><span className="peer-avatar peer-avatar-coral">WB</span><span className="pair-plus">+</span><span className="peer-avatar peer-avatar-purple">SM</span><div><strong>You &amp; Sarah</strong><small>7-day duo streak</small></div></div>
            {activeCommunity.role === 'Admin' ? <button className="secondary-view-action" type="button" onClick={() => { setPairingsUpdated(true); setNotice('Pairings have been refreshed for your community.') }}><Sparkles aria-hidden="true" />{pairingsUpdated ? 'Pairings refreshed' : 'Shuffle member pairs'}</button> : <span className="member-pair-note">Your admin manages community pairings.</span>}
          </section>
        </div>
        <section className="surface-card community-poll-card" aria-labelledby="community-poll-heading">
          <div className="section-heading"><div><span className="eyebrow">NEXT UP, TOGETHER</span><h3 id="community-poll-heading">Vote on your next book</h3></div><span className={`poll-status ${pollOpen ? 'is-open' : ''}`}>{pollOpen ? 'Poll open' : 'Poll closed'}</span></div>
          <p className="community-poll-intro">Nominate a real book or vote for the next read your community will share.</p>
          <div className="poll-nominations">{nominations.map((book) => <article className={`poll-option ${myVote === book.id ? 'is-voted' : ''}`} key={book.id}><span className="poll-option-icon"><BookOpen aria-hidden="true" /></span><div><strong>{book.title}</strong><small>{book.author}</small></div><span className="poll-vote-count"><HeartHandshake aria-hidden="true" />{book.votes}</span><button type="button" disabled={!pollOpen} aria-pressed={myVote === book.id} onClick={() => castBookVote(book.id)}>{myVote === book.id ? 'Voted' : 'Vote'}</button></article>)}</div>
          <form className="nominate-book-form" onSubmit={addNomination}><label className="sr-only" htmlFor="nominate-book-title">Nominate a book title</label><input id="nominate-book-title" value={nominationTitle} onChange={(event) => setNominationTitle(event.target.value)} placeholder="Suggest a book for the next read" disabled={!pollOpen} /><button type="submit" disabled={!pollOpen || !nominationTitle.trim()}>Nominate</button></form>
          {activeCommunity.role === 'Admin' ? <button className="close-poll-button" type="button" disabled={!pollOpen} onClick={closeBookPoll}>{pollOpen ? 'Close poll & choose winning book' : `Winning book: ${activeCommunity.book}`}</button> : <p className="member-pair-note">Your admin will close the poll and set the next read.</p>}
        </section>
        <section className="surface-card community-members-card" aria-labelledby="members-heading">
          <div className="section-heading"><div><span className="eyebrow">THE PEOPLE BEHIND THE PAGES</span><h3 id="members-heading">Community readers</h3></div><button className="secondary-view-action" type="button" onClick={() => copyInviteLink(activeCommunity.code)}><Copy aria-hidden="true" />Copy invite link</button></div>
          <div className="community-members-list">
            {[{ initials: 'WB', name: 'Wendi Brown', role: 'You · Admin', tone: 'peer-avatar-coral' }, { initials: 'SM', name: 'Sarah Miller', role: 'Reading Padi', tone: 'peer-avatar-purple' }, { initials: 'JL', name: 'Jordan Lee', role: 'Member', tone: 'peer-avatar-blue' }, { initials: 'AK', name: 'Amara King', role: 'Member', tone: 'peer-avatar-green' }].map((member) => <div className="community-member-row" key={member.initials}><span className={`peer-avatar ${member.tone}`}>{member.initials}</span><span><strong>{member.name}</strong><small>{member.role}</small></span><span className="member-online-dot" aria-label="Online" /></div>)}
          </div>
        </section>
        <p className="view-live-notice" aria-live="polite">{notice || 'Community controls are a local preview and are not shared with other readers.'}</p>
      </section>
    )
  }

  return (
    <section className="workspace-page" aria-labelledby="community-page-title">
      <div className="workspace-intro">
        <span className="eyebrow">A HOME FOR YOUR BOOK PEOPLE</span>
        <h2 id="community-page-title">Book communities</h2>
        <p>Keep your club books, reading buddies, and shared momentum in one calm space.</p>
      </div>
      <div className="community-list-heading"><div><span className="eyebrow">YOUR READING CIRCLES</span><h3>Communities you&apos;re in</h3></div><span className="community-count">{communities.length} communities</span></div>
      <div className="community-list">
        {communities.map((community) => (
          <article className="community-list-card" key={community.id}>
            <span className="community-list-icon"><UsersRound aria-hidden="true" /></span>
            <div className="community-list-copy"><div className="community-list-name"><h4>{community.name}</h4><span className="role-pill">{community.role}</span></div><p>{community.members} readers · {community.online} online</p><span className="community-book-line"><BookOpen aria-hidden="true" />Now reading <strong>{community.book}</strong></span></div>
            <div className="community-card-actions"><button className="manage-community-button" type="button" onClick={() => { setActiveCommunityId(community.id); setNotice(''); setBookDraft(community.book) }}>Manage<ChevronRight aria-hidden="true" /></button><button className="leave-community-button" type="button" onClick={() => leaveCommunity(community.id)}>{pendingLeaveId === community.id ? 'Confirm leave' : 'Leave'}</button></div>
          </article>
        ))}
        {communities.length === 0 ? <div className="empty-community"><UsersRound aria-hidden="true" /><h3>Your next community is out there.</h3><p>Join one with an invite code from its organizer.</p></div> : null}
      </div>
      <section className="join-community-card" aria-labelledby="join-community-title">
        <div className="join-community-copy"><span className="join-community-icon"><Plus aria-hidden="true" /></span><div><span className="eyebrow">GOT AN INVITE?</span><h3 id="join-community-title">Join a book community</h3><p>Ask your organizer for a private invite code to join their circle.</p></div></div>
        <form className="join-code-form" onSubmit={joinCommunity}><label className="sr-only" htmlFor="community-invite-code">Community invite code</label><input id="community-invite-code" autoComplete="off" value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} placeholder="Enter invite code" /><button type="submit" disabled={!inviteCode.trim()}>Join community</button></form>
        <p className="invite-hint">Try the demo invite code <code>MORNINGPAGES</code></p>
      </section>
      <p className="view-live-notice" aria-live="polite">{notice || 'Your community list and join actions are kept in this browser preview only.'}</p>
    </section>
  )
}

export function ProfileView({ pagesRead, streak, readingHours, pagesPerWeek, onViewCommunities }: { pagesRead: number; streak: number; readingHours: number; pagesPerWeek: number; onViewCommunities: () => void }) {
  const [name, setName] = useState('Wendi Brown')
  const [bio, setBio] = useState('Curious reader, one good chapter at a time.')
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [draftName, setDraftName] = useState(name)
  const [draftBio, setDraftBio] = useState(bio)
  const [finishDate, setFinishDate] = useState('')
  const speed = readingHours > 0 ? Math.round(pagesRead / readingHours) : 0
  const daysToFinish = Math.ceil(328 / Math.max(pagesPerWeek / 7, 1))

  useEffect(() => {
    setFinishDate(new Date(Date.now() + daysToFinish * 86_400_000).toLocaleDateString('en', { month: 'short', day: 'numeric' }))
  }, [daysToFinish])

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setName(draftName.trim() || 'Wendi Brown')
    setBio(draftBio.trim())
    setEditing(false)
    setSaved(true)
  }

  return (
    <section className="workspace-page" aria-labelledby="profile-page-title">
      <div className="workspace-intro profile-intro">
        <span className="eyebrow">YOUR STORY, YOUR PAGES</span>
        <h2 id="profile-page-title">Your reading profile</h2>
        <p>A little snapshot of the reader you are becoming.</p>
      </div>
      <section className="profile-hero-card" aria-label="Reader details">
        <span className="profile-large-avatar">WB</span>
        {editing ? <form className="profile-edit-form" onSubmit={saveProfile}><label htmlFor="profile-name">Display name</label><input id="profile-name" value={draftName} onChange={(event) => setDraftName(event.target.value)} required /><label htmlFor="profile-bio">Short bio</label><input id="profile-bio" value={draftBio} onChange={(event) => setDraftBio(event.target.value)} maxLength={90} /><div><button className="manage-community-button" type="button" onClick={() => setEditing(false)}>Cancel</button><button className="match-request-button" type="submit">Save profile</button></div></form> : <div className="profile-hero-copy"><span className="eyebrow">PAGEPADI READER</span><h3>{name}</h3><p>{bio}</p><span className="profile-email">wendi.brown@example.com</span></div>}
        {!editing ? <button className="profile-edit-button" type="button" onClick={() => { setDraftName(name); setDraftBio(bio); setEditing(true); setSaved(false) }}>Edit profile</button> : null}
      </section>
      <div className="profile-stats-grid" aria-label="Lifetime reading stats">
        <article className="profile-stat-card"><span className="profile-stat-icon profile-stat-flame"><Flame aria-hidden="true" /></span><span className="eyebrow">CURRENT STREAK</span><strong>{streak} <small>days</small></strong><p>Your longest streak is 18 days.</p></article>
        <article className="profile-stat-card"><span className="profile-stat-icon profile-stat-pages"><BookOpen aria-hidden="true" /></span><span className="eyebrow">PAGES READ</span><strong>{pagesRead.toLocaleString()} <small>pages</small></strong><p>Every page adds up.</p></article>
        <article className="profile-stat-card"><span className="profile-stat-icon profile-stat-speed"><ArrowUpRight aria-hidden="true" /></span><span className="eyebrow">READING SPEED</span><strong>{speed} <small>pages / hour</small></strong><p>Based on your logged sessions.</p></article>
      </div>
      <div className="profile-content-grid">
        <section className="surface-card profile-books-card" aria-labelledby="profile-books-heading"><div className="section-heading"><div><span className="eyebrow">THE BOOKS THAT STAYED</span><h3 id="profile-books-heading">Bookshelf</h3></div><span className="community-count">3 finished</span></div><div className="profile-book-list">{[{ title: 'Atomic Habits', author: 'James Clear', tone: 'shelf-cover-coral' }, { title: 'The Midnight Library', author: 'Matt Haig', tone: 'shelf-cover-blue' }, { title: 'Educated', author: 'Tara Westover', tone: 'shelf-cover-green' }].map((book) => <div className="profile-book-row" key={book.title}><span className={`shelf-book-cover ${book.tone}`}><BookOpen aria-hidden="true" /></span><span><strong>{book.title}</strong><small>{book.author}</small></span><CircleCheck aria-label="Finished" /></div>)}</div></section>
        <section className="surface-card profile-reading-card" aria-labelledby="profile-reading-heading"><div className="section-heading"><div><span className="eyebrow">RIGHT WHERE YOU LEFT OFF</span><h3 id="profile-reading-heading">Reading now</h3></div><BookOpen aria-hidden="true" /></div><div className="profile-current-book"><span className="current-book-mini-cover">CA</span><div><strong>The Creative Act</strong><small>Rick Rubin · page 104 of 432</small></div></div><div className="profile-forecast"><span><Sparkles aria-hidden="true" />Your reading forecast</span><strong>About {daysToFinish} days left</strong><small>{finishDate ? `At your current pace, you could finish around ${finishDate}.` : 'Your estimated finish date will appear as you log sessions.'}</small></div><div className="profile-interest-list"><span className="eyebrow">READING INTERESTS</span><div>{readingInterests.map((interest) => <span key={interest}>{interest}</span>)}</div></div></section>
      </div>
      <section className="profile-community-strip" aria-label="Your book communities"><div><span className="eyebrow">READING TOGETHER</span><h3>Your communities</h3></div><span>The Sunday Pages</span><span>After Hours Readers</span><button type="button" onClick={onViewCommunities}>View communities<ArrowUpRight aria-hidden="true" /></button></section>
      <p className="view-live-notice" aria-live="polite">{saved ? 'Your profile changes are saved in this preview.' : 'Profile edits are temporary in this preview and are not stored to an account.'}</p>
    </section>
  )
}
