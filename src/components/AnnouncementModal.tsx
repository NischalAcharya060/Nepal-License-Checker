'use client'

import { useEffect, useState } from 'react'
import type { Language } from '@/lib/i18n'
import type { AnnouncementLevel } from '@/lib/systemMode'

export interface AnnouncementModalData {
  level: AnnouncementLevel
  titleEn: string
  messageEn: string
  titleNe: string
  messageNe: string
}

interface AnnouncementModalProps {
  isOpen: boolean
  announcement: AnnouncementModalData | null
  language: Language
  onClose: () => void
}

export default function AnnouncementModal({
  isOpen,
  announcement,
  language,
  onClose,
}: AnnouncementModalProps) {
  const [modalLang, setModalLang] = useState<Language>(language)
  const [prevLanguage, setPrevLanguage] = useState<Language>(language)
  const [prevOpen, setPrevOpen] = useState<boolean>(isOpen)

  if (language !== prevLanguage || isOpen !== prevOpen) {
    setPrevLanguage(language)
    setPrevOpen(isOpen)
    if (isOpen) {
      setModalLang(language)
    }
  }

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen, onClose])

  if (!isOpen || !announcement) return null

  const hasEn = Boolean(announcement.messageEn.trim())
  const hasNe = Boolean(announcement.messageNe.trim())
  const isNe = modalLang === 'ne'
  const usingFallbackLang = (isNe && !hasNe && hasEn) || (!isNe && !hasEn && hasNe)

  const level = announcement.level
  const title = isNe
    ? announcement.titleNe.trim() ||
      announcement.titleEn.trim() ||
      (level === 'high'
        ? 'अत्यावश्यक सूचना'
        : level === 'medium'
        ? 'महत्त्वपूर्ण सूचना'
        : 'सार्वजनिक सूचना')
    : announcement.titleEn.trim() ||
      announcement.titleNe.trim() ||
      (level === 'high'
        ? 'Urgent Notice'
        : level === 'medium'
        ? 'Important Notice'
        : 'Public Announcement')

  const message = isNe
    ? announcement.messageNe.trim() || announcement.messageEn.trim()
    : announcement.messageEn.trim() || announcement.messageNe.trim()

  if (!message) return null

  const borderColor =
    level === 'high'
      ? 'rgba(244, 63, 94, 0.55)'
      : level === 'medium'
      ? 'rgba(245, 158, 11, 0.55)'
      : 'rgba(59, 130, 246, 0.45)'

  const accentBarClass =
    level === 'high'
      ? 'bg-rose-500'
      : level === 'medium'
      ? 'bg-amber-500'
      : 'bg-[var(--nepal-blue)]'

  const iconBoxClass =
    level === 'high'
      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
      : level === 'medium'
      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
      : 'bg-[var(--nepal-blue)]/12 text-[var(--nepal-blue)] border-[var(--nepal-blue)]/25'

  const badgeClass =
    level === 'high'
      ? 'border-rose-500/35 bg-rose-500/15 text-rose-700 dark:text-rose-300'
      : level === 'medium'
      ? 'border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300'
      : 'border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue)]/10 text-[var(--nepal-blue)]'

  const buttonClass =
    level === 'high'
      ? 'bg-rose-600 hover:bg-rose-700'
      : level === 'medium'
      ? 'bg-amber-600 hover:bg-amber-700'
      : 'bg-[var(--nepal-blue)] hover:bg-[var(--nepal-blue-mid)]'

  const badgeLabel =
    level === 'high'
      ? isNe
        ? 'अत्यावश्यक'
        : 'Urgent'
      : level === 'medium'
      ? isNe
        ? 'महत्त्वपूर्ण'
        : 'Important'
      : isNe
      ? 'सूचना'
      : 'Notice'

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/65 dark:bg-black/75 p-0 sm:p-4 backdrop-blur-sm animate-fade-in print:hidden"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="public-announcement-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ borderColor }}
        className="relative w-full max-w-lg sm:max-w-xl rounded-t-3xl sm:rounded-3xl border bg-[var(--surface-primary)] shadow-2xl overflow-hidden animate-rise-in max-h-[88vh] flex flex-col outline-none"
      >
        <div className={`h-1.5 w-full shrink-0 ${accentBarClass}`} />

        <div className="mx-auto mt-2 h-1 w-12 rounded-full bg-[var(--border-default)] sm:hidden shrink-0" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 sm:px-6 sm:pt-5 border-b border-[var(--border-default)]/70 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${iconBoxClass}`}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 11l18-5v12L3 13v-2z" />
                <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badgeClass}`}
                >
                  {badgeLabel}
                </span>
                <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/60 p-0.5 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setModalLang('en')}
                    className={`rounded-md px-2 py-0.5 transition cursor-pointer ${
                      !isNe
                        ? 'bg-[var(--nepal-blue)] text-white shadow-2xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalLang('ne')}
                    className={`rounded-md px-2 py-0.5 transition cursor-pointer ${
                      isNe
                        ? 'bg-[var(--nepal-blue)] text-white shadow-2xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    नेपाली
                  </button>
                </div>
              </div>
              <h2
                id="public-announcement-modal-title"
                className="mt-1.5 text-base sm:text-lg font-extrabold tracking-tight text-[var(--text-primary)] leading-snug"
                lang={isNe ? 'ne' : 'en'}
              >
                {title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isNe ? 'बन्द गर्नुहोस्' : 'Close announcement'}
            className="shrink-0 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-2 text-[var(--text-muted)] transition hover:border-[var(--nepal-blue)] hover:text-[var(--text-primary)] active:scale-95 cursor-pointer"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5 space-y-2.5">
          <p
            className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line break-words"
            lang={isNe && hasNe ? 'ne' : 'en'}
          >
            {message}
          </p>
          {usingFallbackLang && (
            <p className="text-[11px] text-[var(--text-muted)] italic">
              {isNe
                ? 'नेपाली सामग्री उपलब्ध नभएकोले अंग्रेजी सूचना देखाइएको छ।'
                : 'English translation not provided — showing Nepali notice.'}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-default)]/70 bg-[var(--bg-secondary)]/35 px-5 py-3.5 sm:px-6 shrink-0">
          <span className="text-[11px] text-[var(--text-muted)]">
            {isNe ? 'नेपाल लाइसेन्स जाँच · आधिकारिक सूचना' : 'Nepal License Checker · Notice'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className={`min-h-[40px] rounded-xl px-5 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95 cursor-pointer ${buttonClass}`}
          >
            {isNe ? 'बुझें / बन्द गर्नुहोस्' : 'Got it'}
          </button>
        </div>
      </div>
    </div>
  )
}
