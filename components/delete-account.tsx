'use client'

import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { authClient } from '@/lib/auth-client'

/** Permanently deletes the signed-in account after the reader confirms with their password. */
export function DeleteAccount() {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    const { error } = await authClient.deleteUser({ password })
    if (error) {
      setError(error.message ?? 'We could not delete your account. Check your password and try again.')
      setPending(false)
      return
    }
    window.location.assign('/signup')
  }

  if (!open) {
    return (
      <button className="leave-community-button delete-account-button" type="button" onClick={() => setOpen(true)}>
        <Trash2 aria-hidden="true" />Delete account
      </button>
    )
  }

  return (
    <form className="delete-account-form" onSubmit={submit}>
      <p><strong>Delete your account for good?</strong> Your reading history, books, replies and memberships are removed and can’t be recovered.</p>
      <div>
        <label className="sr-only" htmlFor="delete-password">Your password</label>
        <input id="delete-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password to confirm" required />
        <button className="delete-account-confirm" type="submit" disabled={pending || password.length < 8}>{pending ? 'Deleting…' : 'Delete my account'}</button>
        <button className="leave-community-button" type="button" onClick={() => { setOpen(false); setPassword(''); setError('') }}>Cancel</button>
      </div>
      {error ? <p className="delete-account-error" role="alert">{error}</p> : null}
    </form>
  )
}
