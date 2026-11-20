'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useTransition } from 'react'

/** Re-runs the dashboard's server render so every card shows fresh data after a change. */
export function useRefresh() {
  const router = useRouter()
  const [refreshing, startTransition] = useTransition()
  const refresh = useCallback(() => startTransition(() => router.refresh()), [router])
  return { refresh, refreshing }
}
