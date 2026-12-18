'use client'

import { useEffect, useRef, useState } from 'react'

interface UseInViewOnceOptions {
  threshold?: number
  rootMargin?: string
}

/**
 * Observes an element once via IntersectionObserver and flips `inView` to true
 * when it enters the viewport. Automatically reveals immediately if
 * `prefers-reduced-motion: reduce` is active or IntersectionObserver is unavailable.
 */
export function useInViewOnce<T extends HTMLElement = HTMLElement>({
  threshold = 0.1,
  rootMargin = '0px 0px -40px 0px',
}: UseInViewOnceOptions = {}) {
  const ref = useRef<T | null>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || inView) return

    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const raf = window.requestAnimationFrame(() => setInView(true))
      return () => window.cancelAnimationFrame(raf)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold, rootMargin }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [inView, threshold, rootMargin])

  return { ref, inView }
}
