'use client'

import { useState } from 'react'
import { ArrowUpRight, Heart, MessageCircle, Send, UsersRound } from 'lucide-react'
import { CommentThread } from '@/components/comment-thread'
import { useRefresh } from '@/components/use-refresh'
import { api, errorMessage } from '@/lib/api-client'
import { avatarTone, firstName, initials, plural, timeAgo } from '@/lib/format'
import type { DashboardData } from '@/lib/server/services/dashboard'

type Feed = DashboardData['feed']

const buddyTone = (id: string) => {
  const tone = avatarTone(id)
  return tone === 'coral' || tone === 'gold' ? 'buddy-coral' : tone === 'purple' || tone === 'blue' ? 'buddy-purple' : 'buddy-teal'
}

export function BuddyFeed({ feed, onFindPeople }: { feed: Feed; onFindPeople: () => void }) {
  const { refresh } = useRefresh()
  // Optimistic overrides on top of the server data, keyed by session id / user id.
  const [reacted, setReacted] = useState<Record<string, boolean>>({})
  const [nudged, setNudged] = useState<Record<string, boolean>>({})
  const [message, setMessage] = useState('')
  const [openThread, setOpenThread] = useState<string | null>(null)
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({})

  async function toggleReaction(id: string, current: boolean) {
    setReacted((state) => ({ ...state, [id]: !current }))
    try {
      await api(`/api/sessions/${id}/reaction`, { method: current ? 'DELETE' : 'PUT' })
      refresh()
    } catch (error) {
      setReacted((state) => ({ ...state, [id]: current }))
      setMessage(errorMessage(error))
    }
  }

  async function sendNudge(userId: string, name: string) {
    setNudged((state) => ({ ...state, [userId]: true }))
    try {
      await api('/api/nudges', { body: { toUserId: userId } })
      setMessage(`A little nudge is on its way to ${firstName(name)}.`)
    } catch (error) {
      setMessage(errorMessage(error))
    }
  }

  const people = [...new Map(feed.items.map((item) => [item.userId, item])).values()]

  return (
    <section className="surface-card buddy-card" id="buddies" aria-labelledby="buddies-heading">
      <div className="section-heading buddy-heading">
        <div><span className="eyebrow">YOUR PEOPLE, YOUR PAGES</span><h2 id="buddies-heading">Buddy activity</h2></div>
        <button className="icon-button subtle-icon-button" type="button" aria-label="Find more reading buddies" onClick={onFindPeople}><ArrowUpRight aria-hidden="true" /></button>
      </div>
      <div className="buddy-online-line">
        <span className="online-avatars">
          {people.slice(0, 3).map((p) => <i key={p.userId} className={buddyTone(p.userId)}>{p.name[0]}</i>)}
        </span>
        <span><strong>{plural(feed.circleSize, 'buddy', 'buddies')}</strong> in your reading circle</span>
        <span className="online-pill"><i /> {feed.onlineCount} online</span>
      </div>

      {feed.items.length ? (
        <div className="activity-list">
          {feed.items.map((activity) => {
            const hasLiked = reacted[activity.id] ?? activity.reacted
            const hasNudged = nudged[activity.userId] ?? activity.nudged
            const count = activity.reactions - (activity.reacted ? 1 : 0) + (hasLiked ? 1 : 0)
            return (
              <article className="activity-item" key={activity.id}>
                <div className="activity-avatar-wrap">
                  <span className={`activity-avatar ${buddyTone(activity.userId)}`}>{initials(activity.name)}</span>
                  <span className={`activity-status ${activity.online ? 'is-online' : ''}`} aria-label={activity.online ? (activity.readingNow ? 'Online and reading' : 'Online') : 'Offline'} />
                </div>
                <div className="activity-copy">
                  <p className="activity-line">
                    <strong>{firstName(activity.name)}</strong> read <strong>{plural(activity.pages, 'page')}</strong>
                    {activity.bookTitle ? <> of <em>{activity.bookTitle}</em></> : null}
                  </p>
                  {activity.note ? <p className="activity-note">“{activity.note}”</p> : null}
                  <div className="activity-meta">
                    <span suppressHydrationWarning>{timeAgo(activity.createdAt)}</span>
                    <button className={`reaction-button ${hasLiked ? 'is-liked' : ''} ${reacted[activity.id] ? 'just-liked' : ''}`} type="button" aria-label={`${hasLiked ? 'Remove reaction to' : 'React to'} ${activity.name}'s reading update`} aria-pressed={hasLiked} onClick={() => toggleReaction(activity.id, hasLiked)}>
                      <Heart aria-hidden="true" />{count}
                    </button>
                    <button className={`comment-button ${openThread === activity.id ? 'is-open' : ''}`} type="button" aria-expanded={openThread === activity.id} aria-label={`Replies to ${activity.name}'s update`} onClick={() => setOpenThread((id) => (id === activity.id ? null : activity.id))}>
                      <MessageCircle aria-hidden="true" />{commentCounts[activity.id] ?? activity.comments}
                    </button>
                  </div>
                  {openThread === activity.id ? (
                    <CommentThread sessionId={activity.id} onCountChange={(n) => setCommentCounts((c) => (c[activity.id] === n ? c : { ...c, [activity.id]: n }))} />
                  ) : null}
                </div>
                <button className={`nudge-button ${hasNudged ? 'is-sent' : ''} ${nudged[activity.userId] ? 'just-sent' : ''}`} type="button" disabled={hasNudged} aria-label={hasNudged ? `Nudge sent to ${activity.name}` : `Nudge ${activity.name}`} onClick={() => sendNudge(activity.userId, activity.name)}>
                  <Send aria-hidden="true" /><span>{hasNudged ? 'Sent' : 'Nudge'}</span>
                </button>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="empty-community buddy-empty">
          <UsersRound aria-hidden="true" />
          <h3>{feed.circleSize ? 'A quiet reading week' : 'Your circle is waiting'}</h3>
          <p>{feed.circleSize ? 'When your buddies log a session, it will show up here.' : 'Find a reading Padi or join a community to see your buddies’ progress here.'}</p>
          {!feed.circleSize ? <button className="secondary-view-action" type="button" onClick={onFindPeople}>Find a Padi</button> : null}
        </div>
      )}
      <div className="buddy-feed-footer" aria-live="polite">
        <span className="activity-live-dot" />{message || (feed.circleSize ? 'Updates from the last two weeks.' : 'No reading buddies yet.')}
        <button type="button" onClick={onFindPeople}>See all <ArrowUpRight aria-hidden="true" /></button>
      </div>
    </section>
  )
}
