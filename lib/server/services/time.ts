const formatters = new Map<string, Intl.DateTimeFormat>()

function formatter(timeZone: string) {
  let f = formatters.get(timeZone)
  if (!f) {
    try {
      f = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
    } catch {
      f = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' })
    }
    formatters.set(timeZone, f)
  }
  return f
}

/** Calendar day (YYYY-MM-DD) of `date` in the reader's time zone. */
export function dayKey(date: Date, timeZone: string) {
  return formatter(timeZone).format(date)
}

/** Shifts a YYYY-MM-DD key by whole days. */
export function addDays(key: string, days: number) {
  const d = new Date(`${key}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayIndex(key: string) {
  return (new Date(`${key}T12:00:00Z`).getUTCDay() + 6) % 7
}

export function isValidTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat('en', { timeZone })
    return true
  } catch {
    return false
  }
}

/** Length of the run of consecutive active days ending today (or yesterday, if today has no reading yet). */
export function currentStreak(activeDays: Set<string>, today: string) {
  let day = activeDays.has(today) ? today : addDays(today, -1)
  let streak = 0
  while (activeDays.has(day)) {
    streak += 1
    day = addDays(day, -1)
  }
  return streak
}

export function longestStreak(activeDays: Set<string>) {
  let best = 0
  for (const day of activeDays) {
    if (activeDays.has(addDays(day, -1))) continue
    let length = 1
    while (activeDays.has(addDays(day, length))) length += 1
    best = Math.max(best, length)
  }
  return best
}

export const ONLINE_WINDOW_MS = 5 * 60_000

export function isOnline(lastSeenAt: Date | null | undefined, now = Date.now()) {
  return !!lastSeenAt && now - lastSeenAt.getTime() < ONLINE_WINDOW_MS
}
