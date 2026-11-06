'use client'

import { useState } from 'react'
import { ArrowUpRight, Heart, MessageCircle, Send, UsersRound } from 'lucide-react'

const initialActivities = [
  { id: 'sarah', name: 'Sarah Miller', initials: 'SM', book: 'Atomic Habits', pages: 15, time: '12 min ago', color: 'buddy-coral', online: true, reading: true, reactions: 4, note: 'Tiny changes, remarkable results.' },
  { id: 'jordan', name: 'Jordan Lee', initials: 'JL', book: 'Tomorrow, and Tomorrow, and Tomorrow', pages: 22, time: '48 min ago', color: 'buddy-purple', online: true, reading: false, reactions: 2, note: '' },
  { id: 'amara', name: 'Amara King', initials: 'AK', book: 'The Midnight Library', pages: 8, time: '2 hours ago', color: 'buddy-teal', online: false, reading: false, reactions: 6, note: 'A cozy little reading break.' },
]

export function BuddyFeed() {
  const [liked, setLiked] = useState<string[]>([])
  const [nudged, setNudged] = useState<string[]>([])
  const [message, setMessage] = useState('')

  function toggleLike(id: string) {
    setLiked((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  function sendNudge(name: string, id: string) {
    setNudged((current) => current.includes(id) ? current : [...current, id])
    setMessage(`A little nudge is on its way to ${name.split(' ')[0]}.`)
  }

  return (
    <section className="surface-card buddy-card" id="buddies" aria-labelledby="buddies-heading">
      <div className="section-heading buddy-heading">
        <div><span className="eyebrow">YOUR PEOPLE, YOUR PAGES</span><h2 id="buddies-heading">Buddy activity</h2></div>
        <button className="icon-button subtle-icon-button" type="button" aria-label="View all book buddies"><ArrowUpRight aria-hidden="true" /></button>
      </div>
      <div className="buddy-online-line"><span className="online-avatars"><i className="buddy-coral">S</i><i className="buddy-purple">J</i><i className="buddy-teal">A</i></span><span><strong>3 buddies</strong> in your reading circle</span><span className="online-pill"><i /> 2 online</span></div>

      <div className="activity-list">
        {initialActivities.map((activity) => {
          const hasLiked = liked.includes(activity.id)
          const hasNudged = nudged.includes(activity.id)
          return (
            <article className="activity-item" key={activity.id}>
              <div className="activity-avatar-wrap">
                <span className={`activity-avatar ${activity.color}`}>{activity.initials}</span>
                <span className={`activity-status ${activity.online ? 'is-online' : ''}`} aria-label={activity.online ? activity.reading ? 'Online and reading' : 'Online' : 'Offline'} />
              </div>
              <div className="activity-copy">
                <p className="activity-line"><strong>{activity.name.split(' ')[0]}</strong> read <strong>{activity.pages} pages</strong> of <em>{activity.book}</em></p>
                {activity.note ? <p className="activity-note">“{activity.note}”</p> : null}
                <div className="activity-meta"><span>{activity.time}</span><button className={`reaction-button ${hasLiked ? 'is-liked' : ''}`} type="button" aria-label={`${hasLiked ? 'Remove reaction to' : 'React to'} ${activity.name}'s reading update`} aria-pressed={hasLiked} onClick={() => toggleLike(activity.id)}><Heart aria-hidden="true" />{activity.reactions + (hasLiked ? 1 : 0)}</button><button className="comment-button" type="button" aria-label={`Comment on ${activity.name}'s update`}><MessageCircle aria-hidden="true" /></button></div>
              </div>
              <button className={`nudge-button ${hasNudged ? 'is-sent' : ''}`} type="button" aria-label={hasNudged ? `Nudge sent to ${activity.name}` : `Nudge ${activity.name}`} onClick={() => sendNudge(activity.name, activity.id)}><Send aria-hidden="true" /><span>{hasNudged ? 'Sent' : 'Nudge'}</span></button>
            </article>
          )
        })}
      </div>
      <div className="buddy-feed-footer"><span className="activity-live-dot" />{message || 'Your reading circle is in a good rhythm.'}<a href="#buddies">See all <ArrowUpRight aria-hidden="true" /></a></div>
    </section>
  )
}
