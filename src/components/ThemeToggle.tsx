'use client'

import { useRef, useSyncExternalStore } from 'react'
import { useTheme } from '@/lib/theme'

interface ThemeToggleProps {
  labels?: {
    light: string
    dark: string
  }
  size?: 'sm' | 'md'
  className?: string
}

const emptySubscribe = () => () => {}

/**
 * Custom Nepali Surya/Chandra-inspired theme switch with spring thumb motion
 * and circular View Transition ripple originating from the clicked toggle.
 * Uses CSS `dark:` variants for frame-0 paint with zero hydration flash.
 */
export default function ThemeToggle({
  labels = { light: 'Light Mode', dark: 'Dark Mode' },
  size = 'sm',
  className = '',
}: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)

  const isDark = mounted ? theme === 'dark' : true
  const label = isDark ? labels.dark : labels.light
  const nextTitle = isDark ? labels.light : labels.dark

  const dimensions =
    size === 'md'
      ? {
          track: 'h-9 w-[60px] p-[3px]',
          thumb: 'h-[28px] w-[28px]',
          translate: 'translate-x-0 dark:translate-x-[24px]',
          icon: 14,
        }
      : {
          track: 'h-8 w-[54px] p-[3px]',
          thumb: 'h-[24px] w-[24px]',
          translate: 'translate-x-0 dark:translate-x-[22px]',
          icon: 12,
        }

  const transitionTrack = mounted ? 'transition-colors duration-300 ease-out' : 'transition-none'
  const transitionFade = mounted ? 'transition-opacity duration-300' : 'transition-none'
  const transitionThumb = mounted
    ? 'transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]'
    : 'transition-none'
  const transitionIcon = mounted ? 'transition-all duration-300 ease-out' : 'transition-none'

  return (
    <button
      ref={buttonRef}
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={label}
      title={nextTitle}
      suppressHydrationWarning
      onClick={(e) => toggleTheme(buttonRef.current, { clientX: e.clientX, clientY: e.clientY })}
      className={`group relative inline-flex shrink-0 cursor-pointer items-center rounded-full border ${transitionTrack} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nepal-blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)] active:scale-95 ${dimensions.track} border-[#cbd5e1] bg-[#e2eaf6] shadow-[inset_0_1px_2px_rgba(15,23,42,0.08)] hover:border-[#003893]/45 dark:border-[#334b78] dark:bg-[#0e192f] dark:shadow-[inset_0_1px_3px_rgba(0,0,0,0.55)] dark:hover:border-[#4f8cf6] ${className}`}
    >
      {/* Ambient sky details inside track */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-2 top-1.5 flex items-center gap-1 ${transitionFade} opacity-0 dark:opacity-90`}
      >
        <span className="h-1 w-1 rounded-full bg-amber-200/90" />
        <span className="mt-1.5 h-0.5 w-0.5 rounded-full bg-blue-200/80" />
      </span>

      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-2 flex items-center ${transitionFade} opacity-80 dark:opacity-0`}
      >
        <span className="h-1.5 w-2.5 rounded-full bg-white/90 shadow-2xs" />
      </span>

      {/* Sliding Thumb with morphing Surya (Sun) <-> Chandra (Crescent Moon) */}
      <span
        aria-hidden="true"
        className={`relative z-10 flex items-center justify-center rounded-full will-change-transform ${transitionThumb} ${dimensions.thumb} ${dimensions.translate} bg-white text-amber-500 ring-1 ring-slate-900/5 shadow-[0_2px_5px_rgba(15,23,42,0.16)] dark:bg-[#1e3358] dark:text-amber-300 dark:ring-white/15 dark:shadow-[0_2px_6px_rgba(0,0,0,0.45)]`}
      >
        {/* Surya (Sun) */}
        <svg
          width={dimensions.icon}
          height={dimensions.icon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`absolute ${transitionIcon} scale-100 rotate-0 opacity-100 group-hover:rotate-45 dark:scale-0 dark:-rotate-90 dark:opacity-0 dark:group-hover:rotate-0`}
        >
          <circle cx="12" cy="12" r="4.5" fill="currentColor" fillOpacity="0.22" />
          <line x1="12" y1="2" x2="12" y2="4.2" />
          <line x1="12" y1="19.8" x2="12" y2="22" />
          <line x1="4.93" y1="4.93" x2="6.49" y2="6.49" />
          <line x1="17.51" y1="17.51" x2="19.07" y2="19.07" />
          <line x1="2" y1="12" x2="4.2" y2="12" />
          <line x1="19.8" y1="12" x2="22" y2="12" />
          <line x1="4.93" y1="19.07" x2="6.49" y2="17.51" />
          <line x1="17.51" y1="6.49" x2="19.07" y2="4.93" />
        </svg>

        {/* Chandra (Crescent Moon + Star) */}
        <svg
          width={dimensions.icon}
          height={dimensions.icon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`absolute ${transitionIcon} scale-0 rotate-90 opacity-0 dark:scale-100 dark:rotate-0 dark:opacity-100 dark:group-hover:-rotate-12`}
        >
          <path
            d="M20.354 15.354A9 9 0 0 1 8.646 3.646 9.003 9.003 0 0 0 12 21a9.003 9.003 0 0 0 8.354-5.646z"
            fill="currentColor"
            fillOpacity="0.28"
          />
          <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      </span>
    </button>
  )
}
