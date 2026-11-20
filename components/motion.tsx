'use client'

import { useEffect, useRef, useState } from 'react'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A number that counts from its previous value to the new one.
 * Server render and reduced-motion readers get the final value straight away.
 */
export function CountUp({ value, duration = 900, format = (n: number) => n.toLocaleString() }: { value: number; duration?: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(value)
  const from = useRef<number | null>(null)

  useEffect(() => {
    const start = from.current ?? 0
    from.current = value
    if (prefersReducedMotion() || start === value) {
      setShown(value)
      return
    }
    let frame = 0
    const began = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setShown(Math.round(start + (value - start) * eased))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, duration])

  return <span className="count-up">{format(shown)}</span>
}

const PETAL_COLORS = ['#ed7967', '#f3b75b', '#8b73d1', '#55a88f', '#f2a08f']

/** A short burst of paper petals, shown once when `trigger` flips to true. */
export function Celebration({ trigger }: { trigger: boolean }) {
  const [burst, setBurst] = useState(0)
  const seen = useRef(trigger)

  useEffect(() => {
    if (trigger && !seen.current && !prefersReducedMotion()) setBurst((b) => b + 1)
    seen.current = trigger
  }, [trigger])

  if (!burst) return null
  return (
    <span className="celebration" aria-hidden="true" key={burst}>
      {Array.from({ length: 18 }, (_, i) => {
        const angle = (i / 18) * Math.PI * 2
        const distance = 46 + ((i * 37) % 40)
        return (
          <i
            key={i}
            style={{
              ['--dx' as string]: `${Math.cos(angle) * distance}px`,
              ['--dy' as string]: `${Math.sin(angle) * distance - 18}px`,
              ['--rot' as string]: `${(i * 67) % 360}deg`,
              ['--delay' as string]: `${(i % 6) * 18}ms`,
              background: PETAL_COLORS[i % PETAL_COLORS.length],
            }}
          />
        )
      })}
    </span>
  )
}

/** True for the first ~1.4s after mount: used for the one orchestrated entrance on load. */
export function useFirstLoad() {
  const [first, setFirst] = useState(true)
  useEffect(() => {
    const id = window.setTimeout(() => setFirst(false), 1400)
    return () => window.clearTimeout(id)
  }, [])
  return first
}
