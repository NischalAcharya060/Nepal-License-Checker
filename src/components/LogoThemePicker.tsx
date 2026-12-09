'use client'

import Image from 'next/image'
import { usePwa } from './PwaProvider'
import type { Language } from '@/lib/i18n'
import type { LogoThemePreference } from '@/lib/logoTheme'

interface LogoThemePickerProps {
  language: Language
  compact?: boolean
}

export default function LogoThemePicker({ language, compact = false }: LogoThemePickerProps) {
  const { logoTheme, setLogoTheme } = usePwa()
  const isNe = language === 'ne'

  const options: {
    id: LogoThemePreference
    label: string
    previewSrc: string
    ringBg: string
  }[] = [
    {
      id: 'auto',
      label: isNe ? 'थिम अनुसार' : 'Auto',
      previewSrc: '/android-chrome-192x192.png',
      ringBg: 'bg-gradient-to-br from-[#edf1f7] to-[#0b1220]',
    },
    {
      id: 'light',
      label: isNe ? 'लाइट लोगो' : 'Light',
      previewSrc: '/maskable-icon-192x192.png',
      ringBg: 'bg-[#edf1f7]',
    },
    {
      id: 'dark',
      label: isNe ? 'डार्क लोगो' : 'Dark',
      previewSrc: '/maskable-icon-dark-192x192.png',
      ringBg: 'bg-[#0b1220]',
    },
  ]

  return (
    <div
      className={
        compact
          ? 'rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-2'
          : 'rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/65 p-2.5'
      }
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[var(--text-primary)]">
          {isNe ? 'एप आइकन र लोगो शैली' : 'App Icon & Logo Background'}
        </span>
        <span className="text-[10px] font-medium text-[var(--text-muted)]">
          {isNe ? 'लाइट / डार्क' : 'Light / Dark'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={isNe ? 'एप आइकन शैली' : 'App icon style'}>
        {options.map((opt) => {
          const active = logoTheme === opt.id
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => setLogoTheme(opt.id)}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition active:scale-[0.98] cursor-pointer ${
                active
                  ? 'border-[var(--nepal-blue)] bg-[var(--nepal-blue-soft)] text-[var(--nepal-blue)] shadow-2xs'
                  : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)]/50 hover:text-[var(--text-primary)]'
              }`}
            >
              <span
                className={`relative h-5 w-5 shrink-0 overflow-hidden rounded-md border border-black/10 dark:border-white/15 ${opt.ringBg}`}
              >
                <Image
                  src={opt.previewSrc}
                  alt={opt.label}
                  width={20}
                  height={20}
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="truncate">{opt.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
