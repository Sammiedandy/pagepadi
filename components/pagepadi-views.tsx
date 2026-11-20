'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  HeartCrack,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleCheck,
  Copy,
  Flame,
  HeartHandshake,
  LogOut,
  Plus,
  Send,
  Sparkles,
  UsersRound,
} from 'lucide-react'
import { signOut } from '@/components/app-shell'
import { DeleteAccount } from '@/components/delete-account'
import { READING_INTERESTS } from '@/lib/constants'
import { useRefresh } from '@/components/use-refresh'
import { api, errorMessage } from '@/lib/api-client'
import { avatarTone, firstName, initials, plural } from '@/lib/format'
import type { CommunityDetail } from '@/lib/server/services/communities'
import type { DashboardData, ProfilePageData } from '@/lib/server/services/dashboard'

const peerTone = (id: string) => `peer-avatar-${avatarTone(id) === 'teal' ? 'green' : avatarTone(id)}`

/** Runs an API call and reports the outcome as a one-line notice. */
function useNotice() {
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const run = useCallback(async (key: string, action: () => Promise<string | void>) => {
    setBusy(key)
    try {
      const message = await action()
      if (message) setNotice(message)
      return true
    } catch (error) {
      setNotice(errorMessage(error))
      return false
    } finally {
      setBusy(null)
    }
  }, [])
  return { notice, setNotice, busy, run }
}

/* ================================ Peer hub ================================ */

export function PeerHubView({ padi }: { padi: DashboardData['padi'] }) {
  const { refresh } = useRefresh()
  const { notice, busy, run } = useNotice()
  const [confirmEnd, setConfirmEnd] = useState(false)
  const { partner, incoming, suggestions } = padi
  const myProgress = partner?.myProgress
  const theirProgress = partner?.progress

  const meter = (p: typeof myProgress) => {
    if (!p) return { done: 0, target: 20, unit: 'pages' as const }
    return { done: p.unit === 'pages' ? p.pages : p.minutes, target: p.target, unit: p.unit }
  }
  const mine = meter(myProgress)
  const theirs = meter(theirProgress)

  return (
    <section className="workspace-page" aria-label="Your reading Padi">

      {partner ? (
        <section className="duo-card" aria-labelledby="duo-heading">
          <div className="duo-card-main">
            <div className="duo-icon"><HeartHandshake aria-hidden="true" /></div>
            <div>
              <span className="duo-kicker">YOUR DUO STREAK WITH {firstName(partner.name).toUpperCase()}</span>
              <h3 id="duo-heading">{partner.duoStreak ? `${plural(partner.duoStreak, 'day')}, side by side` : 'Your duo streak starts today'}</h3>
              <p>Your shared streak stays alive when you both meet your daily goal.</p>
            </div>
          </div>
          <div className="duo-meters">
            {[
              { key: 'me', label: 'You', initials: 'You', tone: 'peer-avatar-coral', m: mine },
              { key: 'them', label: partner.name, initials: initials(partner.name), tone: 'peer-avatar-purple', m: theirs },
            ].map(({ key, label, initials: avatar, tone, m }) => (
              <div className="duo-meter-row" key={key}>
                <span className={`duo-avatar ${tone}`}>{avatar === 'You' ? 'ME' : avatar}</span>
                <div className="duo-meter-copy">
                  <div><strong>{label}</strong><span>{Math.min(m.done, m.target)} / {m.target} {m.unit}</span></div>
                  <div className="duo-meter-track" role="progressbar" aria-label={`${label}'s daily reading goal`} aria-valuemin={0} aria-valuemax={m.target} aria-valuenow={Math.min(m.done, m.target)}>
                    <span style={{ width: `${Math.min((m.done / m.target) * 100, 100)}%` }} />
                  </div>
                </div>
              </div>
            ))}
            <button
              className={`view-action ${partner.nudged ? 'is-complete' : ''}`}
              type="button"
              disabled={partner.nudged || busy === 'nudge'}
              onClick={() => run('nudge', async () => {
                await api('/api/nudges', { body: { toUserId: partner.id } })
                refresh()
                return `A friendly nudge is on its way to ${firstName(partner.name)}.`
              })}
            >
              <Send aria-hidden="true" />{partner.nudged ? 'Nudge sent' : `Send ${firstName(partner.name)} a nudge`}
            </button>
            <button
              className={`view-action duo-end-action ${confirmEnd ? 'is-confirming' : ''}`}
              type="button"
              disabled={busy === 'end'}
              onBlur={() => setConfirmEnd(false)}
              onClick={() => {
                if (!confirmEnd) return setConfirmEnd(true)
                run('end', async () => {
                  await api('/api/padi', { method: 'DELETE' })
                  setConfirmEnd(false)
                  refresh()
                  return `You and ${firstName(partner.name)} are no longer paired. Your reading history stays with you.`
                })
              }}
            >
              <HeartCrack aria-hidden="true" />{confirmEnd ? 'Yes, end our partnership' : 'End partnership'}
            </button>
          </div>
        </section>
      ) : (
        <section className="duo-card duo-card-empty" aria-labelledby="duo-heading">
          <div className="duo-card-main">
            <div className="duo-icon"><HeartHandshake aria-hidden="true" /></div>
            <div>
              <span className="duo-kicker">NO PADI YET</span>
              <h3 id="duo-heading">Reading is better with a partner</h3>
              <p>Send a reading request to someone below. When they accept, your duo streak begins.</p>
            </div>
          </div>
        </section>
      )}

      {incoming.map((request) => (
        <section className="incoming-request-card" aria-labelledby={`incoming-${request.id}`} key={request.id}>
          <span className={`peer-avatar ${peerTone(request.userId)}`}>{initials(request.name)}</span>
          <div className="incoming-request-copy">
            <span className="eyebrow">INCOMING READING REQUEST</span>
            <h3 id={`incoming-${request.id}`}>{request.name} would like to read with you.</h3>
            <p>{request.sharedInterests.length ? `You both enjoy ${request.sharedInterests.join(' and ').toLowerCase()} books.` : 'Say yes to start a duo streak together.'}</p>
          </div>
          <div className="incoming-request-actions">
            <button type="button" className="decline-request-button" disabled={!!busy} onClick={() => run(`decline-${request.id}`, async () => {
              await api(`/api/padi/requests/${request.id}`, { method: 'PATCH', body: { action: 'decline' } })
              refresh()
              return `${firstName(request.name)}’s request was declined.`
            })}>Decline</button>
            <button type="button" className="accept-request-button" disabled={!!busy} onClick={() => run(`accept-${request.id}`, async () => {
              await api(`/api/padi/requests/${request.id}`, { method: 'PATCH', body: { action: 'accept' } })
              refresh()
              return `You’re paired with ${firstName(request.name)}. Your shared streak starts with today’s reading.`
            })}>{partner ? 'Switch to this Padi' : 'Accept Padi request'}</button>
          </div>
        </section>
      ))}

      <div className="peer-section-heading">
        <div><span className="eyebrow">GOOD READERS, SIMILAR RHYTHM</span><h3>Readers you might click with</h3></div>
        <span className="matching-pill"><Sparkles aria-hidden="true" /> Matched by interests</span>
      </div>
      {suggestions.length ? (
        <div className="peer-match-grid">
          {suggestions.map((match) => {
            const isRequested = !!match.pendingRequestId
            return (
              <article className="peer-match-card" key={match.id}>
                <div className="peer-card-top">
                  <span className={`peer-avatar ${peerTone(match.id)}`}>{initials(match.name)}</span>
                  <span className="match-overlap"><CircleCheck aria-hidden="true" />{match.sharedCount ? plural(match.sharedCount, 'shared interest') : 'Something new'}</span>
                </div>
                <h4>{match.name}</h4>
                {match.location ? <p className="peer-location">{match.location}</p> : null}
                <div className="peer-interests">{match.interests.map((interest) => <span key={interest}>{interest}</span>)}</div>
                {match.currentBook ? <p className="peer-current-book"><BookOpen aria-hidden="true" />Reading <strong>{match.currentBook}</strong></p> : null}
                <button
                  className={`match-request-button ${isRequested ? 'is-requested' : ''}`}
                  type="button"
                  aria-pressed={isRequested}
                  disabled={busy === match.id}
                  onClick={() => run(match.id, async () => {
                    if (match.pendingRequestId) {
                      await api(`/api/padi/requests/${match.pendingRequestId}`, { method: 'PATCH', body: { action: 'withdraw' } })
                      refresh()
                      return `Your request to ${firstName(match.name)} was withdrawn.`
                    }
                    await api('/api/padi/requests', { body: { toUserId: match.id } })
                    refresh()
                    return `Reading request sent to ${firstName(match.name)}.`
                  })}
                >
                  {isRequested ? <><Check aria-hidden="true" /> Request sent</> : <><Plus aria-hidden="true" /> Send a reading request</>}
                </button>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="empty-community"><UsersRound aria-hidden="true" /><h3>No suggestions right now</h3><p>As more readers join, we’ll match you by what you love to read.</p></div>
      )}
      <p className="view-live-notice" aria-live="polite">{notice || 'Your interests are only used to help find a good reading match.'}</p>
    </section>
  )
}

/* ============================ Book communities ============================ */

type CommunitySummary = DashboardData['communities'][number]

export function CommunityDetailView({ community }: { community: CommunityDetail }) {
  const { refresh } = useRefresh()
  const { notice, setNotice, busy, run } = useNotice()
  const id = community.id
  const [bookDraft, setBookDraft] = useState(community.currentBook)
  const [nominationTitle, setNominationTitle] = useState('')

  const isAdmin = community.role === 'admin'
  const after = async (message: string) => {
    refresh()
    return message
  }

  async function copyInviteLink() {
    const link = `${window.location.origin}/signup?invite=${encodeURIComponent(community!.inviteCode)}`
    try {
      await navigator.clipboard.writeText(link)
      setNotice('Invite link copied to your clipboard.')
    } catch {
      setNotice(`Share this invite code: ${community!.inviteCode}`)
    }
  }

  function saveBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!bookDraft.trim()) return
    run('book', async () => {
      await api(`/api/communities/${id}`, { method: 'PATCH', body: { currentBook: bookDraft.trim() } })
      return after('The community book has been updated.')
    })
  }

  function addNomination(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = nominationTitle.trim()
    if (!title) return
    run('nominate', async () => {
      await api(`/api/communities/${id}/nominations`, { body: { title } })
      setNominationTitle('')
      return after(`${title} was added to the poll.`)
    })
  }

  return (
    <section className="workspace-page" aria-labelledby="community-detail-title">
      <Link className="back-link" href="/dashboard/community"><ArrowLeft aria-hidden="true" />All book communities</Link>
      <div className="community-detail-banner">
        <div className="community-detail-icon"><UsersRound aria-hidden="true" /></div>
        <div className="community-detail-copy">
          <span className="eyebrow">YOUR BOOK COMMUNITY</span>
          <h2 id="community-detail-title">{community.name}</h2>
          <p>{plural(community.members.length, 'reader')} · {community.members.filter((m) => m.online).length} here now</p>
        </div>
        <span className="role-pill">{isAdmin ? 'Admin' : 'Member'}</span>
      </div>
      <div className="community-detail-grid">
        <section className="surface-card community-book-card" aria-labelledby="current-club-book">
          <div className="section-heading">
            <div><span className="eyebrow">READING TOGETHER</span><h3 id="current-club-book">Current community book</h3></div>
            {community.currentBook && community.progress > 0 ? <span className="community-progress-pill">p. {community.progress}</span> : null}
          </div>
          <div className="community-book-summary">
            <span className="community-book-icon"><BookOpen aria-hidden="true" /></span>
            <div>
              <h4>{community.currentBook || 'No book chosen yet'}</h4>
              <p>{isAdmin ? 'Set the book your community is reading now.' : community.currentBook ? 'Your community is reading this together.' : 'Your admin will choose the first book.'}</p>
            </div>
          </div>
          {isAdmin ? (
            <form className="club-book-form" onSubmit={saveBook}>
              <label htmlFor="club-book-input">Update the active book</label>
              <div>
                <input id="club-book-input" value={bookDraft} onChange={(event) => setBookDraft(event.target.value)} placeholder="Enter a book title" maxLength={200} />
                <button type="submit" disabled={!bookDraft.trim() || bookDraft.trim() === community.currentBook || busy === 'book'}>Save book</button>
              </div>
            </form>
          ) : null}
        </section>
        <section className="surface-card community-pair-card" aria-labelledby="pairing-heading">
          <div className="section-heading">
            <div><span className="eyebrow">ACCOUNTABILITY PAIR</span><h3 id="pairing-heading">Your community Padi</h3></div>
            <HeartHandshake aria-hidden="true" />
          </div>
          {community.padi ? (
            <div className="community-pair-row">
              <span className="peer-avatar peer-avatar-coral">ME</span><span className="pair-plus">+</span>
              <span className="peer-avatar peer-avatar-purple">{initials(community.padi)}</span>
              <div><strong>You &amp; {firstName(community.padi)}</strong><small>Paired in {community.name}</small></div>
            </div>
          ) : (
            <p className="member-pair-note">{isAdmin ? 'Shuffle pairs to match everyone with a reading partner.' : 'You’ll be paired when your admin shuffles pairs.'}</p>
          )}
          {isAdmin ? (
            <button className="secondary-view-action" type="button" disabled={busy === 'pairs'} onClick={() => run('pairs', async () => {
              const { pairs } = await api<{ pairs: number }>(`/api/communities/${id}/pairs`, { method: 'POST' })
              return after(pairs ? `Pairings refreshed: ${plural(pairs, 'pair')} this round.` : 'You need at least two readers to make a pair.')
            })}>
              <Sparkles aria-hidden="true" />Shuffle member pairs
            </button>
          ) : null}
        </section>
      </div>
      <section className="surface-card community-poll-card" aria-labelledby="community-poll-heading">
        <div className="section-heading">
          <div><span className="eyebrow">NEXT UP, TOGETHER</span><h3 id="community-poll-heading">Vote on your next book</h3></div>
          <span className={`poll-status ${community.pollOpen ? 'is-open' : ''}`}>{community.pollOpen ? 'Poll open' : 'Poll closed'}</span>
        </div>
        <p className="community-poll-intro">Nominate a book or vote for the next read your community will share.</p>
        <div className="poll-nominations">
          {community.nominations.map((book) => {
            const voted = community.myVote === book.id
            return (
              <article className={`poll-option ${voted ? 'is-voted' : ''}`} key={book.id}>
                <span className="poll-option-icon"><BookOpen aria-hidden="true" /></span>
                <div><strong>{book.title}</strong><small>{book.author}</small></div>
                <span className="poll-vote-count"><HeartHandshake aria-hidden="true" />{book.votes}</span>
                <button type="button" disabled={!community.pollOpen || !!busy} aria-pressed={voted} onClick={() => run('vote', async () => {
                  await api(`/api/communities/${id}/vote`, { method: 'PUT', body: { nominationId: voted ? null : book.id } })
                  return after(voted ? 'Your vote has been removed.' : 'Your vote has been added.')
                })}>{voted ? 'Voted' : 'Vote'}</button>
              </article>
            )
          })}
          {!community.nominations.length ? <p className="member-pair-note">No nominations yet. Suggest the first book!</p> : null}
        </div>
        <form className="nominate-book-form" onSubmit={addNomination}>
          <label className="sr-only" htmlFor="nominate-book-title">Nominate a book title</label>
          <input id="nominate-book-title" value={nominationTitle} onChange={(event) => setNominationTitle(event.target.value)} placeholder="Suggest a book for the next read" disabled={!community.pollOpen} maxLength={200} />
          <button type="submit" disabled={!community.pollOpen || !nominationTitle.trim() || busy === 'nominate'}>Nominate</button>
        </form>
        {isAdmin ? (
          community.pollOpen ? (
            <button className="close-poll-button" type="button" disabled={!community.nominations.length || !!busy} onClick={() => run('poll', async () => {
              const { winner } = await api<{ winner: string | null }>(`/api/communities/${id}/poll`, { body: { action: 'close' } })
              return after(winner ? `${winner} won the vote and is now your community book.` : 'The poll is closed.')
            })}>Close poll &amp; choose winning book</button>
          ) : (
            <button className="close-poll-button" type="button" disabled={!!busy} onClick={() => run('poll', async () => {
              await api(`/api/communities/${id}/poll`, { body: { action: 'open' } })
              return after('A fresh poll is open. Time for new nominations!')
            })}>Start a new poll</button>
          )
        ) : (
          <p className="member-pair-note">Your admin will close the poll and set the next read.</p>
        )}
      </section>
      <section className="surface-card community-members-card" aria-labelledby="members-heading">
        <div className="section-heading">
          <div><span className="eyebrow">THE PEOPLE BEHIND THE PAGES</span><h3 id="members-heading">Community readers</h3></div>
          <button className="secondary-view-action" type="button" onClick={copyInviteLink}><Copy aria-hidden="true" />Copy invite link</button>
        </div>
        <div className="community-members-list">
          {community.members.map((member) => (
            <div className="community-member-row" key={member.id}>
              <span className={`peer-avatar ${member.isMe ? 'peer-avatar-coral' : peerTone(member.id)}`}>{initials(member.name)}</span>
              <span>
                <strong>{member.name}</strong>
                <small>{[member.isMe ? 'You' : null, member.role === 'admin' ? 'Admin' : member.isMyPadi ? 'Reading Padi' : 'Member'].filter(Boolean).join(' · ')}</small>
              </span>
              <span className={`member-online-dot ${member.online ? '' : 'is-offline'}`} aria-label={member.online ? 'Online' : 'Offline'} />
            </div>
          ))}
        </div>
        <p className="invite-hint">Invite code <code>{community.inviteCode}</code></p>
      </section>
      <p className="view-live-notice" aria-live="polite">{notice || 'Changes here are shared with everyone in the community.'}</p>
    </section>
  )
}

export function BookCommunityView({ communities, initialInviteCode = '' }: { communities: CommunitySummary[]; initialInviteCode?: string }) {
  const { refresh } = useRefresh()
  const { notice, setNotice, busy, run } = useNotice()
  const [inviteCode, setInviteCode] = useState(initialInviteCode)
  const [newName, setNewName] = useState('')
  const [pendingLeaveId, setPendingLeaveId] = useState<string | null>(null)

  function joinCommunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    run('join', async () => {
      const { community } = await api<{ community: { name: string } }>('/api/communities/join', { body: { code: inviteCode } })
      setInviteCode('')
      refresh()
      return `You joined ${community.name}.`
    })
  }

  function createCommunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    run('create', async () => {
      const { community } = await api<{ community: { name: string; inviteCode: string } }>('/api/communities', { body: { name: newName.trim() } })
      setNewName('')
      refresh()
      return `${community.name} is ready. Share the invite code ${community.inviteCode} with your people.`
    })
  }

  function leaveCommunity(community: CommunitySummary) {
    if (pendingLeaveId !== community.id) {
      setPendingLeaveId(community.id)
      setNotice('Select “Confirm leave” to leave this community.')
      return
    }
    run(`leave-${community.id}`, async () => {
      await api(`/api/communities/${community.id}/membership`, { method: 'DELETE' })
      setPendingLeaveId(null)
      refresh()
      return `You left ${community.name}.`
    })
  }

  return (
    <section className="workspace-page" aria-label="Book communities">
      <div className="community-list-heading">
        <div><span className="eyebrow">YOUR READING CIRCLES</span><h3>Communities you&apos;re in</h3></div>
        <span className="community-count">{plural(communities.length, 'community', 'communities')}</span>
      </div>
      <div className="community-list">
        {communities.map((community) => (
          <article className="community-list-card" key={community.id}>
            <span className="community-list-icon"><UsersRound aria-hidden="true" /></span>
            <div className="community-list-copy">
              <div className="community-list-name"><h4>{community.name}</h4><span className="role-pill">{community.role === 'admin' ? 'Admin' : 'Member'}</span></div>
              <p>{plural(community.members, 'reader')} · {community.online} online</p>
              <span className="community-book-line"><BookOpen aria-hidden="true" />{community.currentBook ? <>Now reading <strong>{community.currentBook}</strong></> : 'Choosing the first book'}</span>
            </div>
            <div className="community-card-actions">
              <Link className="manage-community-button" href={`/dashboard/community/${community.id}`}>
                {community.role === 'admin' ? 'Manage' : 'Open'}<ChevronRight aria-hidden="true" />
              </Link>
              <button className="leave-community-button" type="button" disabled={busy === `leave-${community.id}`} onClick={() => leaveCommunity(community)}>
                {pendingLeaveId === community.id ? 'Confirm leave' : 'Leave'}
              </button>
            </div>
          </article>
        ))}
        {communities.length === 0 ? (
          <div className="empty-community"><UsersRound aria-hidden="true" /><h3>Your next community is out there.</h3><p>Join one with an invite code from its organizer, or start your own below.</p></div>
        ) : null}
      </div>
      <div className="community-join-grid">
        <section className="join-community-card" aria-labelledby="join-community-title">
          <div className="join-community-copy">
            <span className="join-community-icon"><Plus aria-hidden="true" /></span>
            <div><span className="eyebrow">GOT AN INVITE?</span><h3 id="join-community-title">Join a book community</h3><p>Ask your organizer for a private invite code to join their circle.</p></div>
          </div>
          <form className="join-code-form" onSubmit={joinCommunity}>
            <label className="sr-only" htmlFor="community-invite-code">Community invite code</label>
            <input id="community-invite-code" autoComplete="off" value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} placeholder="Enter invite code" maxLength={32} />
            <button type="submit" disabled={!inviteCode.trim() || busy === 'join'}>Join community</button>
          </form>
        </section>
        <section className="join-community-card" aria-labelledby="create-community-title">
          <div className="join-community-copy">
            <span className="join-community-icon"><Sparkles aria-hidden="true" /></span>
            <div><span className="eyebrow">START YOUR OWN</span><h3 id="create-community-title">Create a community</h3><p>Gather your book people. You’ll get an invite code to share.</p></div>
          </div>
          <form className="join-code-form" onSubmit={createCommunity}>
            <label className="sr-only" htmlFor="community-name">Community name</label>
            <input id="community-name" value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="e.g. The Sunday Pages" maxLength={60} />
            <button type="submit" disabled={!newName.trim() || busy === 'create'}>Create</button>
          </form>
        </section>
      </div>
      <p className="view-live-notice" aria-live="polite">{notice || 'Only members can see a community’s books, polls and readers.'}</p>
    </section>
  )
}

/* ================================= Profile ================================ */

export function ProfileView({ data }: { data: ProfilePageData }) {
  const { refresh } = useRefresh()
  const { notice, busy, run } = useNotice()
  const { me, stats, currentBook, finishedBooks, communities } = data
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({ name: me.name, bio: me.bio, location: me.location, dailyTarget: String(me.dailyTarget), targetUnit: me.targetUnit, interests: me.interests, totalPages: String(currentBook?.totalPages ?? '') })
  const [finishDate, setFinishDate] = useState('')

  const hours = stats.totalMinutes / 60
  const speed = hours > 0 ? Math.round(stats.totalPages / hours) : 0
  const pagesLeft = currentBook?.totalPages ? Math.max(0, currentBook.totalPages - currentBook.currentPage) : null
  const perDay = Math.max(stats.pagesThisWeek / 7, 1)
  const daysToFinish = pagesLeft === null ? null : Math.ceil(pagesLeft / perDay)

  useEffect(() => {
    if (daysToFinish === null) return setFinishDate('')
    setFinishDate(new Date(Date.now() + daysToFinish * 86_400_000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))
  }, [daysToFinish])

  function startEditing() {
    setDraft({ name: me.name, bio: me.bio, location: me.location, dailyTarget: String(me.dailyTarget), targetUnit: me.targetUnit, interests: me.interests, totalPages: String(currentBook?.totalPages ?? '') })
    setEditing(true)
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    run('profile', async () => {
      await api('/api/me', {
        method: 'PATCH',
        body: {
          name: draft.name.trim() || me.name,
          bio: draft.bio.trim(),
          location: draft.location.trim(),
          dailyTarget: Number(draft.dailyTarget) || me.dailyTarget,
          targetUnit: draft.targetUnit,
          interests: draft.interests,
          currentBook: currentBook ? { title: currentBook.title, totalPages: draft.totalPages ? Number(draft.totalPages) : null } : undefined,
        },
      })
      setEditing(false)
      refresh()
      return 'Your profile changes are saved.'
    })
  }

  const toggleInterest = (interest: string) =>
    setDraft((d) => ({ ...d, interests: d.interests.includes(interest) ? d.interests.filter((i) => i !== interest) : [...d.interests, interest] }))

  return (
    <section className="workspace-page" aria-label="Your reading profile">
      <section className="profile-hero-card" aria-label="Reader details">
        <span className="profile-large-avatar">{initials(me.name)}</span>
        {editing ? (
          <form className="profile-edit-form" onSubmit={saveProfile}>
            <span className="profile-field">
              <label htmlFor="profile-name">Display name</label>
              <input id="profile-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={80} required />
            </span>
            <span className="profile-field">
              <label htmlFor="profile-location">Location</label>
              <input id="profile-location" value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} maxLength={80} placeholder="City, country" />
            </span>
            <span className="profile-field profile-edit-wide">
              <label htmlFor="profile-bio">Short bio</label>
              <input id="profile-bio" value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} maxLength={90} />
            </span>
            <span className="profile-field">
              <label htmlFor="profile-target">Daily target</label>
              <span className="profile-target-row">
                <input id="profile-target" type="number" inputMode="numeric" min="1" max="1000" value={draft.dailyTarget} onChange={(e) => setDraft({ ...draft, dailyTarget: e.target.value })} />
                <select aria-label="Target unit" value={draft.targetUnit} onChange={(e) => setDraft({ ...draft, targetUnit: e.target.value as 'pages' | 'minutes' })}>
                  <option value="pages">pages</option>
                  <option value="minutes">minutes</option>
                </select>
              </span>
            </span>
            <span className="profile-field">
              <label htmlFor="profile-total-pages">{currentBook ? `Pages in ${currentBook.title}` : 'Current book pages'}</label>
              <input id="profile-total-pages" type="number" inputMode="numeric" min="1" value={draft.totalPages} onChange={(e) => setDraft({ ...draft, totalPages: e.target.value })} disabled={!currentBook} placeholder="e.g. 320" />
            </span>
            <fieldset className="profile-edit-wide profile-interest-picker">
              <legend>Reading interests</legend>
              {READING_INTERESTS.map((interest) => (
                <button type="button" key={interest} aria-pressed={draft.interests.includes(interest)} className={draft.interests.includes(interest) ? 'is-selected' : ''} onClick={() => toggleInterest(interest)}>{interest}</button>
              ))}
            </fieldset>
            <div>
              <button className="leave-community-button" type="button" onClick={() => setEditing(false)}>Cancel</button>
              <button className="manage-community-button" type="submit" disabled={busy === 'profile'}>{busy === 'profile' ? 'Saving…' : 'Save profile'}</button>
            </div>
          </form>
        ) : (
          <div className="profile-hero-copy">
            <span className="eyebrow">PAGEPADI READER{me.location ? ` · ${me.location.toUpperCase()}` : ''}</span>
            <h3>{me.name}</h3>
            <p>{me.bio || 'Tell your reading circle a little about yourself.'}</p>
            <span className="profile-email">{me.email}</span>
          </div>
        )}
        {!editing ? <button className="profile-edit-button" type="button" onClick={startEditing}>Edit profile</button> : null}
      </section>
      <div className="profile-stats-grid" aria-label="Lifetime reading stats">
        <article className="profile-stat-card"><span className="profile-stat-icon profile-stat-flame"><Flame aria-hidden="true" /></span><span className="eyebrow">CURRENT STREAK</span><strong>{stats.streak} <small>{stats.streak === 1 ? 'day' : 'days'}</small></strong><p>Your longest streak is {plural(stats.longestStreak, 'day')}.</p></article>
        <article className="profile-stat-card"><span className="profile-stat-icon profile-stat-pages"><BookOpen aria-hidden="true" /></span><span className="eyebrow">PAGES READ</span><strong>{stats.totalPages.toLocaleString()} <small>pages</small></strong><p>Every page adds up.</p></article>
        <article className="profile-stat-card"><span className="profile-stat-icon profile-stat-speed"><ArrowUpRight aria-hidden="true" /></span><span className="eyebrow">READING SPEED</span><strong>{speed} <small>pages / hour</small></strong><p>Based on your logged sessions.</p></article>
      </div>
      <div className="profile-content-grid">
        <section className="surface-card profile-books-card" aria-labelledby="profile-books-heading">
          <div className="section-heading"><div><span className="eyebrow">THE BOOKS THAT STAYED</span><h3 id="profile-books-heading">Bookshelf</h3></div><span className="community-count">{finishedBooks.length} finished</span></div>
          <div className="profile-book-list">
            {finishedBooks.map((book, i) => (
              <div className="profile-book-row" key={book.id}>
                <span className={`shelf-book-cover ${['shelf-cover-coral', 'shelf-cover-blue', 'shelf-cover-green'][i % 3]}`}><BookOpen aria-hidden="true" /></span>
                <span><strong>{book.title}</strong><small>{book.author || 'Unknown author'}</small></span>
                <CircleCheck aria-label="Finished" />
              </div>
            ))}
            {!finishedBooks.length ? <p className="member-pair-note">Finished books will line up here.</p> : null}
          </div>
        </section>
        <section className="surface-card profile-reading-card" aria-labelledby="profile-reading-heading">
          <div className="section-heading"><div><span className="eyebrow">RIGHT WHERE YOU LEFT OFF</span><h3 id="profile-reading-heading">Reading now</h3></div><BookOpen aria-hidden="true" /></div>
          {currentBook ? (
            <>
              <div className="profile-current-book">
                <span className="current-book-mini-cover">{initials(currentBook.title)}</span>
                <div><strong>{currentBook.title}</strong><small>{currentBook.author || 'Unknown author'} · page {currentBook.currentPage}{currentBook.totalPages ? ` of ${currentBook.totalPages}` : ''}</small></div>
              </div>
              <div className="profile-forecast">
                <span><Sparkles aria-hidden="true" />Your reading forecast</span>
                <strong>{daysToFinish === null ? 'Add the page count' : daysToFinish === 0 ? 'Last page reached!' : `About ${plural(daysToFinish, 'day')} left`}</strong>
                <small>{daysToFinish === null ? 'Edit your profile to add how many pages the book has.' : finishDate ? `At your current pace, you could finish around ${finishDate}.` : 'Your estimated finish date will appear as you log sessions.'}</small>
              </div>
              <button className="secondary-view-action" type="button" disabled={busy === 'finish'} onClick={() => run('finish', async () => {
                await api('/api/books/current/finish', { method: 'POST' })
                refresh()
                return `${currentBook.title} is on your bookshelf. What’s next?`
              })}><Check aria-hidden="true" />Mark as finished</button>
            </>
          ) : (
            <p className="member-pair-note">You’re between books. <Link href="/dashboard/reading">Start your next one in the reading room.</Link></p>
          )}
          <div className="profile-interest-list">
            <span className="eyebrow">READING INTERESTS</span>
            <div>{me.interests.length ? me.interests.map((interest) => <span key={interest}>{interest}</span>) : <span>Add some in your profile</span>}</div>
          </div>
        </section>
      </div>
      <section className="profile-community-strip" aria-label="Your book communities">
        <div><span className="eyebrow">READING TOGETHER</span><h3>Your communities</h3></div>
        {communities.slice(0, 3).map((c) => <span key={c.id}>{c.name}</span>)}
        {!communities.length ? <span>None yet</span> : null}
        <Link href="/dashboard/community">View communities<ArrowUpRight aria-hidden="true" /></Link>
      </section>
      <div className="profile-account-row">
        <DeleteAccount />
        <button className="leave-community-button" type="button" onClick={signOut}><LogOut aria-hidden="true" />Sign out</button>
      </div>
      <p className="view-live-notice" aria-live="polite">{notice || 'Your name, bio and current book are visible to your reading circle.'}</p>
    </section>
  )
}
