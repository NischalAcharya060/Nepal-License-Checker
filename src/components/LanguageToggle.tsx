'use client'

import { useId, useSyncExternalStore } from 'react'
import type { Language } from '@/lib/i18n'
import { useLanguage } from '@/lib/language'

interface LanguageToggleProps {
  /** Optional controlled language value (e.g., modal-local toggle). */
  value?: Language
  /** Optional controlled change handler; defaults to global `useLanguage()`. */
  onChange?: (lang: Language) => void
  /** Visual scale preset across navbars, modals, and mobile drawers. */
  size?: 'xs' | 'sm' | 'drawer'
  enId?: string
  neId?: string
  className?: string
}

const emptySubscribe = () => () => {}

function EnFlagIcon({ className = '' }: { className?: string }) {
  const clipId = useId()
  return (
    <svg
      viewBox="0 0 24 16"
      className={`shrink-0 rounded-[3px] ring-1 ring-black/15 dark:ring-white/20 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <rect width="24" height="16" rx="2.5" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="16" fill="#012169" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.6" />
        <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="4.8" />
        <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="2.8" />
      </g>
    </svg>
  )
}

function NeFlagIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 24"
      className={`shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)] ${className}`}
      aria-hidden="true"
    >
      {/* Official blue border */}
      <path d="M2 1.5 L17.5 10.5 L7.5 10.5 L18 22.5 L2 22.5 Z" fill="#003893" />
      {/* Crimson inner field */}
      <path d="M3.3 3.7 L13.8 9.6 L5.2 9.6 L15.2 21.2 L3.3 21.2 Z" fill="#DC143C" />
      {/* Chandra (crescent moon) */}
      <path
        d="M5.0 7.1a1.9 1.9 0 0 0 3.4 0 1.65 1.65 0 0 1-3.4 0z"
        fill="#FFFFFF"
      />
      <circle cx="6.7" cy="7.5" r="0.65" fill="#FFFFFF" />
      {/* Surya (sun) */}
      <circle cx="6.8" cy="16.4" r="1.85" fill="#FFFFFF" />
      <path
        d="M6.8 13.7v0.8M6.8 18.3v0.8M4.1 16.4h0.8M8.7 16.4h0.8M4.9 14.5l0.6 0.6M8.1 17.7l0.6 0.6M8.7 14.5l-0.6 0.6M5.5 17.7l-0.6 0.6"
        stroke="#FFFFFF"
        strokeWidth="0.7"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * Unified bilingual flag switcher with spring sliding pill indicator
 * and desktop hover tooltips.
 */
export default function LanguageToggle({
  value,
  onChange,
  size = 'sm',
  enId,
  neId,
  className = '',
}: LanguageToggleProps) {
  const { language: globalLanguage, setLanguage: setGlobalLanguage } = useLanguage()
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)

  const activeLang: Language = mounted ? (value ?? globalLanguage) : (value ?? 'en')
  const isNe = activeLang === 'ne'

  const handleSelect = (next: Language) => {
    if (next === activeLang) return
    if (onChange) {
      onChange(next)
    } else {
      setGlobalLanguage(next)
    }
  }

  const sizeStyles =
    size === 'xs'
      ? {
          container: 'rounded-lg p-[2px]',
          pill: 'inset-y-[2px] left-[2px] w-[calc(50%-2px)] rounded-md',
          button: 'h-6 px-2 rounded-md gap-1',
          enFlag: 'h-3 w-[18px]',
          neFlag: 'h-3.5 w-3',
          showText: false,
        }
      : size === 'drawer'
        ? {
            container: 'w-full rounded-xl p-[3px]',
            pill: 'inset-y-[3px] left-[3px] w-[calc(50%-3px)] rounded-[9px]',
            button: 'h-8 px-2.5 text-[11px] font-bold rounded-[9px] gap-1.5',
            enFlag: 'h-3 w-[18px]',
            neFlag: 'h-3.5 w-3',
            showText: true,
          }
        : {
            container: 'h-8 rounded-full p-[3px] shadow-2xs',
            pill: 'inset-y-[3px] left-[3px] w-[calc(50%-3px)] rounded-full',
            button: 'h-full w-8 rounded-full',
            enFlag: 'h-3 w-[18px]',
            neFlag: 'h-3.5 w-3',
            showText: false,
          }

  const pillMotion = mounted
    ? 'transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none'
    : 'transition-none'

  const flagMotion = mounted ? 'transition-all duration-200' : 'transition-none'

  return (
    <div
      role="group"
      aria-label="Language switch"
      className={`relative inline-grid grid-cols-2 items-center border border-[var(--border-default)] bg-[var(--bg-secondary)]/85 select-none shrink-0 ${sizeStyles.container} ${className}`}
    >
      {/* Animated Sliding Elevated Pill Indicator */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute z-0 will-change-transform bg-[var(--surface-primary)] dark:bg-[#1e3358] shadow-xs ${sizeStyles.pill} ${pillMotion} ${
          isNe
            ? 'translate-x-full ring-1 ring-[var(--nepal-red)]/45'
            : 'translate-x-0 ring-1 ring-[var(--nepal-blue)]/40'
        }`}
      />

      {/* English Flag Button */}
      <button
        type="button"
        id={enId}
        aria-pressed={!isNe}
        aria-label="Switch language to English"
        title="English"
        onClick={() => handleSelect('en')}
        className={`group/btn relative z-10 inline-flex items-center justify-center cursor-pointer active:scale-95 ${sizeStyles.button} ${flagMotion} ${
          !isNe
            ? 'opacity-100 text-[var(--text-primary)]'
            : 'opacity-65 hover:opacity-100 text-[var(--text-secondary)]'
        }`}
      >
        <EnFlagIcon className={`${sizeStyles.enFlag} ${!isNe ? 'scale-105' : 'scale-95 group-hover/btn:scale-105'} ${flagMotion}`} />
        {sizeStyles.showText && <span>English</span>}

        {/* Desktop Hover Tooltip */}
        {!sizeStyles.showText && (
          <span
            role="tooltip"
            className="pointer-events-none hidden sm:inline-flex items-center gap-1.5 absolute top-full left-1/2 -translate-x-1/2 translate-y-1 mt-2 z-50 whitespace-nowrap rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] shadow-lg opacity-0 transition-all duration-150 group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-visible/btn:opacity-100 group-focus-visible/btn:translate-y-0"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${!isNe ? 'bg-[var(--nepal-blue)]' : 'bg-[var(--text-muted)]/40'}`} />
            <span>English</span>
          </span>
        )}
      </button>

      {/* Nepali Flag Button */}
      <button
        type="button"
        id={neId}
        lang="ne"
        aria-pressed={isNe}
        aria-label="Switch language to Nepali (नेपाली)"
        title="नेपाली (Nepali)"
        onClick={() => handleSelect('ne')}
        className={`group/btn relative z-10 inline-flex items-center justify-center cursor-pointer active:scale-95 ${sizeStyles.button} ${flagMotion} ${
          isNe
            ? 'opacity-100 text-[var(--text-primary)]'
            : 'opacity-65 hover:opacity-100 text-[var(--text-secondary)]'
        }`}
      >
        <NeFlagIcon className={`${sizeStyles.neFlag} ${isNe ? 'scale-105' : 'scale-95 group-hover/btn:scale-105'} ${flagMotion}`} />
        {sizeStyles.showText && <span>नेपाली</span>}

        {/* Desktop Hover Tooltip */}
        {!sizeStyles.showText && (
          <span
            role="tooltip"
            className="pointer-events-none hidden sm:inline-flex items-center gap-1.5 absolute top-full right-0 translate-y-1 mt-2 z-50 whitespace-nowrap rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] shadow-lg opacity-0 transition-all duration-150 group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-visible/btn:opacity-100 group-focus-visible/btn:translate-y-0"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${isNe ? 'bg-[var(--nepal-red)]' : 'bg-[var(--text-muted)]/40'}`} />
            <span>नेपाली (Nepali)</span>
          </span>
        )}
      </button>
    </div>
  )
}
