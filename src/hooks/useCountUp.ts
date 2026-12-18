'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Smoothly counts from 0 (or previous value) up to `target` using easeOutExpo
 * over `durationMs`, respecting `prefers-reduced-motion: reduce`.
 */
export function useCountUp(target: number | null, durationMs = 650): number | null {
  const [animatedValue, setAnimatedValue] = useState<number | null>(null)
  const hasAnimatedRef = useRef(false)

  useEffect(() => {
    if (
      target === null ||
      hasAnimatedRef.current ||
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    hasAnimatedRef.current = true
    const startVal = Math.max(0, Math.floor(target * 0.72))
    const startTime = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const elapsed = now - startTime
      const t = Math.min(elapsed / durationMs, 1)
      // easeOutExpo
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t)
      const current = Math.round(startVal + (target - startVal) * eased)
      setAnimatedValue(current)
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [target, durationMs])

  if (target === null) return null
  return animatedValue ?? target
}
